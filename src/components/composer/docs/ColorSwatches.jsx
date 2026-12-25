import { useEffect, useState } from "react";
import { Baseline, Highlighter, RotateCcw } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const TEXT_COLORS = [
  "#1a1a1f",
  "#6d4aff",
  "#1d4ed8",
  "#0f766e",
  "#15803d",
  "#a16207",
  "#c2410c",
  "#b91c1c",
  "#be185d",
  "#7e22ce",
  "#64748b",
  "#ffffff",
];

const HIGHLIGHT_COLORS = [
  "#fef08a",
  "#fde68a",
  "#fed7aa",
  "#fbcfe8",
  "#ddd6fe",
  "#bae6fd",
  "#bbf7d0",
  "#e2e8f0",
  "#1a1a1f",
  "#ffffff",
];

const RECENT_KEY = "myebooks.docs.ink";

function readRecent() {
  try {
    return JSON.parse(window.localStorage.getItem(RECENT_KEY) || "{}") || {};
  } catch {
    return {};
  }
}

// One swatch button in the toolbar: the palette, the colours used lately, and a
// reset. Picking a colour dresses the highlighted words only.
export default function ColorSwatches({ kind, value, onPick, onClear }) {
  const highlight = kind === "highlight";
  const palette = highlight ? HIGHLIGHT_COLORS : TEXT_COLORS;
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    setRecent(readRecent()[kind] || []);
  }, [kind]);

  const pick = (color) => {
    onPick(color);
    const all = readRecent();
    const list = [color, ...(all[kind] || []).filter((item) => item !== color)].slice(0, 6);
    try {
      window.localStorage.setItem(RECENT_KEY, JSON.stringify({ ...all, [kind]: list }));
    } catch {
      /* a blocked storage only costs the recent row */
    }
    setRecent(list);
  };

  const label = highlight ? "Highlight colour" : "Text colour";
  const Icon = highlight ? Highlighter : Baseline;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          title={label}
          className="flex h-7 w-7 shrink-0 flex-col items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-muted hover:text-ink"
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          <span
            className="mt-0.5 h-[3px] w-4 rounded-full border border-line"
            style={{ background: value || (highlight ? "#fef08a" : "#1a1a1f") }}
            aria-hidden="true"
          />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-56 rounded-xl p-3">
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">{label}</p>
        <div className="grid grid-cols-6 gap-1.5">
          {palette.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={color}
              onClick={() => pick(color)}
              style={{ background: color }}
              className={cn(
                "h-6 w-6 rounded-md border transition-transform hover:scale-110",
                value === color ? "border-brand-violet ring-2 ring-brand-violet/30" : "border-line"
              )}
            />
          ))}
        </div>

        {recent.length > 0 && (
          <>
            <p className="mb-1.5 mt-3 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">Recent</p>
            <div className="flex flex-wrap gap-1.5">
              {recent.map((color) => (
                <button
                  key={`recent-${color}`}
                  type="button"
                  aria-label={`Recent ${color}`}
                  onClick={() => pick(color)}
                  style={{ background: color }}
                  className="h-5 w-5 rounded-md border border-line transition-transform hover:scale-110"
                />
              ))}
            </div>
          </>
        )}

        <button
          type="button"
          onClick={onClear}
          className="mt-3 flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-ink-muted transition-colors hover:bg-muted hover:text-ink"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </button>
      </PopoverContent>
    </Popover>
  );
}