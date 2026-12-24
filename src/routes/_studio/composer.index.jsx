import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PenLine, Plus } from "lucide-react";
import { backend } from "@/api/backend";
import { statusLabel } from "@/lib/books";
import BookCover from "@/components/books/BookCover";
import StudioFrame from "@/components/studio/StudioFrame";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import EmptyState from "@/components/EmptyState";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_studio/composer/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Documents — ReflectIQ Workspace" }] }),
  component: ComposerHome,
});

function ComposerHome() {
  const [books, setBooks] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    backend.entities.Book.list({ sort: "-updated_date", limit: 60 })
      .then((page) => {
        if (alive) setBooks(page?.items || []);
      })
      .catch((loadError) => {
        if (alive) setError(loadError?.message || "We couldn't load your books.");
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <StudioFrame title="DOCX" subtitle="Pick a book to open its document editor">
      <div className="mx-auto w-full max-w-4xl space-y-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Writing studio</h1>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-muted">
            Chapters, autosave, versions, AI proofreading and the chapter's own cover and media — one
            studio per book.
          </p>
        </div>

        {!books && !error && <LoadingState rows={3} label="Loading your books" />}
        {error && <ErrorState title="We couldn't load your books" message={error} />}

        {books?.length === 0 && (
          <EmptyState
            icon={PenLine}
            title="No book to write yet"
            description="Start a book and its first chapter opens straight in the composer."
          >
            <Button asChild className="btn-brand h-11 rounded-xl px-4 text-sm font-semibold">
              <Link to="/create">
                <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                Start a book
              </Link>
            </Button>
          </EmptyState>
        )}

        {books?.length > 0 && (
          <ul className="grid gap-3 sm:grid-cols-2">
            {books.map((book) => (
              <li key={book.id}>
                <Link
                  to="/composer/$bookId"
                  params={{ bookId: book.id }}
                  className="flex h-full gap-3 rounded-[20px] border border-line bg-surface p-3.5 shadow-soft transition-colors hover:border-brand-violet/40"
                >
                  <BookCover book={book} className="h-[96px] w-[64px] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{book.title}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {statusLabel(book.status)} · {(book.word_count || 0).toLocaleString("en-US")} words
                    </p>
                    <span className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-brand-violet">
                      <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                      Open studio
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </StudioFrame>
  );
}