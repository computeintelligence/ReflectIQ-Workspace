import { Link } from "@tanstack/react-router";
import BookCover from "@/components/books/BookCover";
import { genreLabel, nextStepFor, relativeTime, statusLabel } from "@/lib/books";

export default function BookCard({ book }) {
  const progress = Math.max(0, Math.min(100, Math.round(book.progress || 0)));
  const step = nextStepFor(book);

  return (
    <Link
      to="/books/$bookId"
      params={{ bookId: book.id }}
      className="group flex h-full flex-col rounded-[20px] border border-line bg-surface p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-violet/30 hover:shadow-lift"
    >
      <div className="flex items-start justify-between gap-2">
        <BookCover book={book} className="h-[78px] w-[58px] shrink-0" />
        <span className="flex flex-wrap justify-end gap-1">
          {book.is_sample && (
            <span className="rounded-full bg-canvas px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              Sample
            </span>
          )}
          <span className="rounded-full bg-canvas px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
            {statusLabel(book.status)}
          </span>
        </span>
      </div>

      <p className="mt-5 truncate text-[12px] font-medium text-ink-muted">{genreLabel(book.genre)}</p>
      <h3 className="mt-1 line-clamp-2 text-[17px] font-bold leading-snug text-ink transition-colors group-hover:text-brand-violet">
        {book.title}
      </h3>

      <div className="mt-3 flex items-center justify-between gap-2 text-[11px]">
        <span className="truncate text-ink-muted">{step.title}</span>
        <span className="shrink-0 font-semibold text-ink">{progress}%</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-canvas">
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand-violet to-brand-blue"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mt-auto flex items-end justify-between gap-3 pt-5">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-ink">{statusLabel(book.status)}</p>
          <p className="mt-0.5 truncate text-[11px] text-ink-muted">
            Opened {relativeTime(book.last_opened_at).toLowerCase()}
          </p>
        </div>
        <span className="inline-flex h-10 shrink-0 items-center rounded-lg bg-primary px-4 text-[12px] font-semibold text-primary-foreground transition-opacity group-hover:opacity-90">
          Continue
        </span>
      </div>
    </Link>
  );
}