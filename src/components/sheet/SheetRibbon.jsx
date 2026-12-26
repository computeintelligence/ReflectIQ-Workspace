import { useEffect, useRef, useState } from "react";
import { Redo2, Search, Star, Undo2, UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sym } from "./ribbon/art";
import DrawTab from "./ribbon/DrawTab";
import FormulaTab from "./ribbon/FormulaTab";
import HomeTab from "./ribbon/HomeTab";
import InsertTab from "./ribbon/InsertTab";
import LayoutTab from "./ribbon/LayoutTab";
import { AiTab, CollaborationTab, DataTab, PluginsTab, ProtectionTab, ViewTab } from "./ribbon/MoreTabs";
import { ClipGroup } from "./ribbon/shared";

const BODIES = { Home: HomeTab, Insert: InsertTab, Draw: DrawTab, Layout: LayoutTab, Formula: FormulaTab, Data: DataTab, Collaboration: CollaborationTab, Protection: ProtectionTab, View: ViewTab, Plugins: PluginsTab, "AI Tools": AiTab };
// The width the template was drawn at. Between a tablet and this, the whole
// ribbon is drawn smaller so every group stays in reach, as in the template.
const FULL = 1400;
const LEAST = 0.74;

export default function SheetRibbon({ x, tab, onTab, onFile, people }) {
  const [zoom, setZoom] = useState(1);
  const [peek, setPeek] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    const read = () => { const width = box.current?.clientWidth || FULL; setZoom(width < 768 ? 1 : Math.max(LEAST, Math.min(1, width / FULL))); };
    read();
    const watch = new ResizeObserver(read);
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  const Body = BODIES[tab];
  const fixed = x.view.toolbar !== false;
  const shown = fixed || peek;
  const icon = "flex h-8 w-9 shrink-0 items-center justify-center rounded-md hover:bg-[#e4e4e4] outline-none focus-visible:ring-2 focus-visible:ring-[#217346]";
  return (
    <div ref={box} data-chrome className="shrink-0 select-none bg-[#f1f1f1] text-[#262626]">
      <div style={{ zoom }}>
        <div className="flex h-[30px] items-stretch pl-3 pr-2 max-md:h-11 max-md:pl-1">
          <div role="tablist" aria-label="Tools" className="flex min-w-0 flex-1 items-stretch overflow-x-auto no-scrollbar">
            {["File", ...Object.keys(BODIES)].map((name) => {
              const on = tab === name;
              return (
                <button key={name} type="button" role="tab" aria-selected={on} onMouseDown={(event) => event.preventDefault()} onClick={() => { if (name === "File") { onFile(); return; } onTab(name); setPeek(fixed ? false : !(peek && on)); }} className="group relative flex shrink-0 items-center whitespace-nowrap px-[13px] text-[13.5px] outline-none hover:bg-[#e4e4e4] focus-visible:bg-[#e4e4e4]">
                  {name}
                  {on && <i className="absolute inset-x-[7px] bottom-0 h-[3px] bg-[#217346]" />}
                </button>
              );
            })}
          </div>
          <div className="flex shrink-0 items-center gap-1 pl-2">
            {people.length > 1 && <span className="flex -space-x-1.5 pr-1" title={people.map((person) => person.name).join(", ")}>{people.slice(0, 4).map((person) => <b key={person.id} className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#f1f1f1] text-[10px] text-white" style={{ background: person.color }}>{person.name[0]?.toUpperCase()}</b>)}</span>}
            {[["undo", "Undo (Ctrl+Z)", Undo2, x.canUndo], ["redo", "Redo (Ctrl+Y)", Redo2, x.canRedo]].map(([name, label, Icon, on]) => <button key={name} type="button" className={cn(icon, "w-8 disabled:text-[#b0b0b0]")} aria-label={label} title={label} disabled={!on} onMouseDown={(event) => event.preventDefault()} onClick={() => x.run(name)}><Icon className="h-[17px] w-[17px]" strokeWidth={1.4} aria-hidden="true" /></button>)}
            <button type="button" onClick={() => x.run("panel", "share")} className="flex h-8 items-center gap-2 rounded-md px-2 text-[13px] hover:bg-[#e4e4e4]"><UsersRound className="h-[17px] w-[17px]" strokeWidth={1.4} aria-hidden="true" /><span className="max-md:sr-only">Share</span></button>
            <button type="button" className={cn(icon, "max-md:hidden")} aria-label="Open file location" title="Open file location" onClick={x.leave}><Sym id="folderGo" size={19} /></button>
            <button type="button" className={cn(icon, "max-md:hidden")} aria-label={x.starred ? "Remove from favourites" : "Add to favourites"} title={x.starred ? "Remove from favourites" : "Add to favourites"} aria-pressed={x.starred} onClick={x.star}><Star className={cn("h-[18px] w-[18px]", x.starred && "fill-[#f5b301] text-[#f5b301]")} strokeWidth={1.4} aria-hidden="true" /></button>
            <button type="button" className={icon} aria-label="Search commands" title="Search commands (Ctrl+K)" onClick={x.search}><Search className="h-[18px] w-[18px]" strokeWidth={1.4} aria-hidden="true" /></button>
          </div>
        </div>
        {shown && (
          <div className="px-2.5 max-md:px-0">
            <div role="tabpanel" aria-label={tab} style={tab === "View" ? { zoom: 0.95, height: 88 } : undefined} className="flex h-[84px] items-stretch gap-0.5 overflow-x-auto overflow-y-hidden rounded-b-[10px] rounded-t-[4px] bg-white px-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.22)] no-scrollbar max-md:rounded-none">
              <ClipGroup x={x} />
              <Body x={x} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
