import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Package } from "lucide-react";
import { backend } from "@/api/backend";
import { useAuth } from "@/lib/AuthContext";
import CoverDesigner from "@/components/cover/CoverDesigner";
import LayoutPanel from "@/components/design/LayoutPanel";
import IllustrationStudio from "@/components/design/IllustrationStudio";
import TrailerStudio from "@/components/design/TrailerStudio";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import EmptyState from "@/components/EmptyState";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/cover/$bookId")({
  ssr: false,
  head: () => ({ meta: [{ title: "Designer — ReflectIQ Workspace" }] }),
  component: DesignerPage,
});

function Section({ id, title, description, children }) {
  return (
    <section
      id={id}
      className="scroll-mt-4 rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6"
    >
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      <p className="mt-1 max-w-xl text-sm leading-relaxed text-ink-muted">{description}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function DesignerPage() {
  const { bookId } = Route.useParams();
  const { user } = useAuth();
  const [book, setBook] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([
      backend.entities.Book.get(bookId),
      backend.entities.Chapter.filter({ book_id: bookId }, { sort: "position", limit: 300 }),
    ])
      .then(([record, page]) => {
        if (!alive) return;
        setBook(record);
        setChapters(page?.items || []);
      })
      .catch((error) => {
        if (!alive) return;
        if (error?.status === 404) setNotFound(true);
        else setLoadError(error?.message || "We couldn't open this book.");
      });
    return () => {
      alive = false;
    };
  }, [bookId]);

  if (notFound) {
    return (
      <EmptyState
        icon={Package}
        title="This book isn't here"
        description="It may have been deleted, or it belongs to another account."
      >
        <Button asChild className="btn-brand h-11 rounded-xl px-4 text-sm font-semibold">
          <Link to="/books">See your books</Link>
        </Button>
      </EmptyState>
    );
  }

  if (loadError) return <ErrorState title="We couldn't open this book" message={loadError} />;
  if (!book) return <LoadingState rows={3} label="Opening the designer" />;

  const onSaved = (updated) => setBook(updated);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Link
          to="/books/$bookId"
          params={{ bookId }}
          className="inline-flex min-w-0 items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{book.title}</span>
        </Link>
        <Button
          asChild
          variant="outline"
          className="ml-auto h-10 rounded-xl border-line bg-surface px-3 text-xs font-semibold text-ink"
        >
          <Link to="/composer/$bookId/layout" params={{ bookId }}>
            <Package className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Export and print
          </Link>
        </Button>
      </div>

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Designer</h1>
        <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-muted">
          The cover, the page layout of the printed book, illustrations and a trailer — all built from
          this book's own details.
        </p>
      </div>

      <Section
        id="cover"
        title="Cover"
        description="Six designed styles, set from your title, subtitle and author name. Download the PNG when it looks right."
      >
        <CoverDesigner book={book} authorName={user?.full_name} onSaved={onSaved} />
      </Section>

      <Section
        id="layout"
        title="Page layout"
        description="Choose a template, then tune the page and type. This is what the printed book and the EPUB look like."
      >
        <LayoutPanel book={book} onSaved={onSaved} />
      </Section>

      <Section
        id="illustrations"
        title="Illustrations"
        description="Describe a scene and generate an illustration, then drop it straight into a chapter."
      >
        <IllustrationStudio book={book} chapters={chapters} />
      </Section>

      <Section
        id="trailer"
        title="Book trailer"
        description="A six-second vertical clip for a social post about the book."
      >
        <TrailerStudio book={book} onSaved={onSaved} />
      </Section>
    </div>
  );
}