import { Link } from "@tanstack/react-router";
import { Compass } from "lucide-react";
import { nextStepFor } from "@/lib/books";

export default function NextStepPanel({ books }) {
  if (!books?.length) return null;

  return (
    <section className="rounded-[24px] border border-line bg-surface p-5 shadow-soft">
      <div className="flex items-center gap-2">
        <Compass className="h-4 w-4 text-brand-violet" aria-hidden="true" />
        <h2 className="text-sm font-semibold text-ink">Your next step</h2>
      </div>
      <ul className="mt-4 space-y-2.5">
        {books.slice(0, 4).map((book) => {
          const step = nextStepFor(book);
          return (
            <li key={book.id}>
              <Link
                to="/composer/$bookId"
                params={{ bookId: book.id }}
                className="block rounded-xl border border-line/80 p-3 transition-colors hover:border-brand-violet/35 hover:bg-brand-violet/5"
              >
                <p className="truncate text-xs font-semibold uppercase tracking-[0.1em] text-ink-muted">
                  {book.title}
                </p>
                <p className="mt-1 text-sm font-semibold text-ink">{step.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{step.detail}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}