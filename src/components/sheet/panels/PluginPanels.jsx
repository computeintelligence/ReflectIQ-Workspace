import { useMemo, useState } from "react";
import { Copy, ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PhotoEditor, Thesaurus } from "@/components/slides/studio/PluginPanels";
import { typograf } from "@/lib/deck/typograf";
import { readPicture } from "@/lib/sheet/objects";
import { parseRef, refOf } from "@/lib/sheet/refs";
import { Box, Label, Small, cn, field, ghost, main } from "./bits";

const textCells = (sheet) => Object.entries(sheet.cells).filter(([, cell]) => typeof cell.v === "string" && cell.v && cell.v[0] !== "=" && cell.v[0] !== "'").map(([key, cell]) => { const at = parseRef(key); return { key, r: at.row, c: at.col, text: cell.v }; }).sort((a, b) => a.r - b.r || a.c - b.c);

function Jitsi({ file }) {
  const room = `https://meet.jit.si/ReflectIQ-${file.id.replace(/-/g, "").slice(0, 20)}`;
  return <Box><p>A video room for this spreadsheet. Everyone with the link joins the same call.</p><a href={room} target="_blank" rel="noopener noreferrer" className={main}><ExternalLink className="h-4 w-4" aria-hidden="true" />Open the call</a><button type="button" className={cn(ghost, "w-full")} onClick={() => navigator.clipboard.writeText(room).then(() => toast.success("Call link copied"), () => toast("Your browser blocked copying."))}><Copy className="h-4 w-4" aria-hidden="true" />Copy call link</button><Small>Opens meet.jit.si in a new tab. Jitsi may ask the first person to sign in.</Small></Box>;
}

function Photo({ object, run }) {
  const d = {
    one: object?.kind === "image" ? { id: object.id, type: "image", url: object.data.src } : null,
    urls: {},
    upload: async (picked) => { const made = await readPicture(picked); return { uri: made.src, made }; },
    mapEls: (_ids, change) => { const { uri } = change(); const image = new Image(); image.onload = () => run("setObject", object.id, { h: Math.round((object.w * image.naturalHeight) / image.naturalWidth), data: { ...object.data, src: uri } }); image.src = uri; },
  };
  return <PhotoEditor d={d} place="sheet" />;
}

function Typograf({ wb, run }) {
  const found = useMemo(() => textCells(wb.sheet).map((cell) => ({ ...cell, next: typograf(cell.text) })).filter((cell) => cell.next !== cell.text), [wb.sheet]);
  return <Box><p>Sets curly quotes, proper dashes, ellipses and single spaces in this sheet&apos;s text.</p><p role="status" className="font-medium">{found.length ? `${found.length} ${found.length === 1 ? "cell" : "cells"} to tidy` : "Typography is already tidy."}</p>{found.slice(0, 8).map((cell) => <p key={cell.key} className="rounded border border-[#e2e2e2] p-2 text-[12px]"><b>{cell.key}</b> {cell.next.slice(0, 120)}</p>)}<button type="button" className={main} disabled={!found.length} onClick={() => run("writeCells", found.map(({ r, c, next }) => [r, c, next]))}>Tidy text</button></Box>;
}

function LanguageTool({ wb, run, onGo }) {
  const [state, setState] = useState({ busy: false, issues: null });
  const check = async () => {
    setState({ busy: true, issues: null });
    try {
      let text = "";
      const parts = [];
      textCells(wb.sheet).forEach((cell) => { if (text.length + cell.text.length > 18000) return; parts.push({ ...cell, from: text.length, to: text.length + cell.text.length }); text += `${cell.text}\n\n`; });
      if (!text.trim()) { setState({ busy: false, issues: [] }); return; }
      const response = await fetch("https://api.languagetool.org/v2/check", { method: "POST", body: new URLSearchParams({ text, language: "auto" }) });
      if (!response.ok) throw new Error("unavailable");
      const { matches } = await response.json();
      setState({ busy: false, issues: matches.map((match, i) => { const spot = parts.find((part) => match.offset >= part.from && match.offset + match.length <= part.to); return spot && { id: i, spot, at: match.offset - spot.from, bad: text.slice(match.offset, match.offset + match.length), message: match.message, options: match.replacements.slice(0, 4).map((item) => item.value) }; }).filter(Boolean) });
    } catch { setState({ busy: false, issues: null }); toast.error("LanguageTool didn't answer. Its free service allows a few checks a minute."); }
  };
  const fix = (issue, value) => {
    const now = wb.sheet.cells[issue.spot.key]?.v;
    const at = String(now ?? "").slice(issue.at, issue.at + issue.bad.length) === issue.bad ? issue.at : String(now ?? "").indexOf(issue.bad);
    if (at < 0) toast("Those words have changed since the check."); else run("writeCells", [[issue.spot.r, issue.spot.c, now.slice(0, at) + value + now.slice(at + issue.bad.length)]]);
    setState((old) => ({ ...old, issues: old.issues.filter((item) => item.id !== issue.id) }));
  };
  return (
    <Box>
      <button type="button" className={main} disabled={state.busy} onClick={check}>{state.busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}Check this sheet</button>
      <Small>Sends the sheet&apos;s text to LanguageTool&apos;s free service when you press Check.</Small>
      {state.issues && !state.issues.length && <p role="status">No issues found.</p>}
      {state.issues?.map((issue) => <div key={issue.id} className="rounded border border-[#e2e2e2] p-2"><button type="button" className="text-left" onClick={() => onGo(issue.spot)}><b className="text-[#b42318]">{issue.bad}</b> <span className="text-[11px] text-[#5b6475]">{issue.spot.key}</span><span className="block text-[12px]">{issue.message}</span></button><div className="mt-1.5 flex flex-wrap gap-1">{issue.options.map((value) => <button key={value} type="button" className={cn(ghost, "h-6 px-2 text-[12px]")} onClick={() => fix(issue, value)}>{value.trim() || "Remove"}</button>)}</div></div>)}
    </Box>
  );
}

const TO = [["en-us", "English"], ["fr", "French"], ["es", "Spanish"], ["pt-pt", "Portuguese"], ["de", "German"], ["it", "Italian"], ["nl", "Dutch"], ["ar", "Arabic"], ["zh-hans", "Chinese"], ["ja", "Japanese"], ["ko", "Korean"], ["pl", "Polish"], ["tr", "Turkish"], ["sv", "Swedish"]];
function DeepL({ wb, run }) {
  const [to, setTo] = useState("fr");
  const [back, setBack] = useState("");
  const { sheet, area } = wb;
  const cells = textCells(sheet).filter((cell) => cell.r >= area.r1 && cell.r <= area.r2 && cell.c >= area.c1 && cell.c <= area.c2);
  const text = cells.map((cell) => cell.text.replace(/\s+/g, " ")).join("\n");
  const lines = back.trim().split(/\n/).map((line) => line.trim()).filter(Boolean);
  return <Box><p>{cells.length ? "Translate the selected cells in DeepL, then paste the result back." : "Select cells with text first."}</p><p className="max-h-24 overflow-auto whitespace-pre-wrap rounded bg-[#f4f4f4] p-2 text-[12px]">{text || "Nothing selected"}</p><Label text="Translate to"><select value={to} onChange={(event) => setTo(event.target.value)} className={field}>{TO.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></Label><button type="button" disabled={!text} className={main} onClick={() => window.open(`https://www.deepl.com/translator#auto/${to}/${encodeURIComponent(text.slice(0, 1500))}`, "_blank", "noopener")}><ExternalLink className="h-4 w-4" aria-hidden="true" />Open in DeepL</button><textarea aria-label="Translated text" rows={5} value={back} onChange={(event) => setBack(event.target.value)} placeholder="Paste the translation here, one cell to a line" className={cn(field, "h-auto py-1.5")} /><button type="button" disabled={!lines.length || lines.length !== cells.length} className={cn(ghost, "w-full")} onClick={() => { run("writeCells", cells.map((cell, i) => [cell.r, cell.c, lines[i]])); setBack(""); }}>Replace the cells</button>{lines.length > 0 && lines.length !== cells.length && <Small bad>{cells.length} cells are selected but {lines.length} lines were pasted.</Small>}</Box>;
}

function Words({ wb, run }) {
  const at = refOf(wb.sel.r, wb.sel.c);
  const now = wb.sheet.cells[at]?.v;
  const plain = typeof now === "string" && now[0] !== "=" ? now : "";
  return <Thesaurus place="sheet" ui={{ selectedText: () => plain, insertText: (word) => run("writeCells", [[wb.sel.r, wb.sel.c, word]]) }} />;
}

export const PLUGIN_NAMES = { jitsi: "Jitsi call", photo: "Photo editor", typograf: "Typograf", languagetool: "LanguageTool", thesaurus: "Thesaurus", deepl: "DeepL" };
export function PluginPanel({ id, ...rest }) {
  const Body = { jitsi: Jitsi, photo: Photo, typograf: Typograf, languagetool: LanguageTool, thesaurus: Words, deepl: DeepL }[id];
  return Body ? <Body {...rest} /> : null;
}
