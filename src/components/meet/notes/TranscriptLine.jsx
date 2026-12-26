import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { clockLabel } from "@/lib/meet";

function initialsFor(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean).slice(0, 2);
  return parts.map((part) => [...part][0]).join("").toUpperCase() || "G";
}

const ICON = "grid h-6 w-6 place-items-center rounded-md text-ink-muted transition-colors hover:bg-canvas hover:text-ink";

// One thing somebody said. The notes belong to the person keeping them, so any
// line can be corrected or removed.
export default function TranscriptLine({ line, onEdit, onRemove }) {
  const [draft, setDraft] = useState(null);
  const who = line.self ? "You" : line.author || "Guest";

  const keep = () => {
    if (draft !== null && draft.trim() && draft.trim() !== line.text) onEdit(line.id, draft);
    setDraft(null);
  };

  return (
    <div className="flex gap-2">
      <span
        aria-hidden="true"
        className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-violet to-brand-blue text-[9px] font-semibold text-white"
      >
        {initialsFor(who)}
      </span>
      <div className="min-w-0 flex-1 border-l-2 border-brand-violet/25 pl-2">
        <div className="flex items-center gap-1.5 text-[11px] leading-tight">
          <span className="truncate font-semibold text-ink">{who}</span>
          <span className="shrink-0 text-ink-muted">{clockLabel(line.at)}</span>
          {line.translated ? <span className="shrink-0 font-medium text-brand-violet">Translated</span> : null}
          <span className="ml-auto flex shrink-0">
            <button type="button" onClick={() => setDraft(line.text)} aria-label="Correct this line" title="Correct" className={ICON}>
              <Pencil className="h-3 w-3" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => onRemove(line.id)} aria-label="Remove this line" title="Remove" className={ICON}>
              <Trash2 className="h-3 w-3" aria-hidden="true" />
            </button>
          </span>
        </div>
        {draft === null ? (
          <p dir="auto" className="whitespace-pre-wrap break-words text-[13px] leading-snug text-ink">
            {line.text}
          </p>
        ) : (
          <textarea
            autoFocus
            dir="auto"
            rows={3}
            maxLength={2000}
            value={draft}
            aria-label="Correct this line"
            onChange={(event) => setDraft(event.target.value)}
            onBlur={keep}
            onKeyDown={(event) => {
              if (event.key === "Escape") setDraft(null);
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                keep();
              }
            }}
            className="mt-1 w-full resize-none rounded-lg border border-brand-violet bg-surface p-2 text-[13px] leading-snug text-ink outline-none"
          />
        )}
        {line.translated && line.original ? (
          <p dir="auto" className="mt-0.5 break-words text-[12px] leading-snug text-ink-muted">
            {line.original}
          </p>
        ) : null}
      </div>
    </div>
  );
}
