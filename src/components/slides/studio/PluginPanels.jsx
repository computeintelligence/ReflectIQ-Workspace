import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, ExternalLink, FlipHorizontal2, FlipVertical2, Loader2, RotateCw } from "lucide-react";
import { toast } from "sonner";
import { field, ghost, solid } from "@/components/slides/studio/ui";
import { LANGUAGES } from "@/components/slides/studio/presets";
import { htmlToText, replaceInHtml, textSpots, textToHtml, writeSpot } from "@/lib/deck/model";
import { typograf } from "@/lib/deck/typograf";
import { cn } from "@/lib/utils";

const Box = ({ children }) => <div className="space-y-2.5 p-3">{children}</div>;
const Small = ({ children }) => <p className="text-[11.5px] leading-snug text-[#666]">{children}</p>;

function Jitsi({ d }) {
  const room = `https://meet.jit.si/ReflectIQ-${d.deck.collabKey.slice(0, 16)}`;
  return (
    <Box>
      <p>A video room for this presentation. Everyone with the link joins the same call.</p>
      <a href={room} target="_blank" rel="noopener noreferrer" className={cn(solid, "w-full")}><ExternalLink className="h-4 w-4" />Open the call</a>
      <button type="button" className={cn(ghost, "w-full")} onClick={() => navigator.clipboard.writeText(room).then(() => toast.success("Call link copied"), () => toast.error("Copy was blocked by the browser."))}><Copy className="h-4 w-4" />Copy call link</button>
      <Small>Opens meet.jit.si in a new tab. Jitsi may ask the first person to sign in.</Small>
    </Box>
  );
}

const START = { brightness: 100, contrast: 100, saturate: 100, blur: 0, sepia: 0, grayscale: 0, hue: 0, turn: 0, flipX: false, flipY: false, l: 0, t: 0, r: 0, b: 0 };
const LOOKS = [["Original", {}], ["Vivid", { saturate: 150, contrast: 112 }], ["Mono", { grayscale: 100, contrast: 110 }], ["Warm", { sepia: 35, saturate: 125 }], ["Cool", { hue: 12, saturate: 90, brightness: 104 }], ["Faded", { contrast: 82, brightness: 112, saturate: 75 }]];
const RANGES = [["brightness", "Brightness", 20, 200], ["contrast", "Contrast", 20, 200], ["saturate", "Colour", 0, 250], ["hue", "Tint", -180, 180], ["sepia", "Sepia", 0, 100], ["blur", "Blur", 0, 20], ["l", "Crop left %", 0, 45], ["r", "Crop right %", 0, 45], ["t", "Crop top %", 0, 45], ["b", "Crop bottom %", 0, 45]];

function draw(canvas, image, now, limit) {
  const sx = (image.naturalWidth * now.l) / 100;
  const sy = (image.naturalHeight * now.t) / 100;
  const sw = image.naturalWidth - sx - (image.naturalWidth * now.r) / 100;
  const sh = image.naturalHeight - sy - (image.naturalHeight * now.b) / 100;
  const k = Math.min(1, limit / Math.max(sw, sh));
  const side = now.turn % 180 !== 0;
  canvas.width = Math.round((side ? sh : sw) * k);
  canvas.height = Math.round((side ? sw : sh) * k);
  const ctx = canvas.getContext("2d");
  ctx.filter = `brightness(${now.brightness}%) contrast(${now.contrast}%) saturate(${now.saturate}%) sepia(${now.sepia}%) grayscale(${now.grayscale}%) hue-rotate(${now.hue}deg) blur(${(now.blur * k * sw) / 1000}px)`;
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((now.turn * Math.PI) / 180);
  ctx.scale(now.flipX ? -1 : 1, now.flipY ? -1 : 1);
  ctx.drawImage(image, sx, sy, sw, sh, (-sw * k) / 2, (-sh * k) / 2, sw * k, sh * k);
}

export function PhotoEditor({ d, place = "slide" }) {
  const el = d.one?.type === "image" ? d.one : null;
  const url = el ? (el.uri ? d.urls[el.uri] : el.url) : "";
  const [now, setNow] = useState(START);
  const [image, setImage] = useState(null);
  const [busy, setBusy] = useState(false);
  const canvas = useRef(null);
  useEffect(() => {
    setNow(START);
    setImage(null);
    if (!url) return undefined;
    let live = true;
    const next = new Image();
    next.crossOrigin = "anonymous";
    next.onload = () => live && setImage(next);
    next.onerror = () => live && toast.error("This picture's website doesn't allow editing. Upload the picture instead.");
    next.src = url;
    return () => { live = false; };
  }, [url]);
  useEffect(() => { if (image && canvas.current) draw(canvas.current, image, now, 420); }, [image, now]);
  if (!url) return <Box><p>Select a picture on the {place} to edit it.</p></Box>;
  const save = async () => {
    setBusy(true);
    try {
      const big = document.createElement("canvas");
      draw(big, image, now, 2400);
      const blob = await new Promise((resolve) => big.toBlob(resolve, "image/png"));
      const saved = await d.upload(new File([blob], "edited.png", { type: "image/png" }));
      if (saved) { d.mapEls([el.id], () => ({ uri: saved.uri, url: undefined })); toast.success("Picture updated"); }
    } catch {
      toast.error("We couldn't save that edit.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Box>
      <div className="flex min-h-[110px] items-center justify-center rounded bg-[#f1f1f1] p-1">{image ? <canvas ref={canvas} className="max-h-[170px] max-w-full" /> : <Loader2 className="h-5 w-5 animate-spin" />}</div>
      <div className="grid grid-cols-3 gap-1">{LOOKS.map(([name, look]) => <button key={name} type="button" className={cn(ghost, "h-7 px-1 text-[12px]")} onClick={() => setNow({ ...START, l: now.l, r: now.r, t: now.t, b: now.b, turn: now.turn, flipX: now.flipX, flipY: now.flipY, ...look })}>{name}</button>)}</div>
      <div className="grid grid-cols-3 gap-1"><button type="button" aria-label="Turn right" className={ghost} onClick={() => setNow({ ...now, turn: (now.turn + 90) % 360 })}><RotateCw className="h-4 w-4" /></button><button type="button" aria-label="Flip left to right" className={ghost} onClick={() => setNow({ ...now, flipX: !now.flipX })}><FlipHorizontal2 className="h-4 w-4" /></button><button type="button" aria-label="Flip top to bottom" className={ghost} onClick={() => setNow({ ...now, flipY: !now.flipY })}><FlipVertical2 className="h-4 w-4" /></button></div>
      {RANGES.map(([id, label, min, max]) => <label key={id} className="block"><span className="flex justify-between"><span>{label}</span><span>{now[id]}</span></span><input type="range" aria-label={label} min={min} max={max} value={now[id]} onChange={(event) => setNow({ ...now, [id]: Number(event.target.value) })} className="w-full accent-[#2b66d4]" /></label>)}
      <button type="button" disabled={!image || busy} className={cn(solid, "w-full")} onClick={save}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Apply to {place}</button>
    </Box>
  );
}

const slidesOf = (d, all) => (all ? d.deck.slides : [d.slide]);
const Scope = ({ all, setAll }) => <div className="grid grid-cols-2 gap-1" role="group" aria-label="Where to work">{[[false, "This slide"], [true, "All slides"]].map(([value, label]) => <button key={label} type="button" aria-pressed={all === value} onClick={() => setAll(value)} className={cn(ghost, "px-1", all === value && "border-[#2b66d4] bg-[#eef3fd]")}>{label}</button>)}</div>;

function Typograf({ d }) {
  const [all, setAll] = useState(true);
  const found = useMemo(() => slidesOf(d, all).flatMap(textSpots).map((spot) => ({ ...spot, next: replaceInHtml(spot.html, typograf) })).filter((spot) => htmlToText(spot.next) !== htmlToText(spot.html)), [d, all]);
  return (
    <Box>
      <p>Sets curly quotes, proper dashes, ellipses and single spaces.</p>
      <Scope all={all} setAll={setAll} />
      <p role="status" className="font-medium">{found.length ? `${found.length} text ${found.length === 1 ? "box" : "boxes"} to tidy` : "Typography is already tidy."}</p>
      {found.slice(0, 6).map((spot) => <p key={spot.key} className="rounded border border-[#e2e2e2] p-2 text-[12px]">{htmlToText(spot.next).slice(0, 120)}</p>)}
      <button type="button" className={cn(solid, "w-full")} disabled={!found.length} onClick={() => { d.commit((deck) => found.reduce((now, spot) => writeSpot(now, spot.key, spot.next), deck)); toast.success("Typography tidied"); }}>Tidy text</button>
    </Box>
  );
}

function LanguageTool({ d }) {
  const [state, setState] = useState({ busy: false, issues: null });
  const [all, setAll] = useState(false);
  const check = async () => {
    setState({ busy: true, issues: null });
    try {
      const spots = slidesOf(d, all).flatMap(textSpots);
      let text = "";
      const parts = [];
      spots.forEach((spot) => { const words = htmlToText(spot.html); if (text.length + words.length > 18000) return; parts.push({ ...spot, from: text.length, to: text.length + words.length }); text += `${words}\n\n`; });
      if (!text.trim()) { setState({ busy: false, issues: [] }); return; }
      const code = LANGUAGES.some(([id]) => id === d.deck.lang) && !["zu", "xh", "af", "yo", "ig", "ha", "sw"].includes(d.deck.lang) ? d.deck.lang : "auto";
      const response = await fetch("https://api.languagetool.org/v2/check", { method: "POST", body: new URLSearchParams({ text, language: code }) });
      if (!response.ok) throw new Error("unavailable");
      const { matches } = await response.json();
      setState({ busy: false, issues: matches.map((match, i) => { const spot = parts.find((part) => match.offset >= part.from && match.offset < part.to); return spot && { id: i, spot, bad: text.slice(match.offset, match.offset + match.length), message: match.message, options: match.replacements.slice(0, 4).map((item) => item.value) }; }).filter(Boolean) });
    } catch {
      setState({ busy: false, issues: null });
      toast.error("LanguageTool didn't answer. Its free service allows a few checks a minute.");
    }
  };
  const fix = (issue, value) => {
    const spot = d.live.current.slides.flatMap(textSpots).find((item) => item.key === issue.spot.key);
    let done = false;
    const html = spot && replaceInHtml(spot.html, (text) => { if (done || !text.includes(issue.bad)) return text; done = true; return text.replace(issue.bad, () => value); });
    if (done) d.commit((deck) => writeSpot(deck, issue.spot.key, html));
    else toast("Those words have changed since the check.");
    setState((now) => ({ ...now, issues: now.issues.filter((item) => item.id !== issue.id) }));
  };
  return (
    <Box>
      <Scope all={all} setAll={setAll} />
      <button type="button" className={cn(solid, "w-full")} disabled={state.busy} onClick={check}>{state.busy && <Loader2 className="h-4 w-4 animate-spin" />}Check text</button>
      <Small>Sends the text to LanguageTool's free service when you press Check.</Small>
      {state.issues && !state.issues.length && <p role="status">No issues found.</p>}
      {state.issues?.map((issue) => (
        <div key={issue.id} className="rounded border border-[#e2e2e2] p-2">
          <button type="button" className="text-left" onClick={() => { d.setIndex(d.deck.slides.findIndex((slide) => issue.spot.key.startsWith(slide.id))); d.setSel([issue.spot.el.id]); }}><b className="text-[#c0392b]">{issue.bad}</b><span className="block text-[12px]">{issue.message}</span></button>
          <div className="mt-1.5 flex flex-wrap gap-1">{issue.options.map((value) => <button key={value} type="button" className={cn(ghost, "h-6 px-2 text-[12px]")} onClick={() => fix(issue, value)}>{value.trim() || "Remove"}</button>)}</div>
        </div>
      ))}
    </Box>
  );
}

export function Thesaurus({ ui, place = "slide" }) {
  const [word, setWord] = useState("");
  const [found, setFound] = useState(null);
  const [busy, setBusy] = useState(false);
  const look = async (value) => {
    const term = value.trim();
    if (!term) return;
    setWord(term);
    setBusy(true);
    try {
      const ask = (rule) => fetch(`https://api.datamuse.com/words?${rule}=${encodeURIComponent(term)}&max=24`).then((response) => { if (!response.ok) throw new Error("unavailable"); return response.json(); });
      const [same, near, opposite] = await Promise.all([ask("rel_syn"), ask("ml"), ask("rel_ant")]);
      setFound([["Synonyms", same], ["Similar meaning", near.filter((item) => !same.some((one) => one.word === item.word)).slice(0, 14)], ["Opposites", opposite]].filter(([, list]) => list.length));
    } catch {
      toast.error("The thesaurus didn't answer. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Box>
      <form className="flex gap-1" onSubmit={(event) => { event.preventDefault(); look(word); }}><input aria-label="Word" value={word} onChange={(event) => setWord(event.target.value)} placeholder="Type a word" className={field} /><button type="submit" className={solid} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Find"}</button></form>
      <button type="button" className={cn(ghost, "w-full")} onMouseDown={(event) => event.preventDefault()} onClick={() => { const picked = ui.selectedText(); if (picked) look(picked); else toast(`Select a word on the ${place} first`); }}>Look up the selected word</button>
      <Small>Pick a word below to put it on the {place} in place of the selected text.</Small>
      {found && !found.length && <p role="status">No matches for “{word}”.</p>}
      {found?.map(([name, list]) => <div key={name}><h3 className="mb-1 font-semibold">{name}</h3><div className="flex flex-wrap gap-1">{list.map((item) => <button key={item.word} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => ui.insertText(item.word)} className={cn(ghost, "h-6 px-2 text-[12px]")}>{item.word}</button>)}</div></div>)}
    </Box>
  );
}

const DEEPL = [["en-us", "English"], ["fr", "French"], ["es", "Spanish"], ["pt-pt", "Portuguese"], ["de", "German"], ["it", "Italian"], ["nl", "Dutch"], ["ar", "Arabic"], ["zh-hans", "Chinese"], ["ja", "Japanese"], ["ko", "Korean"], ["pl", "Polish"], ["tr", "Turkish"], ["sv", "Swedish"]];
function DeepL({ d }) {
  const [to, setTo] = useState("fr");
  const [back, setBack] = useState("");
  const spot = d.one?.html ? d.one : null;
  const text = spot ? htmlToText(spot.html) : "";
  return (
    <Box>
      <p>{spot ? "Translate the selected text with DeepL, then paste the result back." : "Select a text box on the slide first."}</p>
      <p className="max-h-24 overflow-auto rounded bg-[#f4f4f4] p-2 text-[12px]">{text || "Nothing selected"}</p>
      <label className="block">Translate to<select value={to} onChange={(event) => setTo(event.target.value)} className={cn(field, "mt-1")}>{DEEPL.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
      <button type="button" disabled={!text} className={cn(solid, "w-full")} onClick={() => window.open(`https://www.deepl.com/translator#auto/${to}/${encodeURIComponent(text.slice(0, 1500))}`, "_blank", "noopener")}><ExternalLink className="h-4 w-4" />Open in DeepL</button>
      <textarea aria-label="Translated text" rows={4} value={back} onChange={(event) => setBack(event.target.value)} placeholder="Paste the translation here" className={cn(field, "h-auto py-1.5")} />
      <button type="button" disabled={!spot || !back.trim()} className={cn(ghost, "w-full")} onClick={() => { d.mapEls([spot.id], () => ({ html: textToHtml(back.trim()) })); setBack(""); }}>Replace text on slide</button>
      <Small>To translate every slide in place, use AI Tools › Translation.</Small>
    </Box>
  );
}

export const PLUGIN_PANELS = {
  jitsi: { title: "Jitsi call", Body: Jitsi }, photo: { title: "Photo editor", Body: PhotoEditor }, typograf: { title: "Typograf", Body: Typograf },
  languagetool: { title: "LanguageTool", Body: LanguageTool }, thesaurus: { title: "Thesaurus", Body: Thesaurus }, deepl: { title: "DeepL", Body: DeepL },
};
