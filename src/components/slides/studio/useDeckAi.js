import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { deckAi } from "@/lib/deck-fns";
import { htmlToLines, htmlToText, linesToHtml, sceneOf, slidesFromTemplate, textSpots, writeSpot } from "@/lib/deck/model";

// New words in an old box keep that box's outline levels, line by line.
const rewrite = (html, text) => { const old = htmlToLines(html); return linesToHtml(text.split("\n").map((line, i) => ({ text: line.replace(/^[-•]\s+/, ""), level: old[i]?.level || 0 }))); };

// Small batches, because one long answer would be cut off part way.
function batches(items) {
  const out = [];
  let size = 0;
  items.forEach((item) => { if (!out.length || out[out.length - 1].length >= 24 || size + item.text.length > 6000) { out.push([]); size = 0; } out[out.length - 1].push(item); size += item.text.length; });
  return out;
}

export function localCheck(deck) {
  const found = [];
  const { w, h } = deck.size;
  deck.slides.forEach((slide, i) => {
    const at = `- Slide ${i + 1}: `;
    const { elements } = sceneOf(deck, slide);
    const words = textSpots(slide).map((spot) => htmlToText(spot.html)).join(" ").split(/\s+/).filter(Boolean).length;
    if (!elements.some((el) => el.html || ["chart", "table", "ink"].includes(el.type) || el.uri || el.url || el.type === "shape")) found.push(`${at}nothing on it yet`);
    else if (elements.some((el) => el.ph && !el.html && !el.uri && !el.url)) found.push(`${at}an empty placeholder (it won't show, but the layout may look unfinished)`);
    if (words > 90) found.push(`${at}${words} words. Consider splitting it`);
    if (elements.some((el) => el.html && el.size < 14)) found.push(`${at}text too small to read from a distance`);
    if (elements.some((el) => el.type === "image" && (el.uri || el.url) && !el.alt)) found.push(`${at}a picture without a description`);
    if (elements.some((el) => el.x < -4 || el.y < -4 || el.x + el.w > w + 4 || el.y + el.h > h + 4)) found.push(`${at}something runs off the edge`);
    if (slide.hidden) found.push(`${at}hidden, so it will be skipped`);
  });
  return found;
}

const DOING = { summary: "Summarising…", translate: "Translating…", rewrite: "Rewriting…", action: "Working on it…", talk: "Writing notes…", check: "Checking…", generate: "Creating slides…" };

export default function useDeckAi({ d, open, setPanel }) {
  const call = useServerFn(deckAi);
  const [busy, setBusy] = useState("");

  const run = async (task, { request = "", lang, replace, all } = {}) => {
    if (busy) return;
    const deck = d.live.current;
    const pick = task === "action" || (task === "rewrite" && !all) ? [d.slide] : deck.slides;
    const spots = pick.flatMap((slide) => textSpots(slide)).filter((spot) => task !== "action" || !d.one?.html || spot.el.id === d.one.id);
    const items = task === "generate" ? [] : task === "talk"
      ? deck.slides.map((slide, i) => ({ key: slide.id, slide: i + 1, text: textSpots(slide).map((spot) => htmlToText(spot.html)).join("\n").slice(0, 2000) || "(no text)" }))
      : spots.map((spot) => ({ key: spot.key, slide: deck.slides.findIndex((slide) => spot.key.startsWith(slide.id)) + 1, text: htmlToText(spot.html).slice(0, 3500) }));
    if (task !== "generate" && !spots.length) { toast("There is no text to work on yet."); return; }
    setBusy(DOING[task]);
    try {
      const send = (part) => call({ data: { task, request, title: d.title.slice(0, 300), items: part } });
      if (task === "summary" || task === "check") {
        const local = task === "check" ? localCheck(deck) : [];
        const answer = await send(items.slice(0, 120)).then((result) => result.reply).catch((error) => { if (task === "summary") throw error; return ""; });
        const text = task === "summary" ? answer : [local.length ? `Found on the slides\n${local.join("\n")}` : "No layout problems found on the slides.", answer ? `Suggestions\n${answer}` : "The AI review isn't available right now. Try again later."].join("\n\n");
        open("result", { title: task === "summary" ? "Summary" : "Check before presenting", text: text || "The assistant had nothing to add.", slide: task === "summary" ? "Summary" : "" });
        return;
      }
      if (task === "generate") {
        const { slides } = await send([]);
        if (!slides.length) throw new Error("empty");
        const made = slidesFromTemplate(d.live.current, { slides });
        if (replace) { d.commit((now) => ({ ...now, slides: made, comments: [] })); d.setScope(null); d.setIndex(0); } else d.insertSlides(made, d.live.current.slides.length);
        toast.success(`${made.length} slides added`, { action: { label: "Undo", onClick: d.undo } });
        return;
      }
      const parts = batches(items);
      const done = [];
      let reply = "";
      for (let i = 0; i < parts.length; i += 1) {
        if (parts.length > 1) setBusy(`${DOING[task]} ${i + 1} of ${parts.length}`);
        const result = await send(parts[i]);
        done.push(...result.items);
        reply = reply || result.reply;
      }
      if (!done.length) { if (reply) { open("result", { title: "Answer", text: reply }); return; } throw new Error("empty"); }
      if (task === "talk") {
        const notes = Object.fromEntries(done.map((item) => [item.key, item.text]));
        d.commit((now) => ({ ...now, slides: now.slides.map((slide) => (notes[slide.id] ? { ...slide, notes: notes[slide.id] } : slide)) }));
        setPanel("talk");
      } else {
        d.commit((now) => ({ ...done.reduce((next, item) => writeSpot(next, item.key, rewrite(spots.find((spot) => spot.key === item.key).html, item.text)), now), ...(lang ? { lang } : {}) }));
      }
      toast.success({ talk: "Speaker notes written", translate: "Slides translated" }[task] || "Text updated", { action: { label: "Undo", onClick: d.undo } });
    } catch (error) {
      const text = String(error?.message || "");
      toast.error(/quota|neuron|limit|429|allocation/i.test(text) ? "The AI allowance for today is used up. Try again tomorrow." : "The assistant couldn't finish that. Try again.");
    } finally {
      setBusy("");
    }
  };
  return { busy, run };
}
