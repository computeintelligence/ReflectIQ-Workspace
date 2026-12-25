import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { backend } from "@/api/backend";
import StudioFrame from "@/components/studio/StudioFrame";
import LayoutPanel from "@/components/design/LayoutPanel";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_studio/composer/$bookId_/layout")({
  ssr: false,
  head: () => ({ meta: [{ title: "Page layout — ReflectIQ Workspace" }] }),
  component: LayoutPage,
});

function LayoutPage() {
  const { bookId } = Route.useParams();
  const [book, setBook] = useState(null);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    let alive = true;
    setLoadError(null);
    backend.entities.Book.get(bookId)
      .then((record) => {
        if (alive) setBook(record);
      })
      .catch((error) => {
        if (alive) setLoadError(error?.message || "We couldn't open this document.");
      });
    return () => {
      alive = false;
    };
  }, [bookId]);

  const actions = (
    <Button
      asChild
      variant="outline"
      className="h-9 rounded-lg border-line bg-surface px-2.5 text-xs font-semibold text-ink"
    >
      <Link to="/composer/$bookId" params={{ bookId }}>
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span className="ml-1.5 hidden sm:inline">DOCX</span>
      </Link>
    </Button>
  );

  if (loadError) {
    return (
      <StudioFrame title="Page layout" bookId={bookId}>
        <ErrorState title="We couldn't open the page layout" message={loadError} />
      </StudioFrame>
    );
  }

  if (!book) {
    return (
      <StudioFrame title="Page layout" bookId={bookId}>
        <LoadingState rows={3} label="Preparing the page layout" />
      </StudioFrame>
    );
  }

  return (
    <StudioFrame title={book.title} subtitle="Page layout" bookId={bookId} actions={actions}>
      <div className="mx-auto w-full max-w-4xl space-y-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink">Page layout</h1>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-muted">
            Templates, type, page numbers and running heads for the printed page and the exports.
          </p>
        </div>

        <div className="rounded-[20px] border border-line bg-surface p-4 shadow-soft">
          <LayoutPanel book={book} onSaved={setBook} />
        </div>
      </div>
    </StudioFrame>
  );
}