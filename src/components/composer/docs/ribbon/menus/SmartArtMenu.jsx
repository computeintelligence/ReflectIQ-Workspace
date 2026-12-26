import { useState } from "react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { SMART_GROUPS, SMART_LAYOUTS, newSmartArt, smartArtSvg } from "@/lib/smart-art";
import { cn } from "@/lib/utils";

const TILES = SMART_LAYOUTS.map((layout) => ({ ...layout, svg: smartArtSvg(newSmartArt(layout.id)) }));

// Insert › SmartArt: every tile is the diagram it puts on the page.
export default function SmartArtMenu({ onPick }) {
  const [group, setGroup] = useState("All");

  return (
    <div className="w-[min(560px,94vw)]">
      <div className="flex gap-1 overflow-x-auto border-b border-[#E4E4E4] p-1.5 no-scrollbar" role="group" aria-label="SmartArt type">
        {["All", ...SMART_GROUPS].map((name) => (
          <button key={name} type="button" aria-pressed={group === name} onClick={() => setGroup(name)} className={cn("h-7 shrink-0 rounded-md px-2.5 text-[12px]", group === name ? "bg-[#EAF0FB] font-semibold text-[#264E9B]" : "hover:bg-[#F1F3F7]")}>{name}</button>
        ))}
      </div>
      <div className="grid max-h-[min(380px,60vh)] grid-cols-2 gap-1.5 overflow-y-auto p-2 sm:grid-cols-4">
        {TILES.filter((tile) => group === "All" || tile.group === group).map((tile) => (
          <DropdownMenuItem key={tile.id} onSelect={() => onPick(tile.id)} className="flex cursor-pointer flex-col items-center gap-1 rounded-md border border-[#E4E7EE] p-1.5 focus:border-[#2F5FB8] focus:bg-[#EAF0FB]">
            <span aria-hidden="true" className="pointer-events-none flex h-[64px] w-full items-center justify-center overflow-hidden rounded bg-white [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: tile.svg }} />
            <span className="text-center text-[11px] leading-tight">{tile.name}</span>
          </DropdownMenuItem>
        ))}
      </div>
      <p className="border-t border-[#E4E4E4] px-3 py-2 text-[11px] text-[#6B6B6B]">Select two or more lines of text first to turn them into the diagram.</p>
    </div>
  );
}
