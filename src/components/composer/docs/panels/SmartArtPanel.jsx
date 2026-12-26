import { useEffect, useRef } from "react";
import AiMark from "@/components/reflectiq/AiMark";
import { ArrowDown, ArrowUp, IndentDecrease, IndentIncrease, Plus, Trash2 } from "lucide-react";
import { field, ghost } from "@/components/slides/studio/ui";
import { SMART_LAYOUTS, SMART_MAX, smartArtSvg, smartLayout } from "@/lib/smart-art";
import { cn } from "@/lib/utils";

const Icon = ({ label, icon: Glyph, ...rest }) => (
  <button type="button" aria-label={label} title={label} className="flex h-7 w-7 items-center justify-center rounded text-[#555] hover:bg-[#f1f3f7] disabled:opacity-30" {...rest}><Glyph className="h-3.5 w-3.5" aria-hidden="true" /></button>
);

// The text pane: a diagram's points as a plain list. Typing here redraws the
// diagram at once, and any layout can be tried on the same points.
export default function SmartArtPanel({ data, point, onChange, onFill, busy }) {
  const list = useRef(null);
  const { items } = data;
  const { levels } = smartLayout(data.layout);
  const set = (next) => onChange({ ...data, items: next });
  const patch = (i, values) => set(items.map((item, at) => (at === i ? { ...item, ...values } : item)));
  const focus = (i) => list.current?.querySelectorAll("[data-title]")[i]?.focus();
  const add = (after = items.length - 1) => {
    if (items.length >= SMART_MAX) return;
    set([...items.slice(0, after + 1), { t: "", ...(levels ? { l: Math.max(items[after]?.l || 0, after < 0 ? 0 : 1) } : {}) }, ...items.slice(after + 1)]);
    setTimeout(() => focus(after + 1), 0);
  };
  const shift = (i, by) => {
    const next = [...items];
    next.splice(i + by, 0, next.splice(i, 1)[0]);
    set(next);
  };

  // A click on part of the diagram lands on that point's words.
  useEffect(() => {
    if (point) focus(point.index);
  }, [point]);

  return (
    <div className="space-y-3 p-3">
      <ol ref={list} className="space-y-2">
        {items.map((item, i) => (
          <li key={i} className="rounded-lg border border-[#e2e5ec] p-1.5" style={levels ? { marginLeft: (item.l || 0) * 14 } : undefined}>
            <input
              data-title
              aria-label={`Point ${i + 1}`}
              value={item.t || ""}
              maxLength={160}
              placeholder={`Point ${i + 1}`}
              onChange={(event) => patch(i, { t: event.target.value })}
              onKeyDown={(event) => {
                if (event.key === "Enter") { event.preventDefault(); add(i); }
                if (event.key === "Backspace" && !item.t && !item.d && items.length > 1) { event.preventDefault(); set(items.filter((_, at) => at !== i)); setTimeout(() => focus(Math.max(0, i - 1)), 0); }
              }}
              className={cn(field, "font-medium")}
            />
            <input aria-label={`Detail for point ${i + 1}`} value={item.d || ""} maxLength={240} placeholder="Detail (optional)" onChange={(event) => patch(i, { d: event.target.value })} className={cn(field, "mt-1 h-7 border-transparent bg-[#f6f7fa] text-[12px]")} />
            <div className="mt-0.5 flex">
              {levels && <Icon label="Move out a level" icon={IndentDecrease} disabled={!item.l} onClick={() => patch(i, { l: item.l - 1 })} />}
              {levels && <Icon label="Move in a level" icon={IndentIncrease} disabled={i === 0 || (item.l || 0) >= 3} onClick={() => patch(i, { l: (item.l || 0) + 1 })} />}
              <Icon label="Move point up" icon={ArrowUp} disabled={i === 0} onClick={() => shift(i, -1)} />
              <Icon label="Move point down" icon={ArrowDown} disabled={i === items.length - 1} onClick={() => shift(i, 1)} />
              <span className="flex-1" />
              <Icon label="Remove point" icon={Trash2} disabled={items.length === 1} onClick={() => set(items.filter((_, at) => at !== i))} />
            </div>
          </li>
        ))}
      </ol>
      <div className="grid grid-cols-2 gap-1.5">
        <button type="button" className={ghost} disabled={items.length >= SMART_MAX} onClick={() => add()}><Plus className="h-4 w-4" aria-hidden="true" />Add point</button>
        <button type="button" className={ghost} disabled={busy} onClick={onFill} title="Fill the diagram from this document's text"><AiMark className="h-4 w-4" aria-hidden="true" />{busy ? "Reading…" : "Fill with AI"}</button>
      </div>
      <h3 className="pt-1 text-[12px] font-semibold">Layout</h3>
      <div className="grid grid-cols-3 gap-1.5">
        {SMART_LAYOUTS.map((layout) => (
          <button key={layout.id} type="button" title={layout.name} aria-label={`${layout.name} layout`} aria-pressed={layout.id === data.layout} onClick={() => onChange({ ...data, layout: layout.id })} className={cn("flex h-14 items-center justify-center overflow-hidden rounded-md border p-1 [&>svg]:h-full [&>svg]:w-full", layout.id === data.layout ? "border-[#2f5fb8] bg-[#eaf0fb]" : "border-[#e2e5ec] hover:border-[#2f5fb8]")} dangerouslySetInnerHTML={{ __html: smartArtSvg({ ...data, layout: layout.id }) }} />
        ))}
      </div>
    </div>
  );
}
