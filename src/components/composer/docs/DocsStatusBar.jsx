import { Check, Globe, Maximize, Minus, PanelLeft, Plus, SpellCheck } from "lucide-react";
import { cn } from "@/lib/utils";

// The strip along the bottom of the editor: the page and its words on the left,
// the save state in the middle, the language and zoom on the right.
export default function DocsStatusBar({ pages = 1, words = 0, status, zoom = 100, prefs, onCommand }) {
  const saved = status === "saving" ? "Saving…" : status === "error" ? "Couldn't save" : "All changes saved";

  return (
    <div className="flex shrink-0 items-center justify-between gap-3 overflow-hidden whitespace-nowrap border-t border-[#D8D8D8] bg-[#F3F3F3] px-2 py-1 text-[11px] text-[#444]">
      <div className="flex items-center gap-3">
        <span className="tabular-nums">Page 1 of {pages}</span>
        <button
          type="button"
          onClick={() => onCommand("wordcount")}
          className="flex items-center gap-1 rounded-[3px] px-1 py-0.5 transition-colors hover:bg-[#E4E4E4]"
        >
          <span className="flex h-3.5 w-3.5 items-center justify-center rounded-[2px] border border-[#9A9A9A] text-[7px] font-bold leading-none">
            12
          </span>
          <span className="tabular-nums">Word count: {words.toLocaleString("en-US")}</span>
        </button>
      </div>

      <div className={cn("flex items-center gap-1 max-sm:hidden", status === "error" && "text-[#C0504D]")}>
        {status === "saving" ? null : <Check className="h-3 w-3" aria-hidden="true" />}
        <span>{saved}</span>
      </div>

      <div className="flex items-center gap-2">
        <button type="button" className="hidden md:flex items-center gap-1 rounded-[3px] px-1 py-0.5 transition-colors hover:bg-[#E4E4E4]">
          English - United States
        </button>
        <Globe className="hidden h-3.5 md:block w-3.5 text-[#6B6B6B]" aria-hidden="true" />
        <span className="hidden h-5 w-5 items-center justify-center rounded-[2px] border border-[#C9C9C9] bg-white sm:flex">
          <SpellCheck className="h-3 w-3 text-[#3572B0]" aria-hidden="true" />
        </span>
        <button
          type="button"
          onClick={() => onCommand("prefs", { pageView: prefs.pageView === "pages" ? "pageless" : "pages" })}
          aria-label="Switch page view"
          title="Switch page view"
          className="flex h-5 w-5 items-center justify-center rounded-[3px] text-[#404040] transition-colors hover:bg-[#E4E4E4]"
        >
          {prefs.pageView === "pages" ? <PanelLeft className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => onCommand("zoom", Math.max(50, zoom - 10))}
          aria-label="Zoom out"
          className="flex h-5 w-5 items-center justify-center rounded-[3px] text-[#404040] transition-colors hover:bg-[#E4E4E4]"
        >
          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <span className="min-w-[36px] text-center tabular-nums">{zoom}%</span>
        <button
          type="button"
          onClick={() => onCommand("zoom", Math.min(200, zoom + 10))}
          aria-label="Zoom in"
          className="flex h-5 w-5 items-center justify-center rounded-[3px] text-[#404040] transition-colors hover:bg-[#E4E4E4]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
