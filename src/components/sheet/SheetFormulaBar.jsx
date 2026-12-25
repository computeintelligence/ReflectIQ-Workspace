import { useMemo, useState } from "react";
import { FUNCTIONS } from "@/lib/sheet-formula";
import { cn } from "@/lib/utils";

// The name box and the formula line: type a value or a formula for the selected
// cell and press Enter. While a formula is being typed, matching functions are
// offered with their signature and what they do.
export default function SheetFormulaBar({ cellRef, value, onChange, onCommit, onCancel }) {
  const [cursor, setCursor] = useState(0);

  const fragment = useMemo(() => {
    const text = String(value || "");
    if (!text.startsWith("=")) return "";
    const match = text.slice(1).match(/([A-Za-z][A-Za-z0-9.]*)$/);
    return match ? match[1] : "";
  }, [value]);

  const suggestions = useMemo(() => {
    const upper = fragment.toUpperCase();
    if (!upper) return [];
    return FUNCTIONS.filter((item) => item.name.startsWith(upper)).slice(0, 6);
  }, [fragment]);

  const active = suggestions[Math.min(cursor, Math.max(0, suggestions.length - 1))];

  const accept = (item) => {
    const text = String(value || "");
    onChange(`${text.slice(0, text.length - fragment.length)}${item.name}(`);
    setCursor(0);
  };

  return (
    <div className="relative border-b border-line bg-surface">
      <div className="flex items-center gap-2 px-2 py-1.5">
        <span className="w-14 shrink-0 rounded-md border border-line bg-muted px-1 py-1 text-center text-[11px] font-semibold text-ink">
          {cellRef}
        </span>
        <span className="shrink-0 select-none text-[11px] font-bold italic text-ink-muted">fx</span>
        <input
          value={value}
          onChange={(event) => {
            setCursor(0);
            onChange(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" && suggestions.length) {
              event.preventDefault();
              setCursor((current) => (current + 1) % suggestions.length);
            } else if (event.key === "ArrowUp" && suggestions.length) {
              event.preventDefault();
              setCursor((current) => (current - 1 + suggestions.length) % suggestions.length);
            } else if ((event.key === "Tab" || event.key === "Enter") && active) {
              event.preventDefault();
              accept(active);
            } else if (event.key === "Enter") {
              event.preventDefault();
              onCommit();
            } else if (event.key === "Escape") {
              event.preventDefault();
              onCancel();
            }
          }}
          aria-label="Formula bar"
          aria-autocomplete="list"
          placeholder="Type a value, or =SUM(A1:A5)"
          spellCheck={false}
          className={cn(
            "h-8 min-w-0 flex-1 rounded-md border border-line bg-surface px-2 font-mono text-xs text-ink",
            "focus:border-brand-violet focus:outline-none"
          )}
        />
      </div>

      {active && (
        <div className="absolute left-2 top-full z-30 mt-1 w-[min(26rem,92vw)] overflow-hidden rounded-xl border border-line bg-surface shadow-lg">
          {suggestions.map((item, index) => (
            <button
              key={item.name}
              type="button"
              onMouseDown={(event) => {
                event.preventDefault();
                accept(item);
              }}
              onMouseEnter={() => setCursor(index)}
              className={cn(
                "flex w-full items-center gap-2 px-2.5 py-1.5 text-left transition-colors",
                index === Math.min(cursor, suggestions.length - 1) ? "bg-brand-violet/10" : "hover:bg-muted"
              )}
            >
              <span className="font-mono text-[11px] font-semibold text-brand-violet">{item.name}</span>
              <span className="truncate font-mono text-[10px] text-ink-muted">{item.usage}</span>
            </button>
          ))}
          <p className="border-t border-line px-2.5 py-1.5 text-[10px] leading-snug text-ink-muted">
            {active.hint} <span className="opacity-70">Tab to insert</span>
          </p>
        </div>
      )}
    </div>
  );
}