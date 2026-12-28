import { Link } from "@tanstack/react-router";
import { ArrowLeft, Clapperboard, PanelsTopLeft, SlidersHorizontal } from "lucide-react";
import AiMark from "@/components/reflectiq/AiMark";
import { cn } from "@/lib/utils";

const ITEM = "flex w-16 flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-medium transition-colors";

// The studio's own bar on a phone: back to the studio, the tools, the design
// panel, the timeline when the design has video, and the assistant. The panels
// open above it, one at a time, instead of the desktop's side columns.
export default function MobileBar({ open, onOpen, onAi, video = false }) {
  const items = [
    { id: "tools", label: "Tools", icon: PanelsTopLeft },
    { id: "inspector", label: "Design", icon: SlidersHorizontal },
    ...(video ? [{ id: "timeline", label: "Timeline", icon: Clapperboard }] : []),
  ];

  return (
    <nav
      aria-label="Design studio bar"
      className="fixed inset-x-0 bottom-0 z-40 flex items-stretch justify-around gap-1 border-t border-[#e8e8eb] bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] pt-1.5 backdrop-blur md:hidden"
    >
      <Link to="/design" aria-label="Back to the studio" className={cn(ITEM, "text-[#6f6f78] hover:bg-[#f6f6f8]")}>
        <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
        Studio
      </Link>

      {items.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => onOpen(id)}
          aria-pressed={open === id}
          className={cn(ITEM, open === id ? "bg-[#f1f1f3] text-[#141418]" : "text-[#6f6f78] hover:bg-[#f6f6f8]")}
        >
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
          {label}
        </button>
      ))}

      <button
        type="button"
        onClick={onAi}
        aria-label="Ask ReflectIQ"
        aria-pressed={open === "inspector"}
        className={cn(ITEM, open === "inspector" ? "text-[#141418]" : "text-[#6f6f78] hover:bg-[#f6f6f8]")}
      >
        <AiMark className="h-[18px] w-[18px]" />
        ReflectIQ
      </button>
    </nav>
  );
}
