import { GripVertical, Maximize2, Trash2 } from "lucide-react";

const PRESETS = [
  { label: "S", title: "Small", width: 220 },
  { label: "M", title: "Medium", width: 420 },
  { label: "Full", title: "Full width", width: 0 },
];

// The frame around a selected picture: drag the corner to resize, drag the
// picture itself to move it, or pick a width. It floats over the page and never
// becomes part of the text.
export default function ImageTools({ box, onResizeStart, onSetWidth, onRemove }) {
  const barWidth = 148;
  const left = Math.max(0, box.left + box.width - barWidth);
  const top = box.top > 40 ? box.top - 34 : box.top + 6;

  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute rounded-[10px] ring-2 ring-brand-violet"
        style={{ left: box.left, top: box.top, width: box.width, height: box.height }}
      />

      <div
        className="absolute z-20 flex items-center gap-0.5 rounded-full border border-line bg-surface px-1 py-1 shadow-soft"
        style={{ left, top }}
      >
        <span
          className="flex h-6 w-5 cursor-grab items-center justify-center text-ink-muted"
          title="Drag the picture to move it"
          aria-hidden="true"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </span>
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            title={preset.title}
            onClick={() => onSetWidth(preset.width)}
            className="rounded-full px-2 py-1 text-[11px] font-semibold text-ink-muted transition-colors hover:bg-muted hover:text-ink"
          >
            {preset.label}
          </button>
        ))}
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove this image"
          title="Remove this image"
          className="flex h-6 w-6 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        onPointerDown={onResizeStart}
        aria-label="Drag to resize this image"
        title="Drag to resize"
        className="absolute z-20 flex h-6 w-6 cursor-nwse-resize items-center justify-center rounded-full border-2 border-surface bg-brand-violet text-white shadow-soft"
        style={{ left: box.left + box.width - 12, top: box.top + box.height - 12 }}
      >
        <Maximize2 className="h-3 w-3" aria-hidden="true" />
      </button>
    </>
  );
}