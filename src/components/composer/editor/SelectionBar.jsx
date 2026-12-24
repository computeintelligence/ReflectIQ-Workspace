import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

function Action({ label, onClick, danger, children }) {
  return (
    <button
      type="button"
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      title={label}
      className={cn(
        "inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-2 text-[11px] font-semibold text-ink-muted transition-colors hover:bg-muted hover:text-ink",
        danger && "text-destructive hover:bg-destructive/10 hover:text-destructive"
      )}
    >
      {children}
      <span>{label}</span>
    </button>
  );
}

// The bar for the picture or table the caret is on: move it, reshape it, remove
// it. It sits under the formatting bar so it stays reachable while the page
// scrolls.
export default function SelectionBar({ media, onCommand }) {
  const image = media.kind === "image";

  return (
    <div className="flex items-center gap-0.5 overflow-x-auto border-b border-line bg-brand-violet/[0.07] px-2 py-1 no-scrollbar">
      <span className="mr-1 shrink-0 rounded bg-brand-violet/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-violet">
        {image ? "Picture" : "Table"}
      </span>

      <Action label="Move up" onClick={() => onCommand("mediaMove", -1)}>
        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
      </Action>
      <Action label="Move down" onClick={() => onCommand("mediaMove", 1)}>
        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
      </Action>

      <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden="true" />

      {image ? (
        <>
          <Action label="Smaller" onClick={() => onCommand("mediaWidth", -60)} />
          <Action label="Larger" onClick={() => onCommand("mediaWidth", 60)} />
          <Action label="Full width" onClick={() => onCommand("mediaWidth", "full")} />
        </>
      ) : (
        <>
          <Action label="Row below" onClick={() => onCommand("mediaTable", "rowAfter")} />
          <Action label="Column right" onClick={() => onCommand("mediaTable", "colAfter")} />
          <Action label="Header row" onClick={() => onCommand("mediaTable", "header")} />
          <Action label="Delete row" onClick={() => onCommand("mediaTable", "deleteRow")} />
          <Action label="Delete column" onClick={() => onCommand("mediaTable", "deleteColumn")} />
        </>
      )}

      <Action label={image ? "Delete" : "Delete table"} danger onClick={() => onCommand("mediaDelete")}>
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
      </Action>
    </div>
  );
}