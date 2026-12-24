import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Plus, Upload } from "lucide-react";
import { backend } from "@/api/backend";
import BookCard from "@/components/home/BookCard";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import EmptyState from "@/components/EmptyState";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/books/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Your books — ReflectIQ Workspace" }] }),
  component: BooksPage,
});

function BooksPage() {
  const [books, setBooks] = useState(null);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(() => {
    let alive = true;
    setBooks(null);
    setError(null);
    backend.entities.Book.list({ sort: "-updated_date", limit: 60 })
      .then((page) => {
        if (alive) setBooks(page.items);
      })
      .catch((loadError) => {
        if (alive) setError(loadError?.message || "We couldn't load your library.");
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(load, [load, reloadKey]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Your books</h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Every book in your workspace, newest activity first.
          </p>
        </div>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Button asChild className="btn-brand h-12 rounded-xl px-5 text-sm font-semibold">
            <Link to="/create">
              <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
              New book
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-12 rounded-xl border-line bg-surface px-5 text-sm font-semibold text-ink"
          >
            <Link to="/import">
              <Upload className="mr-2 h-4 w-4" aria-hidden="true" />
              Import
            </Link>
          </Button>
        </div>
      </div>

      {error ? (
        <ErrorState
          title="We couldn't load your library"
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : books === null ? (
        <LoadingState rows={4} label="Loading your library" />
      ) : books.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No books yet"
          description="Start a new book and it will appear here with its progress and next step."
        >
          <Button asChild className="btn-brand h-11 rounded-xl px-4 text-sm font-semibold">
            <Link to="/create">New book</Link>
          </Button>
        </EmptyState>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {books.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      )}
    </div>
  );
}