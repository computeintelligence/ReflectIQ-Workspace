import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, Loader2, Package, PenLine, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import BookCover from "@/components/books/BookCover";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import EmptyState from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { BOOK_STATUSES, genreLabel, nextStepFor, relativeTime } from "@/lib/books";

export const Route = createFileRoute("/_authed/books/$bookId")({
  ssr: false,
  head: () => ({ meta: [{ title: "Book — ReflectIQ Workspace" }] }),
  component: BookDetailPage,
});

function BookDetailPage() {
  const { bookId } = Route.useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState("draft");
  const [progress, setProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let alive = true;
    setBook(null);
    setLoadError(null);
    setNotFound(false);

    backend.entities.Book.get(bookId)
      .then((record) => {
        if (!alive) return;
        setBook(record);
        setTitle(record.title || "");
        setStatus(record.status || "draft");
        setProgress(Math.round(record.progress || 0));
        // keep "recently opened" honest without blocking the page
        backend.entities.Book.update(bookId, { last_opened_at: new Date().toISOString() }).catch(() => {});
      })
      .catch((error) => {
        if (!alive) return;
        if (error?.status === 404) setNotFound(true);
        else setLoadError(error?.message || "We couldn't open that book.");
      });

    return () => {
      alive = false;
    };
  }, [bookId]);

  const saveBook = async (patch) => {
    setSaving(true);
    try {
      const updated = await backend.entities.Book.update(book.id, patch);
      setBook(updated);
      toast.success("Saved");
    } catch (error) {
      toast.error(error?.message || "We couldn't save that change.");
    } finally {
      setSaving(false);
    }
  };

  const handleTitleSubmit = async (event) => {
    event.preventDefault();
    const nextTitle = title.trim();
    if (!nextTitle) {
      toast.error("A book needs a title.");
      return;
    }
    if (nextTitle === book.title) return;
    await saveBook({ title: nextTitle });
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await backend.entities.Book.delete(book.id);
      toast.success("Book deleted");
      navigate({ to: "/books" });
    } catch (error) {
      toast.error(error?.message || "We couldn't delete that book.");
      setDeleting(false);
    }
  };

  if (notFound) {
    return (
      <div className="space-y-4">
        <Link to="/books" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to books
        </Link>
        <EmptyState
          icon={BookOpen}
          title="This book isn't here"
          description="It may have been deleted, or it belongs to another account."
        >
          <Button asChild className="btn-brand h-11 rounded-xl px-4 text-sm font-semibold">
            <Link to="/books">See your books</Link>
          </Button>
        </EmptyState>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="space-y-4">
        <Link to="/books" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to books
        </Link>
        <ErrorState title="We couldn't open that book" message={loadError} />
      </div>
    );
  }

  if (!book) {
    return <LoadingState rows={2} label="Loading your book" />;
  }

  const step = nextStepFor(book);

  return (
    <div className="space-y-6">
      <Link to="/books" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to books
      </Link>

      <div className="rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6">
        <div className="flex gap-4">
          <BookCover book={book} className="h-[112px] w-[84px] shrink-0" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold tracking-tight text-ink sm:text-2xl">{book.title}</h1>
            <p className="mt-1 text-sm text-ink-muted">
              {genreLabel(book.genre)} · {book.word_count ? `${book.word_count.toLocaleString("en-US")} words` : "No words counted yet"}
            </p>
            <p className="mt-1 text-xs text-ink-muted">Opened {relativeTime(book.last_opened_at).toLowerCase()}</p>
            {book.is_sample && (
              <span className="mt-2 inline-flex rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                Sample book
              </span>
            )}
          </div>
        </div>

        {book.notes && (
          <p className="mt-4 rounded-xl bg-muted/60 p-3 text-sm leading-relaxed text-ink-muted">{book.notes}</p>
        )}

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Button asChild className="btn-brand h-11 rounded-xl px-4 text-sm font-semibold">
            <Link to="/composer/$bookId" params={{ bookId: book.id }}>
              <PenLine className="mr-2 h-4 w-4" aria-hidden="true" />
              Open the composer
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-11 rounded-xl border-line px-4 text-sm font-semibold text-ink">
            <Link to="/composer/$bookId/layout" params={{ bookId: book.id }}>
              <Package className="mr-2 h-4 w-4" aria-hidden="true" />
              Export and print
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-start">
        <section className="rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6">
          <h2 className="text-sm font-semibold text-ink">Book details</h2>

          <form onSubmit={handleTitleSubmit} className="mt-4 space-y-2">
            <Label htmlFor="book-title" className="text-xs font-semibold text-ink-muted">
              Title
            </Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="book-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="h-12 rounded-xl border-line bg-canvas text-sm"
              />
              <Button
                type="submit"
                disabled={saving || title.trim() === book.title}
                className="btn-brand h-12 shrink-0 rounded-xl px-5 text-sm font-semibold"
              >
                {saving ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="mr-2 h-4 w-4" aria-hidden="true" />
                )}
                Save
              </Button>
            </div>
          </form>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="book-status" className="text-xs font-semibold text-ink-muted">
                Stage
              </Label>
              <Select
                value={status}
                onValueChange={(value) => {
                  setStatus(value);
                  saveBook({ status: value });
                }}
              >
                <SelectTrigger id="book-status" className="h-12 rounded-xl border-line bg-canvas text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BOOK_STATUSES.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="book-progress" className="text-xs font-semibold text-ink-muted">
                Progress · {progress}%
              </Label>
              <input
                id="book-progress"
                type="range"
                min="0"
                max="100"
                step="1"
                value={progress}
                onChange={(event) => setProgress(Number(event.target.value))}
                onPointerUp={() => saveBook({ progress: Number(progress) })}
                onKeyUp={() => saveBook({ progress: Number(progress) })}
                className="h-12 w-full cursor-pointer accent-brand-violet"
              />
            </div>
          </div>
        </section>

        <section className="rounded-[24px] border border-brand-violet/20 bg-gradient-to-br from-brand-violet/10 via-surface to-brand-pink/10 p-5 shadow-soft sm:p-6">
          <h2 className="text-sm font-semibold text-ink">Next step</h2>
          <p className="mt-2 text-base font-semibold text-ink">{step.title}</p>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">{step.detail}</p>
        </section>
      </div>

      <section className="rounded-[24px] border border-destructive/25 bg-surface p-5 shadow-soft sm:p-6">
        <h2 className="text-sm font-semibold text-ink">Delete this book</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-muted">
          This removes the book and its progress from your workspace. Files you imported stay in your
          library until you delete them.
        </p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="mt-4 h-11 rounded-xl border-destructive/30 px-4 text-sm font-semibold text-destructive hover:bg-destructive/5">
              <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
              Delete book
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="rounded-[24px]">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete “{book.title}”?</AlertDialogTitle>
              <AlertDialogDescription>
                This can't be undone. The book and its saved progress are removed right away.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="h-11 rounded-xl">Keep book</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                disabled={deleting}
                className="h-11 rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleting ? "Deleting…" : "Delete book"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </section>
    </div>
  );
}