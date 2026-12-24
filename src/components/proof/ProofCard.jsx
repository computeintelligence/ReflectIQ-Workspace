import { Check, X } from "lucide-react";

// The fix card for one highlight: what the bot found and the words it suggests,
// anchored where the author clicked so the correction is about that span only.
export default function ProofCard({ card, onFix, onIgnore, onClose }) {
  if (!card) return null;

  const width = 296;
  const viewport = typeof window === "undefined" ? 1024 : window.innerWidth;
  const left = Math.max(12, Math.min(card.x, viewport - width - 12));
  const top = (typeof window === "undefined" ? 0 : card.y) + 12;
  const { issue } = card;

  return (
    <div
      role="dialog"
      aria-label="Proofreading suggestion"
      className="fixed z-50 w-[296px] rounded-xl border border-line bg-surface p-3 shadow-soft"
      style={{ left, top }}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="inline-flex rounded-full bg-brand-violet/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-brand-violet">
          {issue.type || "style"}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close the suggestion"
          className="-mr-1 -mt-1 flex h-6 w-6 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-muted hover:text-ink"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-ink">{issue.note || "Check this passage."}</p>

      {issue.suggestion ? (
        <p className="mt-2 rounded-lg bg-muted/70 px-2 py-1.5 text-xs leading-relaxed">
          <span className="text-ink-muted line-through">{issue.original}</span>
          <span aria-hidden="true" className="mx-1.5 text-ink-muted">
            →
          </span>
          <span className="font-semibold text-ink">{issue.suggestion}</span>
        </p>
      ) : null}

      <div className="mt-2.5 flex items-center gap-1.5">
        {issue.suggestion ? (
          <button
            type="button"
            onClick={() => onFix(issue)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-2.5 text-[11px] font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Fix
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => onIgnore(issue)}
          className="inline-flex h-8 items-center rounded-lg border border-line px-2.5 text-[11px] font-semibold text-ink-muted transition-colors hover:text-ink"
        >
          Ignore
        </button>
      </div>
    </div>
  );
}