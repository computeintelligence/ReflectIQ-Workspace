import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Item, Pop, Swatches } from "@/components/slides/studio/ui";
import { cn } from "@/lib/utils";

const button = "flex h-7 w-7 shrink-0 items-center justify-center rounded outline-none hover:bg-[#ececec] focus-visible:ring-2 focus-visible:ring-[#217346] disabled:text-[#c4c4c4]";

// The bar under the grid: sheets on the left, what is selected in the middle,
// zoom on the right.
export default function SheetTabs({ sheets, active, onOpen, run, zoom, status, stats, combine }) {
  const [renaming, setRenaming] = useState(null);
  const [draft, setDraft] = useState("");
  const [dragging, setDragging] = useState(null);
  const [menu, setMenu] = useState(null);
  const strip = useRef(null);
  const rename = (i) => { setRenaming(i); setDraft(sheets[i].name); };
  const finish = () => { if (renaming === null) return; run("renameSheet", { at: renaming, name: draft }); setRenaming(null); };
  const slide = (by) => strip.current?.scrollBy({ left: by * 160, behavior: "smooth" });
  const info = (
    <>
      <span className="min-w-0 flex-1 truncate text-right text-[12px] text-[#444]" data-stats>{stats}</span>
      <span className="shrink-0 text-[12px] text-[#444]" role="status">{status}</span>
      <span className="flex shrink-0 items-center text-[12.5px]">
        <button type="button" aria-label="Zoom out" onClick={() => run("zoom", zoom - 0.1)} className={button}><Minus className="h-3.5 w-3.5" aria-hidden="true" /></button>
        <button type="button" aria-label="Reset zoom" onClick={() => run("zoom", 1)} className="whitespace-nowrap rounded px-1.5 py-1 hover:bg-[#ececec]"><span className="max-sm:hidden">Zoom </span>{Math.round(zoom * 100)}%</button>
        <button type="button" aria-label="Zoom in" onClick={() => run("zoom", zoom + 0.1)} className={button}><Plus className="h-3.5 w-3.5" aria-hidden="true" /></button>
      </span>
    </>
  );
  return (
    <div data-chrome className="shrink-0 border-t border-[#d4d4d4] bg-white text-[13px] text-[#262626]">
      <div className="flex h-[30px] items-stretch gap-2 pr-2">
        <div className="flex shrink-0 items-center pl-0.5">
          <button type="button" aria-label="Earlier sheets" onClick={() => slide(-1)} className={cn(button, "w-5 text-[#8a8a8a]")}><ChevronLeft className="h-4 w-4" aria-hidden="true" /></button>
          <button type="button" aria-label="Later sheets" onClick={() => slide(1)} className={cn(button, "w-5 text-[#8a8a8a]")}><ChevronRight className="h-4 w-4" aria-hidden="true" /></button>
          <button type="button" aria-label="Add a sheet" title="Add a sheet" onClick={() => run("addSheet")} className={cn(button, "ml-2.5 w-6")}><Plus className="h-[17px] w-[17px]" strokeWidth={1.6} aria-hidden="true" /></button>
          <Pop side="top" trigger={<button type="button" aria-label="All sheets" title="All sheets" className={cn(button, "w-6")}><svg width="15" height="13" viewBox="0 0 15 13" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M1 2h13M1 6.500h13M1 11h13" /></svg></button>}>
            {(close) => sheets.map((sheet, i) => <Item key={sheet.id} active={i === active} hint={sheet.hidden ? "hidden" : undefined} onClick={() => { close(); if (sheet.hidden) run("showSheet", i); else onOpen(i); }}>{sheet.name}</Item>)}
          </Pop>
        </div>
        <div ref={strip} role="tablist" aria-label="Sheets" className={cn("flex min-w-0 items-stretch overflow-x-auto no-scrollbar", combine ? "max-w-[60%]" : "flex-1")}>
          {sheets.map((sheet, i) => {
            if (sheet.hidden) return null;
            if (renaming === i) return <input key={sheet.id} autoFocus value={draft} maxLength={31} aria-label="Sheet name" onFocus={(event) => event.target.select()} onChange={(event) => setDraft(event.target.value)} onBlur={finish} onKeyDown={(event) => { if (event.key === "Enter") finish(); if (event.key === "Escape") setRenaming(null); }} className="m-0.5 w-32 border border-[#217346] bg-white px-2 outline-none" />;
            const on = i === active;
            return (
              <div key={sheet.id} className="relative shrink-0" draggable onDragStart={() => setDragging(i)} onDragOver={(event) => { if (dragging !== null) event.preventDefault(); }} onDrop={() => { if (dragging !== null && dragging !== i) run("moveSheet", { at: dragging, to: i }); setDragging(null); }} onDragEnd={() => setDragging(null)} onContextMenu={(event) => { event.preventDefault(); if (!on) onOpen(i); setMenu(i); }}>
                <button type="button" role="tab" aria-selected={on} onMouseDown={(event) => event.preventDefault()} onClick={() => onOpen(i)} onDoubleClick={() => rename(i)} onKeyDown={(event) => { if (event.key === "F2") rename(i); if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) { event.preventDefault(); setMenu(i); } }} className={cn("flex h-full max-w-[180px] items-center border-x border-t-[3px] px-2.5 outline-none focus-visible:bg-[#e6f2ea]", on ? "border-x-[#d4d4d4] border-t-[#217346] bg-[#f1f1f1] font-semibold" : "border-x-transparent border-t-transparent hover:bg-[#f1f1f1]")} style={sheet.tab ? { boxShadow: `inset 0 -3px ${sheet.tab}` } : undefined}><span className="truncate">{sheet.name}</span></button>
                {menu === i && (
                  <DropdownMenu open onOpenChange={(open) => { if (!open) setMenu(null); }}>
                    <DropdownMenuTrigger asChild><span aria-hidden="true" className="absolute left-2 top-0" /></DropdownMenuTrigger>
                    <DropdownMenuContent side="top" align="start" className="max-h-[80vh] w-60 overflow-y-auto bg-white text-[#262626]" onCloseAutoFocus={(event) => event.preventDefault()}>
                      {[["Insert sheet", () => run("addSheet")], ["Delete", () => run("removeSheet", i), sheets.length === 1], ["Rename", () => setTimeout(() => rename(i), 0)], ["Make a copy", () => run("copySheet", i)], ["Move left", () => run("moveSheet", { at: i, to: i - 1 }), i === 0], ["Move right", () => run("moveSheet", { at: i, to: i + 1 }), i === sheets.length - 1], ["Hide", () => run("hideSheet", i)], ["Protect…", () => run("panel", "protectSheet")]].map(([name, does, off]) => <DropdownMenuItem key={name} disabled={off} onSelect={does} className="text-[12.5px]">{name}</DropdownMenuItem>)}
                      <DropdownMenuSeparator />
                      <Swatches value={sheet.tab} none="No tab colour" onPick={(colour) => run("tabColour", { at: i, tab: colour === "none" ? undefined : colour })} />
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            );
          })}
        </div>
        {combine && <div className="flex min-w-0 flex-1 items-center gap-2">{info}</div>}
      </div>
      {!combine && <div className="flex h-7 items-center gap-2 border-t border-[#d4d4d4] px-2">{info}</div>}
    </div>
  );
}
