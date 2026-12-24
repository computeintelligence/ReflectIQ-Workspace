import { Link } from "@tanstack/react-router";
import BookCover from "@/components/books/BookCover";
import { genreLabel, statusLabel } from "@/lib/books";

// One recently touched book, in the template's thumbnail-on-top card shape.
export default function ContinueWritingCard({ book }) {
  const progress = Math.max(0, Math.min(100, Math.round(book.progress || 0)));

  return (
    <Link
      to="/books/$bookId"
      params={{ bookId: book.id }}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-violet/30 hover:shadow-lift"
    >
      <div className="relative flex h-[112px] items-center justify-center bg-gradient-to-br from-chart-1/10 via-brand-violet/10 to-chart-2/15">
        <BookCover book={book} className="h-[84px] w-[62px] shadow-soft" />
        {book.is_sample && (
          <span className="absolute right-2 top-2 rounded-full bg-surface/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Sample
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="truncate text-[11px] font-medium text-ink-muted">
          {genreLabel(book.genre)} · {statusLabel(book.status)}
        </p>
        <h3 className="mt-1 line-clamp-2 text-[15px] font-bold leading-snug text-ink transition-colors group-hover:text-brand-violet">
          {book.title}
        </h3>

        <div className="mt-auto pt-3">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="truncate text-ink-muted">Progress</span>
            <span className="shrink-0 font-semibold text-ink">{progress}%</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-canvas">
            <div className="h-full rounded-full bg-chart-1" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>
    </Link>
  );
}
