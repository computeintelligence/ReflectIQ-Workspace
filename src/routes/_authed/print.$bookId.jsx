import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Printer } from "lucide-react";
import { backend } from "@/api/backend";
import { cn } from "@/lib/utils";
import { genreLabel } from "@/lib/books";
import { PAGE_SIZES, fontStack, resolveLayout, runningHeadText } from "@/lib/layout-templates";
import MarkdownPreview from "@/components/composer/MarkdownPreview";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/print/$bookId")({
  ssr: false,
  head: () => ({ meta: [{ title: "Print — ReflectIQ Workspace" }] }),
  component: PrintPage,
});

function ChapterOpener({ layout, index, title }) {
  const heading = <h2 className="text-xl font-bold tracking-tight text-ink">{title}</h2>;

  if (layout.opener === "number") {
    return (
      <div className="mb-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-muted">
          Chapter {index + 1}
        </p>
        <div className="mt-1">{heading}</div>
      </div>
    );
  }

  if (layout.opener === "rule") {
    return (
      <div className="mb-4">
        <hr className="mb-4 border-line" />
        {heading}
      </div>
    );
  }

  if (layout.opener === "ornament") {
    return (
      <div className="mb-4 text-center">
        <p aria-hidden="true" className="text-lg text-brand-violet">
          ❦
        </p>
        <div className="mt-1">{heading}</div>
      </div>
    );
  }

  return <div className="mb-4">{heading}</div>;
}

function PrintPage() {
  const { bookId } = Route.useParams();
  const [book, setBook] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    let alive = true;
    Promise.all([
      backend.entities.Book.get(bookId),
      backend.entities.Chapter.filter({ book_id: bookId }, { sort: "position", limit: 300 }),
    ])
      .then(([loadedBook, page]) => {
        if (!alive) return;
        setBook(loadedBook);
        setChapters(page?.items || []);
      })
      .catch((error) => {
        if (alive) setLoadError(error?.message || "We couldn't open this book.");
      });
    return () => {
      alive = false;
    };
  }, [bookId]);

  if (loadError) return <ErrorState title="We couldn't open this book" message={loadError} />;
  if (!book) return <LoadingState rows={3} label="Preparing the print layout" />;

  const layout = resolveLayout(book);
  const pageSize = PAGE_SIZES[layout.page]?.print || "";
  const head = runningHeadText(layout, book);
  const folio =
    layout.pageNumbers === "none"
      ? ""
      : `@page { @bottom-center { content: counter(page); } }`;
  const pageCss = `@page { ${pageSize ? `size: ${pageSize}; ` : ""}margin: ${layout.margin}mm; }${folio}`;

  const pageStyle = {
    "--page-font": fontStack(layout.bodyFont),
    "--page-heading-font": fontStack(layout.headingFont),
    "--page-size": `${layout.bodySize}pt`,
    "--page-leading": String(layout.lineHeight),
    "--page-indent": `${layout.indent}em`,
    "--page-spacing": `${layout.spacing}em`,
  };

  return (
    <div className="mx-auto max-w-[720px]">
      <style dangerouslySetInnerHTML={{ __html: pageCss }} />

      <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden">
        <Link
          to="/composer/$bookId"
          params={{ bookId }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to the composer
        </Link>
        <Button
          type="button"
          onClick={() => window.print()}
          className="btn-brand ml-auto h-10 rounded-xl px-4 text-sm font-semibold"
        >
          <Printer className="mr-2 h-4 w-4" aria-hidden="true" />
          Print / Save as PDF
        </Button>
      </div>

      {head && (
        <p className="hidden print:fixed print:bottom-2 print:left-0 print:right-0 print:block print:text-center print:text-[10px] print:uppercase print:tracking-[0.14em] print:text-neutral-500">
          {head}
        </p>
      )}

      <article
        className={cn(
          "manuscript-page rounded-[24px] border border-line bg-surface p-6 shadow-soft",
          "print:rounded-none print:border-0 print:p-0 print:shadow-none"
        )}
        style={pageStyle}
        data-drop-cap={layout.dropCap ? "on" : "off"}
      >
        <header className="page-front border-b border-line pb-8 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-muted">
            {genreLabel(book.genre)}
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink">{book.title}</h1>
          {book.subtitle && <p className="mt-2 text-base text-ink-muted">{book.subtitle}</p>}
          {(book.cover_author || "") && (
            <p className="mt-6 text-sm font-semibold uppercase tracking-[0.18em] text-ink-muted">
              {book.cover_author}
            </p>
          )}
        </header>

        {chapters.length > 0 && (
          <nav aria-label="Contents" className="page-front border-b border-line py-6">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
              Contents
            </h2>
            <ol className="mt-3 space-y-1.5">
              {chapters.map((chapter, index) => (
                <li key={chapter.id} className="flex gap-2 text-sm text-ink">
                  <span className="w-5 shrink-0 tabular-nums text-ink-muted">{index + 1}.</span>
                  <span className="min-w-0 flex-1">{chapter.title || "Untitled chapter"}</span>
                </li>
              ))}
            </ol>
          </nav>
        )}

        {chapters.length === 0 && (
          <p className="py-10 text-center text-sm text-ink-muted">
            This book has no chapters yet, so there is nothing to print.
          </p>
        )}

        {chapters.map((chapter, index) => (
          <section key={chapter.id} className={cn("pt-8", index > 0 && "break-before-page print:pt-0")}>
            <ChapterOpener layout={layout} index={index} title={chapter.title || "Untitled chapter"} />
            <div className="chapter-body">
              <MarkdownPreview content={chapter.content} />
            </div>
          </section>
        ))}
      </article>
    </div>
  );
}