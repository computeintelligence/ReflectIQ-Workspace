import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { docAi } from "@/lib/docs-ai-fns";

// One answer is only so long, so a document goes over in small pieces.
function batches(items) {
  const out = [];
  let size = 0;
  items.forEach((item) => {
    if (!out.length || out[out.length - 1].length >= 24 || size + item.text.length > 6000) { out.push([]); size = 0; }
    out[out.length - 1].push({ key: item.key, text: item.text.slice(0, 8000) });
    size += item.text.length;
  });
  return out;
}

const DOING = { summary: "Summarising…", translate: "Translating…", action: "Working on it…", smartart: "Reading the text…" };

// The AI Tools tab: works on the selected paragraphs, or on the whole document
// when nothing is selected.
export default function useDocAi({ editor, title, onAnswer }) {
  const call = useServerFn(docAi);
  const [busy, setBusy] = useState("");

  const run = async (task, request = "") => {
    if (busy) return null;
    const blocks = editor()?.blocks() || [];
    if (!blocks.length) { toast("There is no text to work on yet."); return null; }
    setBusy(DOING[task]);
    try {
      const send = (items) => call({ data: { task, request, title: String(title || "").slice(0, 300), items } });
      const parts = batches(blocks);
      if (task === "summary" || task === "smartart") {
        // As much of the document as one request can hold.
        const items = [];
        let size = 0;
        parts.flat().forEach((item) => { if (items.length < 200 && size + item.text.length < 22000) { items.push(item); size += item.text.length; } });
        const result = await send(items);
        if (task === "smartart") return result.items.map((item) => { const [t, ...d] = item.text.split("|"); return { t: t.trim(), ...(d.length ? { d: d.join("|").trim() } : {}) }; });
        if (!result.reply) throw new Error("empty");
        onAnswer({ title: items.length < blocks.length ? "Summary of the first part" : "Summary", text: result.reply });
        return null;
      }
      const done = [];
      let reply = "";
      for (let i = 0; i < parts.length; i += 1) {
        if (parts.length > 1) setBusy(`${DOING[task]} ${i + 1} of ${parts.length}`);
        const result = await send(parts[i]);
        done.push(...result.items);
        reply = reply || result.reply;
      }
      if (!done.length) {
        if (!reply) throw new Error("empty");
        onAnswer({ title: "Answer", text: reply });
        return null;
      }
      const changed = editor().applyBlocks(blocks, done);
      if (changed) toast.success(`${changed} ${changed === 1 ? "paragraph" : "paragraphs"} updated`, { action: { label: "Undo", onClick: () => editor().undo() } });
      else toast("The assistant found nothing to change.");
    } catch (error) {
      toast.error(/quota|neuron|limit|429|allocation/i.test(String(error?.message)) ? "The AI allowance for today is used up. Try again tomorrow." : "The assistant couldn't finish that. Try again.");
    } finally {
      setBusy("");
    }
    return null;
  };

  return { busy, run };
}
