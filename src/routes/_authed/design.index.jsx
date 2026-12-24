import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Palette } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { designForBook } from "@/lib/design-presets";
import BookCover from "@/components/books/BookCover";
import StartDesign from "@/components/design/StartDesign";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import EmptyState from "@/components/EmptyState";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/design/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Design — ReflectIQ Workspace" }] }),
  component: DesignHome,
});

function DesignHome() {
  const navigate = useNavigate();
  const [books, setBooks] = useState(null);
  const [error, setError] = useState(null);
  const [starting, setStarting] = useState(false);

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

  const start = async (bookId, patch) => {
    const book = (books || []).find((item) => item.id === bookId);
    if (!book) return;
    setStarting(true);
    try {
      await backend.entities.Book.update(book.id, {
        design: { ...designForBook(book), ...patch },
      });
      navigate({ to: "/design/$bookId", params: { bookId: book.id } });
    } catch (startError) {
      toast.error(startError?.message || "We couldn't start that design.");
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Design studio</h1>
        <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-muted">
          Covers, social posts, quote cards, thumbnails and video — start from a template, a blank
          canvas or an image you upload.
        </p>
      </div>

      {!books && !error && <LoadingState rows={3} label="Loading your books" />}
      {error && <ErrorState title="We couldn't load your books" message={error} />}

      {books?.length === 0 && (
        <EmptyState
          icon={Palette}
          title="Nothing to design yet"
          description="Start a book and its title, subtitle and author name become the first draft of the cover."
        >
          <Button asChild className="btn-brand h-11 rounded-xl px-4 text-sm font-semibold">
            <Link to="/create">Start a book</Link>
          </Button>
        </EmptyState>
      )}

      {books?.length > 0 && <StartDesign books={books} onStart={start} starting={starting} />}

      {books?.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-ink">Continue a design</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {books.map((book) => (
              <li key={book.id}>
                <Link
                  to="/design/$bookId"
                  params={{ bookId: book.id }}
                  className="flex h-full gap-3 rounded-[20px] border border-line bg-surface p-3.5 shadow-soft transition-colors hover:border-brand-violet/40"
                >
                  <BookCover book={book} className="h-[96px] w-[64px] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{book.title}</p>
                    <p className="mt-0.5 truncate text-xs text-ink-muted">
                      {book.cover_url ? "Cover uploaded" : "No cover yet"}
                      {book.trailer_url ? " · trailer ready" : ""}
                    </p>
                    <span className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-brand-violet">
                      <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                      Open studio
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}