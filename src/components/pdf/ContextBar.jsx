import { Bold, Check, Italic, Replace, Trash2 } from "lucide-react";
import { DRAWN, FILLABLE, INKS, MARKERS, TOOLS } from "@/components/pdf/tools";
import { FONTS } from "@/lib/pdf/engine";
import { cn } from "@/lib/utils";

const SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 64];
const hold = (event) => event.preventDefault(); // keeps the caret in the words being edited

function Swatches({ colors, value, onPick, label, custom = true, none }) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-1">
      {none && <button type="button" onMouseDown={hold} onClick={() => onPick("")} aria-label="No fill" title="No fill" aria-pressed={!value} className="h-7 w-7 rounded-full border border-line bg-[linear-gradient(135deg,transparent_46%,#dc2626_46%,#dc2626_54%,transparent_54%)] aria-pressed:ring-2 aria-pressed:ring-brand-violet" />}
      {colors.map((color) => (
        <button key={color} type="button" onMouseDown={hold} onClick={() => onPick(color)} aria-label={`${label} ${color}`} aria-pressed={value?.toLowerCase() === color.toLowerCase()} className="h-7 w-7 rounded-full border border-black/10 ring-offset-1 ring-offset-surface aria-pressed:ring-2 aria-pressed:ring-brand-violet" style={{ backgroundColor: color }} />
      ))}
      {custom && (
        <label title="Another colour" className="relative h-7 w-7 cursor-pointer overflow-hidden rounded-full" style={{ background: "conic-gradient(#e11d48,#f59e0b,#10b981,#3b82f6,#8b5cf6,#e11d48)" }}>
          <input type="color" value={value || "#111827"} onChange={(event) => onPick(event.target.value)} aria-label={`${label}: another colour`} className="absolute inset-0 cursor-pointer opacity-0" />
        </label>
      )}
    </div>
  );
}

const BUTTON = "inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-ink hover:bg-canvas aria-pressed:bg-brand-violet/10 aria-pressed:text-brand-violet";
const SELECT = "h-9 rounded-lg border border-line bg-surface px-2 text-[13px] text-ink outline-none";

function TextStyle({ style, onStyle }) {
  const size = Math.round(style.size * 10) / 10;
  return (
    <>
      <select value={style.family} onChange={(event) => onStyle({ family: event.target.value })} aria-label="Font" className={SELECT}>{FONTS.map((font) => <option key={font.id} value={font.id}>{font.label}</option>)}</select>
      <select value={size} onChange={(event) => onStyle({ size: Number(event.target.value) })} aria-label="Size" className={cn(SELECT, "w-[4.5rem]")}>
        {[...new Set([...SIZES, size])].sort((a, b) => a - b).map((item) => <option key={item} value={item}>{item}</option>)}
      </select>
      <button type="button" onMouseDown={hold} onClick={() => onStyle({ bold: !style.bold })} aria-label="Bold" aria-pressed={Boolean(style.bold)} className={BUTTON}><Bold className="h-4 w-4" aria-hidden="true" /></button>
      <button type="button" onMouseDown={hold} onClick={() => onStyle({ italic: !style.italic })} aria-label="Italic" aria-pressed={Boolean(style.italic)} className={BUTTON}><Italic className="h-4 w-4" aria-hidden="true" /></button>
      <Swatches label="Text colour" colors={INKS} value={style.color} onPick={(color) => onStyle({ color })} />
    </>
  );
}

// The settings for whatever is in hand: the words being edited, the selected
// picture or drawing, or the tool about to be used.
export default function ContextBar({ tool, draft, selected, look, onLook, onStyle, onDone, onDelete, onRecolor, onSwap }) {
  let content = <p className="truncate text-[13px] text-ink-muted">{TOOLS[tool].hint}</p>;
  if (draft) {
    content = (
      <>
        <TextStyle style={draft.style} onStyle={onStyle} />
        {!draft.isNew && <button type="button" onMouseDown={hold} onClick={onDelete} className={cn(BUTTON, "text-destructive")}><Trash2 className="h-4 w-4" aria-hidden="true" />Delete</button>}
        <button type="button" onMouseDown={hold} onClick={onDone} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-violet px-3 text-[13px] font-semibold text-white"><Check className="h-4 w-4" aria-hidden="true" />Done</button>
      </>
    );
  } else if (selected) {
    content = (
      <>
        <span className="text-[13px] font-semibold text-ink">{selected.kind === "image" ? "Picture" : "Drawing"}</span>
        {selected.nested && <span className="text-[13px] text-ink-muted">Part of a group in this PDF, so it can only be covered.</span>}
        {selected.kind === "image" && !selected.nested && <label className={cn(BUTTON, "cursor-pointer")}><Replace className="h-4 w-4" aria-hidden="true" />Replace<input type="file" accept="image/*" onChange={(event) => { onSwap(event.target.files?.[0]); event.target.value = ""; }} className="sr-only" /></label>}
        {selected.kind === "shape" && !selected.nested && <Swatches label="Colour" colors={INKS} value="" onPick={onRecolor} />}
        {!selected.nested && <button type="button" onClick={onDelete} className={cn(BUTTON, "text-destructive")}><Trash2 className="h-4 w-4" aria-hidden="true" />Delete</button>}
      </>
    );
  } else if (["text", "date", "name", "initials"].includes(tool)) {
    content = <TextStyle style={{ ...look, size: look.size }} onStyle={onLook} />;
  } else if (tool === "highlight") {
    content = <Swatches label="Highlighter" colors={MARKERS} value={look.marker} custom={false} onPick={(marker) => onLook({ marker })} />;
  } else if (["check", "cross", "dot", "underline", "strike"].includes(tool)) {
    content = <Swatches label="Colour" colors={INKS.slice(0, 5)} value={look.color} onPick={(color) => onLook({ color })} />;
  } else if (DRAWN.includes(tool)) {
    content = (
      <>
        <Swatches label="Line colour" colors={INKS.slice(0, 5)} value={look.color} onPick={(color) => onLook({ color })} />
        <select value={look.width} onChange={(event) => onLook({ width: Number(event.target.value) })} aria-label="Line width" className={SELECT}>{[0.75, 1, 1.5, 2, 3, 5, 8].map((width) => <option key={width} value={width}>{width} pt</option>)}</select>
        <select value={look.dash ? "dashed" : "solid"} onChange={(event) => onLook({ dash: event.target.value === "dashed" })} aria-label="Line style" className={SELECT}><option value="solid">Solid</option><option value="dashed">Dashed</option></select>
        <select value={look.opacity} onChange={(event) => onLook({ opacity: Number(event.target.value) })} aria-label="Opacity" className={SELECT}>{[1, 0.75, 0.5, 0.25].map((value) => <option key={value} value={value}>{value * 100}% opaque</option>)}</select>
        {FILLABLE.includes(tool) && <><span className="pl-2 text-[13px] text-ink-muted">Fill</span><Swatches label="Fill" none colors={["#FFFFFF", ...MARKERS.slice(0, 3)]} value={look.fill} onPick={(fill) => onLook({ fill })} /></>}
      </>
    );
  }
  return <div className="flex min-h-12 items-center gap-1.5 overflow-x-auto border-b border-line bg-surface px-3 py-1.5 [scrollbar-width:none] [&>*]:shrink-0">{content}</div>;
}
