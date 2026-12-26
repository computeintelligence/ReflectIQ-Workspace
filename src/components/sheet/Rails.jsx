import { Filter, Image as ImageIcon, Info, Megaphone, MessageCircleMore, MessageSquareText, Pilcrow, Search, Shapes, SpellCheck2 } from "lucide-react";
import { Sym } from "./ribbon/art";
import { cn } from "@/lib/utils";

const Rail = ({ side, items, panel, onPanel }) => (
  <nav data-chrome aria-label={`${side} panel`} className="flex w-[22px] shrink-0 flex-col items-center gap-[7px] bg-[#f1f1f1] py-2 text-[#262626] max-md:hidden lg:w-[34px] lg:gap-2">
    {items.map(({ id, label, icon: Icon, art, off, badge }) => (
      <button key={id} type="button" aria-label={label} title={label} disabled={off} aria-pressed={panel === id} onMouseDown={(event) => event.preventDefault()} onClick={() => onPanel(panel === id ? null : id)} className={cn("relative flex h-[19px] w-[20px] items-center justify-center rounded-[3px] outline-none hover:bg-[#dcdcdc] focus-visible:ring-2 focus-visible:ring-[#217346] disabled:pointer-events-none disabled:text-[#a8a8a8] lg:h-[26px] lg:w-[26px]", panel === id && "bg-[#cfcfcf]")}>
        {art || <Icon className="h-[14px] w-[14px] lg:h-[17px] lg:w-[17px]" strokeWidth={1.5} aria-hidden="true" />}
        {badge > 0 && <b className="absolute -right-0.5 -top-1 min-w-[13px] rounded-full bg-[#d92d20] px-[3px] text-center text-[9px] leading-[13px] text-white">{badge}</b>}
      </button>
    ))}
  </nav>
);

export const LeftRail = ({ panel, onPanel, unread, comments, issues }) => <Rail side="Left" panel={panel} onPanel={onPanel} items={[{ id: "find", label: "Search", icon: Search }, { id: "comments", label: "Comments", icon: MessageSquareText, badge: comments }, { id: "chat", label: "Chat", icon: MessageCircleMore, badge: unread }, { id: "spelling", label: "Spelling and grammar", icon: SpellCheck2, badge: issues }, { id: "keys", label: "Help and shortcuts", icon: Megaphone }, { id: "about", label: "About this file", icon: Info }]} />;

export function RightRail({ panel, onPanel, object }) {
  const kind = object?.kind;
  return <Rail side="Right" panel={panel === "object" ? `object:${kind === "image" ? "image" : kind === "slicer" ? "slicer" : "shape"}` : panel} onPanel={(id) => onPanel(id?.startsWith("object:") ? "object" : id)} items={[{ id: "cell", label: "Cell settings", art: <Sym id="normal" size={17} /> }, { id: "object:shape", label: "Shape settings", icon: Shapes, off: !kind || ["image", "slicer"].includes(kind) }, { id: "object:image", label: "Image settings", icon: ImageIcon, off: kind !== "image" }, { id: "paragraph", label: "Paragraph settings", icon: Pilcrow }, { id: "object:text", label: "Text art settings", art: <span className="border-b border-current text-[13px] leading-[14px]">A</span>, off: kind !== "shape" }, { id: "object:slicer", label: "Slicer settings", icon: Filter, off: kind !== "slicer" }]} />;
}
