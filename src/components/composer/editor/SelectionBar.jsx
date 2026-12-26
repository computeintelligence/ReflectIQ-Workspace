import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

function Action({ label, onClick, danger, active, children }) {
  return (
    <button
      type="button"
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      title={label}
      aria-pressed={active}
      className={cn(
        "inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-2 text-[11px] font-semibold text-ink-muted transition-colors hover:bg-muted hover:text-ink",
        active && "bg-brand-violet/15 text-brand-violet",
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
          <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden="true" />
          {[[null, "On its own line"], ["left", "Text on the right"], ["right", "Text on the left"]].map(([wrap, label]) => (
            <Action key={label} label={label} active={(media.wrap || null) === wrap} onClick={() => onCommand("imageUpdate", { wrap })} />
          ))}
          <Action label="Crop and adjust" onClick={() => onCommand("panel", "photo")} />
          <input
            aria-label="Picture description"
            placeholder="Description"
            value={media.alt}
            onChange={(event) => onCommand("imageUpdate", { alt: event.target.value })}
            className="h-7 w-36 shrink-0 rounded-md border border-line bg-surface px-2 text-[11px] text-ink outline-none focus:border-brand-violet"
          />
        </>
      ) : (
        <>
          <Action label="Row above" onClick={() => onCommand("tableTool", { action: "rowBefore" })} />
          <Action label="Row below" onClick={() => onCommand("mediaTable", "rowAfter")} />
          <Action label="Column left" onClick={() => onCommand("tableTool", { action: "colBefore" })} />
          <Action label="Column right" onClick={() => onCommand("mediaTable", "colAfter")} />
          <Action label="Merge or split cells" onClick={() => onCommand("tableTool", { action: "merge" })} />
          <Action label="Header row" onClick={() => onCommand("mediaTable", "header")} />
          <Action label="Delete row" onClick={() => onCommand("mediaTable", "deleteRow")} />
          <Action label="Delete column" onClick={() => onCommand("mediaTable", "deleteColumn")} />
          <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden="true" />
          {["grid", "header", "striped", "minimal"].map((style) => (
            <Action key={style} label={style[0].toUpperCase() + style.slice(1)} active={media.style === style} onClick={() => onCommand("tableTool", { action: "style", value: style })} />
          ))}
          <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden="true" />
          {[null, "#EAF0FB", "#FEF9C3", "#DCFCE7", "#FEE2E2", "#F1E8FF", "#E5E7EB"].map((fill) => (
            <button
              key={fill || "none"}
              type="button"
              aria-label={fill ? `Cell colour ${fill}` : "No cell colour"}
              title={fill ? "Cell colour" : "No cell colour"}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onCommand("tableTool", { action: "fill", value: fill })}
              className="h-5 w-5 shrink-0 rounded border border-black/15 text-[10px] leading-none text-ink-muted"
              style={{ background: fill || "#fff" }}
            >
              {fill ? "" : "×"}
            </button>
          ))}
        </>
      )}

      <Action label={image ? "Delete" : "Delete table"} danger onClick={() => onCommand("mediaDelete")}>
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
      </Action>
    </div>
  );
}