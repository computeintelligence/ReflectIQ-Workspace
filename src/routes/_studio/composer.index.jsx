import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FileText, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { relativeTime } from "@/lib/format";
import { createDocument as createDocumentRecord } from "@/lib/documents";
import { DOC_TEMPLATES } from "@/lib/doc-templates";
import { htmlToMd } from "@/lib/rich-text";
import DocCardPreview, { plainText } from "@/components/composer/DocCardPreview";
import StudioFrame from "@/components/studio/StudioFrame";
import FileLogo from "@/components/apps/FileLogo";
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
  const navigate = useNavigate();
  const [documents, setDocuments] = useState(null);
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);
  const [previews, setPreviews] = useState({});
  const templates = useMemo(() => DOC_TEMPLATES.map((t) => ({ ...t, markdown: htmlToMd(t.html) })), []);

  useEffect(() => {
    let alive = true;
    backend.entities.Book.list({ sort: "-updated_date", limit: 60 })
      .then(async (page) => {
        const items = page?.items || [];
        if (!alive) return;
        setDocuments(items);
        if (!items.length) return;
        try {
          const chapters = await backend.entities.Chapter.filter(
            { book_id: { $in: items.map((item) => item.id) } },
            { sort: "position", limit: 500 }
          );
          const first = {};
          for (const chapter of chapters.items) if (!first[chapter.book_id]) first[chapter.book_id] = chapter.content || "";
          if (alive) setPreviews(first);
        } catch {
          /* cards still render without a text preview */
        }
      })
      .catch((loadError) => {
        if (alive) setError(loadError?.message || "We couldn't load your documents.");
      });
    return () => {
      alive = false;
    };
  }, []);

  const createDocument = async () => {
    setCreating(true);
    try {
      const document = await createDocumentRecord();
      navigate({ to: "/composer/$bookId", params: { bookId: document.id } });
    } catch (createError) {
      toast.error(createError?.message || "We couldn't create that document.");
    } finally {
      setCreating(false);
    }
  };

  const createFromTemplate = async (template) => {
    setCreating(true);
    try {
      const document = await createDocumentRecord({ title: template.name });
      const content = template.markdown;
      await backend.entities.Chapter.create({
        book_id: document.id,
        title: template.name,
        content,
        content_format: "markdown",
        position: 0,
        word_count: content.split(/\s+/).filter(Boolean).length,
      });
      navigate({ to: "/composer/$bookId", params: { bookId: document.id } });
    } catch (createError) {
      toast.error(createError?.message || "We couldn't create that document.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <StudioFrame title="DOCX" subtitle="Pick a document to open its editor">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Documents</h1>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-muted">
              Autosave, version history, page layout, AI proofreading and inline images — one editor per
              document.
            </p>
          </div>
          <Button
            type="button"
            onClick={createDocument}
            disabled={creating}
            className="btn-brand h-11 rounded-xl px-4 text-sm font-semibold"
          >
            {creating ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            New document
          </Button>
        </div>

        <section aria-label="Templates" className="space-y-3">
          <div>
            <h2 className="text-base font-bold text-ink">Start from a template</h2>
            <p className="text-xs text-ink-muted">Polished, ready-to-edit layouts. Click one to open it in the editor.</p>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-2">
            <button
              type="button"
              onClick={createDocument}
              disabled={creating}
              className="w-44 shrink-0 overflow-hidden rounded-[16px] border border-line bg-surface text-left shadow-soft transition-all hover:-translate-y-0.5 hover:border-brand-violet/40"
            >
              <DocCardPreview title="" text="" accent="#9CA3AF" />
              <div className="p-3">
                <p className="text-sm font-semibold text-ink">Blank document</p>
                <p className="text-xs text-ink-muted">Start from scratch</p>
              </div>
            </button>
            {templates.map((template) => (
              <button
                key={template.id}
                type="button"
                onClick={() => createFromTemplate(template)}
                disabled={creating}
                className="w-44 shrink-0 overflow-hidden rounded-[16px] border border-line bg-surface text-left shadow-soft transition-all hover:-translate-y-0.5 hover:border-brand-violet/40"
              >
                <DocCardPreview title={template.name} text={template.markdown} accent={template.accent} />
                <div className="p-3">
                  <p className="truncate text-sm font-semibold text-ink">{template.name}</p>
                  <p className="line-clamp-2 text-xs text-ink-muted">{template.blurb}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {!documents && !error && <LoadingState rows={3} label="Loading your documents" />}
        {error && <ErrorState title="We couldn't load your documents" message={error} />}

        {documents?.length === 0 && (
          <EmptyState
            icon={FileText}
            title="No documents yet"
            description="Create a document and it opens straight in the editor."
          >
            <Button
              type="button"
              onClick={createDocument}
              disabled={creating}
              className="btn-brand h-11 rounded-xl px-4 text-sm font-semibold"
            >
              <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
              New document
            </Button>
          </EmptyState>
        )}

        {documents?.length > 0 && (
          <section aria-label="Your documents" className="space-y-3">
            <h2 className="text-base font-bold text-ink">Your documents</h2>
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {documents.map((document) => {
                const text = plainText(previews[document.id] || "");
                return (
                  <li key={document.id}>
                    <Link
                      to="/composer/$bookId"
                      params={{ bookId: document.id }}
                      className="block h-full overflow-hidden rounded-[16px] border border-line bg-surface shadow-soft transition-all hover:-translate-y-0.5 hover:border-brand-violet/40"
                    >
                      <DocCardPreview title={document.title} text={previews[document.id]} />
                      <div className="flex items-start gap-2.5 p-3">
                        <FileLogo kind="docx" size={28} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink">{document.title || "Untitled document"}</p>
                          <p className="mt-0.5 line-clamp-2 text-xs text-ink-muted">
                            {document.description || text.replace(/\n/g, " ").slice(0, 110) || "No content yet"}
                          </p>
                          <p className="mt-1 text-[11px] text-ink-muted/80">
                            Updated {relativeTime(document.updated_date || document.last_opened_at).toLowerCase()}
                            {" · "}
                            {(document.word_count || 0).toLocaleString("en-US")} words
                          </p>
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </StudioFrame>
  );
}
