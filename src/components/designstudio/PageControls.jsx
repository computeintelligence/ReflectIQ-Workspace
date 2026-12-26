import { ChevronLeft, ChevronRight, Copy, Plus, Trash2 } from "lucide-react";
import { IconButton } from "@/components/designstudio/ui";
import { activePage, pageCount } from "@/lib/studio/project";

// Page controls that sit beside the canvas buttons: step between pages, add one
// right after the open page, duplicate or delete it.
export default function PageControls({ project, onGo, onAdd, onDuplicate, onDelete }) {
  const total = pageCount(project);
  const current = activePage(project);
  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5">
      <span className="mx-0.5 h-5 w-px bg-[#e8e8eb]" />
      <IconButton label="Previous page" onClick={() => onGo(current - 1)} disabled={current === 0} className="h-9 w-9">
        <ChevronLeft className="h-4 w-4" />
      </IconButton>
      <span className="min-w-[52px] text-center text-[12px] font-medium tabular-nums text-[#141418]" aria-label="Current page">
        Page {current + 1}/{total}
      </span>
      <IconButton label="Next page" onClick={() => onGo(current + 1)} disabled={current >= total - 1} className="h-9 w-9">
        <ChevronRight className="h-4 w-4" />
      </IconButton>
      <button
        type="button"
        onClick={onAdd}
        className="flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e8e8eb] bg-white px-3 text-[12px] font-semibold text-[#141418] hover:bg-[#f3f3f5]"
      >
        <Plus className="h-4 w-4" /> Add page
      </button>
      <IconButton label="Duplicate page" onClick={onDuplicate} className="h-9 w-9">
        <Copy className="h-4 w-4" />
      </IconButton>
      <IconButton label="Delete page" onClick={onDelete} disabled={total < 2} className="h-9 w-9">
        <Trash2 className="h-4 w-4" />
      </IconButton>
    </div>
  );
}
