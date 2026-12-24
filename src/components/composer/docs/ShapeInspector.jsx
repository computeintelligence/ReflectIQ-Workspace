import { AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowUp, Copy, Trash2 } from "lucide-react";
import { SHAPE_FILLS, SHAPE_STROKES, isLineShape } from "@/lib/shapes";
import { cn } from "@/lib/utils";

function Btn({ label, active, danger, onClick, children }) {
  return (
    <button
      type="button"
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      aria-pressed={active || undefined}
      title={label}
      className={cn(
        "inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-md px-1.5 text-[11px] font-semibold transition-colors",
        active ? "bg-brand-violet/15 text-brand-violet" : "text-ink-muted hover:bg-muted hover:text-ink",
        danger && "text-destructive hover:bg-destructive/10 hover:text-destructive"
      )}
    >
      {children || label}
    </button>
  );
}

const Divider = () => <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden="true" />;
const Caption = ({ children }) => (
  <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-ink-muted">{children}</span>
);

// The bar for the shape the caret is on: its fill, its stroke, its width, its
// corner, how its label sits, and the block actions around it.
export default function ShapeInspector({ shape, onCommand }) {
  const line = isLineShape(shape.kind);
  const set = (patch) => onCommand("shapeUpdate", patch);
  const width = Number(shape.strokeWidth) || 1;

  return (
    <div className="flex items-center gap-1 overflow-x-auto border-b border-line bg-brand-violet/[0.07] px-2 py-1 no-scrollbar">
      <span className="mr-1 shrink-0 rounded bg-brand-violet/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-violet">
        {line ? "Line" : "Shape"}
      </span>

      {!line && (
        <>
          <input
            value={shape.label || ""}
            onChange={(event) => set({ label: event.target.value })}
            placeholder="Label"
            aria-label="Shape label"
            className="h-7 w-28 shrink-0 rounded-md border border-line bg-surface px-2 text-[11px] text-ink outline-none focus:border-brand-violet"
          />
          <Divider />
          <Caption>Fill</Caption>
          {SHAPE_FILLS.map((color) => (
            <button
              key={color}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => set({ fill: color })}
              aria-label={color === "transparent" ? "No fill" : `Fill ${color}`}
              title={color === "transparent" ? "No fill" : color}
              style={color === "transparent" ? undefined : { background: color }}
              className={cn(
                "h-5 w-5 shrink-0 rounded-full border",
                shape.fill === color ? "border-brand-violet ring-2 ring-brand-violet/30" : "border-line",
                color === "transparent" && "border-dashed bg-surface"
              )}
            />
          ))}
          <Divider />
        </>
      )}

      <Caption>Stroke</Caption>
      {SHAPE_STROKES.map((color) => (
        <button
          key={color}
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => set({ stroke: color })}
          aria-label={`Stroke ${color}`}
          title={color}
          style={{ background: color }}
          className={cn(
            "h-5 w-5 shrink-0 rounded-full border",
            shape.stroke === color ? "border-brand-violet ring-2 ring-brand-violet/30" : "border-line"
          )}
        />
      ))}

      <Divider />
      <Caption>Width</Caption>
      {[1, 2, 3, 4, 6].map((value) => (
        <Btn key={value} label={`${value}px`} active={width === value} onClick={() => set({ strokeWidth: value })}>
          {value}
        </Btn>
      ))}

      <Divider />
      <Caption>Dash</Caption>
      {["solid", "dashed", "dotted"].map((value) => (
        <Btn key={value} label={value} active={shape.dash === value} onClick={() => set({ dash: value })}>
          {value === "solid" ? "──" : value === "dashed" ? "╌╌" : "┈┈"}
        </Btn>
      ))}

      {!line && (
        <>
          <Divider />
          <Caption>Corner</Caption>
          {[0, 8, 16, 999].map((value) => (
            <Btn
              key={value}
              label={value === 999 ? "Pill" : `Radius ${value}`}
              active={Number(shape.radius) === value}
              onClick={() => set({ radius: value })}
            >
              {value === 999 ? "pill" : value}
            </Btn>
          ))}

          <Divider />
          <Caption>Align</Caption>
          <Btn label="Left" active={shape.align === "left"} onClick={() => set({ align: "left" })}>
            <AlignLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </Btn>
          <Btn label="Centre" active={shape.align === "center"} onClick={() => set({ align: "center" })}>
            <AlignCenter className="h-3.5 w-3.5" aria-hidden="true" />
          </Btn>
          <Btn label="Right" active={shape.align === "right"} onClick={() => set({ align: "right" })}>
            <AlignRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Btn>
        </>
      )}

      <Divider />
      <Caption>Size</Caption>
      {[25, 50, 75, 100].map((pct) => (
        <Btn
          key={pct}
          label={`${pct}% of the column`}
          active={(Number(shape.width) || 0) === (pct === 100 ? 0 : pct)}
          onClick={() => set({ width: pct === 100 ? 0 : pct })}
        >
          {pct}%
        </Btn>
      ))}

      <Divider />
      <Btn label="Move up" onClick={() => onCommand("shapeMove", -1)}>
        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
      </Btn>
      <Btn label="Move down" onClick={() => onCommand("shapeMove", 1)}>
        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
      </Btn>
      <Btn label="Duplicate" onClick={() => onCommand("shapeDuplicate")}>
        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
      </Btn>
      <Btn label="Delete shape" danger onClick={() => onCommand("shapeDelete")}>
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
      </Btn>
    </div>
  );
}