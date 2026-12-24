import { Link } from "@tanstack/react-router";
import { Upload } from "lucide-react";
import BookSearch from "@/components/home/BookSearch";
import ContinueWritingCard from "@/components/home/ContinueWritingCard";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";

// The left column's book card: the search field the page already owns, then the
// three most recently updated books. Empty and error states are passed in so the
// page keeps its create / sample-books flow.
export default function ContinueWriting({
  books,
  error,
  onRetry,
  query,
  onQueryChange,
  searching,
  children,
}) {
  return (
    <section aria-labelledby="continue-writing-heading" className="rounded-2xl border border-line bg-surface p-5 shadow-soft">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 id="continue-writing-heading" className="text-[15px] font-bold text-ink">
            {searching ? "Search results" : "Continue writing"}
          </h2>
          <p className="mt-0.5 text-[12px] text-ink-muted">
            {searching ? `Books matching “${query.trim()}”` : "The three books you touched most recently"}
          </p>
        </div>

        <div className="flex flex-col items-stretch gap-2 sm:items-end">
          <BookSearch query={query} onQueryChange={onQueryChange} />
          <Link
            to="/import"
            className="inline-flex items-center gap-1 self-start text-[11px] font-semibold text-brand-violet hover:underline sm:self-end"
          >
            <Upload className="h-3 w-3" aria-hidden="true" />
            Import a manuscript
          </Link>
        </div>
      </div>

      <div className="mt-4">
        {error ? (
          <ErrorState title="We couldn't load your books" message={error} onRetry={onRetry} />
        ) : books === null ? (
          <LoadingState rows={1} label="Loading your books" />
        ) : books.length === 0 ? (
          children
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {books.slice(0, 3).map((book) => (
              <ContinueWritingCard key={book.id} book={book} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
