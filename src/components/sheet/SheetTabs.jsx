import { useState } from "react";
import { ChevronUp, Eye, Plus } from "lucide-react";
import { Item, Pop, Swatches, Caption } from "@/components/slides/studio/ui";
import { cn } from "@/lib/utils";

// The sheet strip under the grid: switch, add, rename, reorder, copy, colour,
// hide and delete.
export default function SheetTabs({ sheets, active, onOpen, run }) {
  const [renaming, setRenaming] = useState(null);
  const [draft, setDraft] = useState("");
  const [dragging, setDragging] = useState(null);
  const hidden = sheets.map((sheet, i) => ({ sheet, i })).filter(({ sheet }) => sheet.hidden);

  const rename = (i) => { setRenaming(i); setDraft(sheets[i].name); };
  const finish = () => { if (renaming === null) return; run("renameSheet", { at: renaming, name: draft }); setRenaming(null); };

  return (
    <div className="flex h-9 shrink-0 items-center gap-0.5 overflow-x-auto border-t border-[#d5dae3] bg-[#f4f5f8] px-1.5 text-[12.5px] text-[#262626] no-scrollbar">
      <button type="button" onClick={() => run("addSheet")} aria-label="Add a sheet" title="Add a sheet" className="flex h-7 w-7 shrink-0 items-center justify-center rounded hover:bg-[#e3e7ef]"><Plus className="h-4 w-4" aria-hidden="true" /></button>
      {hidden.length > 0 && (
        <Pop side="top" trigger={<button type="button" aria-label="Hidden sheets" title="Hidden sheets" className="flex h-7 shrink-0 items-center gap-1 rounded px-1.5 text-[#4b5262] hover:bg-[#e3e7ef]"><Eye className="h-4 w-4" aria-hidden="true" />{hidden.length}</button>}>
          {(close) => <><Caption>Show a hidden sheet</Caption>{hidden.map(({ sheet, i }) => <Item key={sheet.id} onClick={() => { run("showSheet", i); close(); }}>{sheet.name}</Item>)}</>}
        </Pop>
      )}
      <div role="tablist" aria-label="Sheets" className="flex items-stretch gap-0.5">
        {sheets.map((sheet, i) => {
          if (sheet.hidden) return null;
          if (renaming === i) return <input key={sheet.id} autoFocus value={draft} maxLength={31} aria-label="Sheet name" onFocus={(event) => event.target.select()} onChange={(event) => setDraft(event.target.value)} onBlur={finish} onKeyDown={(event) => { if (event.key === "Enter") finish(); if (event.key === "Escape") setRenaming(null); }} className="h-7 w-32 rounded border border-[#2f5fb8] bg-white px-2 outline-none" />;
          const on = i === active;
          return (
            <div key={sheet.id} draggable onDragStart={() => setDragging(i)} onDragOver={(event) => { if (dragging !== null) event.preventDefault(); }} onDrop={() => { if (dragging !== null && dragging !== i) run("moveSheet", { at: dragging, to: i }); setDragging(null); }} onDragEnd={() => setDragging(null)} className={cn("flex h-7 shrink-0 items-center rounded border-b-[3px]", on ? "bg-white font-semibold shadow-sm" : "text-[#4b5262] hover:bg-[#e3e7ef]")} style={{ borderBottomColor: sheet.tab || (on ? "#2f5fb8" : "transparent") }}>
              <button type="button" role="tab" aria-selected={on} onMouseDown={(event) => event.preventDefault()} onClick={() => onOpen(i)} onDoubleClick={() => rename(i)} className="h-full max-w-[180px] truncate whitespace-nowrap pl-2.5 pr-1.5">{sheet.name}</button>
              {on && (
                <Pop side="top" trigger={<button type="button" aria-label={`Options for ${sheet.name}`} className="flex h-full w-5 items-center justify-center rounded hover:bg-[#e9ecf2]"><ChevronUp className="h-3 w-3" aria-hidden="true" /></button>}>
                  {(close) => {
                    const go = (name, arg) => () => { close(); run(name, arg); };
                    return (
                      <>
                        <Item onClick={() => { close(); setTimeout(() => rename(i), 0); }}>Rename</Item>
                        <Item onClick={go("copySheet", i)}>Make a copy</Item>
                        <Item disabled={i === 0} onClick={go("moveSheet", { at: i, to: i - 1 })}>Move left</Item>
                        <Item disabled={i === sheets.length - 1} onClick={go("moveSheet", { at: i, to: i + 1 })}>Move right</Item>
                        <Item onClick={go("hideSheet", i)}>Hide</Item>
                        <Item disabled={sheets.length === 1} onClick={go("removeSheet", i)}>Delete</Item>
                        <Swatches value={sheet.tab} none="No tab colour" onPick={(colour) => run("tabColour", { at: i, tab: colour === "none" ? undefined : colour })} />
                      </>
                    );
                  }}
                </Pop>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
