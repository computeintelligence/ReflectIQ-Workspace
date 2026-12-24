import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FileText, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { relativeTime } from "@/lib/format";
import { createDocument as createDocumentRecord } from "@/lib/documents";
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

  useEffect(() => {
    let alive = true;
    backend.entities.Book.list({ sort: "-updated_date", limit: 60 })
      .then((page) => {
        if (alive) setDocuments(page?.items || []);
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

  return (
    <StudioFrame title="DOCX" subtitle="Pick a document to open its editor">
      <div className="mx-auto w-full max-w-4xl space-y-5">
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
          <ul className="space-y-2">
            {documents.map((document) => (
              <li key={document.id}>
                <Link
                  to="/composer/$bookId"
                  params={{ bookId: document.id }}
                  className="flex items-center gap-3 rounded-[16px] border border-line bg-surface px-4 py-3 shadow-soft transition-colors hover:border-brand-violet/40"
                >
                  <FileLogo kind="docx" size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">
                      {document.title || "Untitled document"}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Updated {relativeTime(document.updated_date || document.last_opened_at).toLowerCase()}
                      {" · "}
                      {(document.word_count || 0).toLocaleString("en-US")} words
                    </p>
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
