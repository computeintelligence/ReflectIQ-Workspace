import { Link } from "@tanstack/react-router";
import { Compass } from "lucide-react";
import { nextStepFor } from "@/lib/books";

// The next concrete move for each book, in the same card language as the rest
// of the dashboard. It sits under the book cards in the left column.
export default function NextStepPanel({ books }) {
  if (!books?.length) return null;

  return (
    <section aria-labelledby="next-step-heading" className="rounded-2xl border border-line bg-surface p-5 shadow-soft">
      <div className="flex items-center gap-2">
        <Compass className="h-4 w-4 text-brand-violet" aria-hidden="true" />
        <h2 id="next-step-heading" className="text-[15px] font-bold text-ink">
          Your next step
        </h2>
      </div>
      <ul className="mt-4 space-y-2.5">
        {books.slice(0, 4).map((book) => {
          const step = nextStepFor(book);
          return (
            <li key={book.id}>
              <Link
                to="/composer/$bookId"
                params={{ bookId: book.id }}
                className="block rounded-xl border border-line bg-canvas/60 p-3 transition-colors hover:border-brand-violet/35 hover:bg-brand-violet/5"
              >
                <p className="truncate text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                  {book.title}
                </p>
                <p className="mt-1 text-[13px] font-semibold text-ink">{step.title}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">{step.detail}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
