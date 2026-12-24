import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

// The sheet strip at the bottom of the grid: switch, add, rename and remove.
export default function SheetTabs({ sheets, active, onSelect, onAdd, onRename, onDelete }) {
  const [renaming, setRenaming] = useState(null);
  const [draft, setDraft] = useState("");

  const startRename = (index) => {
    setRenaming(index);
    setDraft(sheets[index]?.name || "");
  };

  const finishRename = () => {
    if (renaming !== null && draft.trim()) onRename(renaming, draft.trim());
    setRenaming(null);
  };

  return (
    <div className="flex items-center gap-1 border-t border-line bg-surface px-2 py-1.5">
      <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
        {sheets.map((sheet, index) => (
          <div key={sheet.id} className="flex shrink-0 items-center">
            {renaming === index ? (
              <input
                autoFocus
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onBlur={finishRename}
                onKeyDown={(event) => {
                  if (event.key === "Enter") finishRename();
                  if (event.key === "Escape") setRenaming(null);
                }}
                aria-label="Sheet name"
                className="h-7 w-28 rounded-md border border-brand-violet px-2 text-xs outline-none"
              />
            ) : (
              <button
                type="button"
                onClick={() => onSelect(index)}
                onDoubleClick={() => startRename(index)}
                className={cn(
                  "h-7 rounded-md px-3 text-xs font-semibold transition-colors",
                  index === active
                    ? "bg-brand-violet/10 text-brand-violet"
                    : "text-ink-muted hover:bg-muted hover:text-ink"
                )}
              >
                {sheet.name}
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={onAdd}
          aria-label="Add a sheet"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-muted hover:text-ink"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {sheets.length > 1 && (
        <button
          type="button"
          onClick={() => onDelete(active)}
          aria-label="Delete this sheet"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}