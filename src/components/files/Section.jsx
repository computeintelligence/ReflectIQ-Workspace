import { ChevronUp, ChevronRight } from "lucide-react";

// A titled part of a page that shows a few things and offers the rest.
export default function Section({ title, note, total = 0, few = 0, all, onAll, noun = "", tools, children }) {
  const more = total > few;
  return (
    <section aria-label={title} className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
        <div className="mr-auto">
          <h2 className="font-display text-[19px] font-medium tracking-[-0.01em] text-ink">{title}</h2>
          {note && <p className="mt-0.5 text-[13px] text-ink-muted">{note}</p>}
        </div>
        {tools && <div className="max-sm:order-last max-sm:w-full">{tools}</div>}
        {more && (
          <button type="button" onClick={() => onAll(!all)} aria-expanded={all} className="inline-flex h-9 items-center gap-1 rounded-full bg-surface pl-4 pr-3 text-[13px] text-ink shadow-soft ring-1 ring-line/70 transition-colors hover:bg-muted">
            {all ? "Show fewer" : <span>View all {total}{noun && <span className="max-sm:sr-only"> {noun}</span>}</span>}
            {all ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>
        )}
      </div>
      {children}
    </section>
  );
}
