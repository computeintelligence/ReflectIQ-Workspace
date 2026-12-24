import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { SMARTART_GROUPS, diagramSvg } from "../ribbon-art";

const TILES = Array.from({ length: 48 }, (_, index) => index);

// Insert › SmartArt: the category rail on the left, the diagram gallery on the
// right, exactly the two-pane shape the reference uses.
export default function SmartArtMenu({ onPick }) {
  const [group, setGroup] = useState("Process");
  const layout = group.toLowerCase();

  return (
    <div className="flex w-[568px]">
      <ul className="w-[132px] shrink-0 border-r border-[#E4E4E4] py-1">
        {SMARTART_GROUPS.map((item) => (
          <li key={item}>
            <button
              type="button"
              onClick={() => setGroup(item)}
              className={`flex w-full items-center gap-1.5 px-2.5 py-[5px] text-left text-[12px] ${
                item === group ? "bg-[#E4E4E4] text-[#1F1F1F]" : "text-[#333] hover:bg-[#F0F0F0]"
              }`}
            >
              <span className="min-w-0 flex-1 truncate">{item}</span>
              <ChevronRight className="h-3 w-3 shrink-0 text-[#8A8A8A]" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>

      <div className="grid max-h-[268px] flex-1 grid-cols-8 gap-1 overflow-y-auto p-1.5">
        {TILES.map((index) => (
          <DropdownMenuItem
            key={index}
            onSelect={() => onPick(layout)}
            className="flex h-[40px] w-[44px] items-center justify-center rounded-[2px] border border-[#E4E4E4] bg-white p-0 focus:border-[#3572B0] focus:bg-[#EAF2FA]"
            title={`${group} diagram`}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none block h-[32px] w-[40px] overflow-hidden"
              dangerouslySetInnerHTML={{ __html: diagramSvg(layout, index) }}
            />
          </DropdownMenuItem>
        ))}
      </div>
    </div>
  );
}
