import { Copy, Redo2, Trash2, Undo2 } from "lucide-react";
import { IconButton } from "@/components/designstudio/ui";

// The strip above a still design: undo, redo and quick actions on the selection.
export default function StillBar({ canUndo, canRedo, onUndo, onRedo, selected, onDuplicate, onDelete, size }) {
  return (
    <div className="mb-3 flex shrink-0 items-center gap-1.5">
      <IconButton label="Undo" onClick={onUndo} disabled={!canUndo}>
        <Undo2 className="h-4 w-4" />
      </IconButton>
      <IconButton label="Redo" onClick={onRedo} disabled={!canRedo}>
        <Redo2 className="h-4 w-4" />
      </IconButton>
      <span className="mx-1 h-5 w-px bg-[#e8e8eb]" />
      <IconButton label="Duplicate selected layer" onClick={onDuplicate} disabled={!selected}>
        <Copy className="h-4 w-4" />
      </IconButton>
      <IconButton label="Delete selected layer" onClick={onDelete} disabled={!selected}>
        <Trash2 className="h-4 w-4" />
      </IconButton>
      <span className="ml-auto rounded-lg bg-[#f3f3f5] px-2.5 py-1 text-[11.5px] font-medium tabular-nums text-[#4a4a52]">{size}</span>
    </div>
  );
}
