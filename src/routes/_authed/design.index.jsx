import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Palette } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { designForBook } from "@/lib/design-presets";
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
  const [documents, setDocuments] = useState(null);
  const [error, setError] = useState(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    let alive = true;
    backend.entities.Book.list({ sort: "-updated_date", limit: 60 })
      .then((page) => {
        if (alive) setDocuments(page?.items || []);
      })
      .catch((loadError) => {
        if (alive) setError(loadError?.message || "We couldn't load your designs.");
      });
    return () => {
      alive = false;
    };
  }, []);

  const start = async (documentId, patch) => {
    const document = (documents || []).find((item) => item.id === documentId);
    if (!document) return;
    setStarting(true);
    try {
      await backend.entities.Book.update(document.id, {
        design: { ...designForBook(document), ...patch },
      });
      navigate({ to: "/design/$bookId", params: { bookId: document.id } });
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
          Social posts, quote cards, thumbnails, posters and video — start from a template, a blank canvas
          or an image you upload.
        </p>
      </div>

      {!documents && !error && <LoadingState rows={3} label="Loading your designs" />}
      {error && <ErrorState title="We couldn't load your designs" message={error} />}

      {documents?.length === 0 && (
        <EmptyState
          icon={Palette}
          title="Nothing to design yet"
          description="Create a document first and its title becomes the first draft of a design."
        >
          <Button asChild className="btn-brand h-11 rounded-xl px-4 text-sm font-semibold">
            <Link to="/composer">Open documents</Link>
          </Button>
        </EmptyState>
      )}

      {documents?.length > 0 && <StartDesign documents={documents} onStart={start} starting={starting} />}

      {documents?.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-ink">Continue a design</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {documents.map((document) => (
              <li key={document.id}>
                <Link
                  to="/design/$bookId"
                  params={{ bookId: document.id }}
                  className="flex h-full items-center gap-3 rounded-[20px] border border-line bg-surface p-3.5 shadow-soft transition-colors hover:border-brand-violet/40"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-canvas text-ink-muted">
                    <Palette className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">
                      {document.title || "Untitled design"}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-ink-muted">
                      {document.design ? "Design in progress" : "No design yet"}
                      {document.trailer_url ? " · video ready" : ""}
                    </p>
                    <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-violet">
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
