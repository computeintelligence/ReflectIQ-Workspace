import { useMemo } from "react";
import { FilterX } from "lucide-react";
import { filterValues } from "@/lib/sheet/data";
import { cn } from "@/lib/utils";

// Buttons for one column of a filtered table: press the values to keep.
export default function Slicer({ item, sheet, calc, index, run, zoom }) {
  const { col, title } = item.data;
  const filter = sheet.filter;
  const live = filter && col >= filter.area.c1 && col <= filter.area.c2;
  const values = useMemo(() => (live ? filterValues(calc, index, filter.area, col) : []), [live, calc, index, filter?.area, col]); // eslint-disable-line react-hooks/exhaustive-deps
  const now = live ? filter.cols?.[col] || {} : {};
  const hide = new Set(now.hide || []);
  const set = (next) => run("filterColumn", { c: col, test: next.size ? { ...now, hide: [...next] } : null });
  // The first press keeps only that value; more presses add to it or take away.
  const press = (text, many) => {
    if (many || hide.size) {
      const next = new Set(hide);
      if (next.has(text)) next.delete(text); else next.add(text);
      if (next.size >= values.length) next.clear();
      set(many || hide.has(text) || values.length - hide.size > 1 ? next : new Set());
      return;
    }
    set(new Set(values.map((value) => value.text).filter((value) => value !== text)));
  };
  return (
    <div className="flex h-full w-full origin-top-left flex-col overflow-hidden rounded border border-[#bdbdbd] bg-white text-[12px] text-[#262626]" style={{ fontSize: 12 * zoom }}>
      <div className="flex shrink-0 items-center justify-between border-b border-[#d9d9d9] px-2 py-1 font-semibold"><span className="truncate">{title}</span><button type="button" aria-label={`Clear the ${title} filter`} title="Clear" disabled={!hide.size} onPointerDown={(event) => event.stopPropagation()} onClick={() => set(new Set())} className="flex h-6 w-6 items-center justify-center rounded hover:bg-[#f1f1f1] disabled:opacity-30"><FilterX className="h-3.5 w-3.5" aria-hidden="true" /></button></div>
      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-1.5">
        {!live && <p className="text-[#666]">Turn the filter back on to use this.</p>}
        {values.slice(0, 300).map(({ text }) => <button key={text} type="button" aria-pressed={!hide.has(text)} onPointerDown={(event) => event.stopPropagation()} onClick={(event) => press(text, event.ctrlKey || event.metaKey)} className={cn("block w-full truncate rounded border px-2 py-1 text-left", hide.has(text) ? "border-[#e0e0e0] text-[#8a8a8a]" : "border-[#a9d0b8] bg-[#d9ecdf]")}>{text || "(empty)"}</button>)}
      </div>
    </div>
  );
}
