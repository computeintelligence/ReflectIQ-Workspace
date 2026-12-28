import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Presentation } from "lucide-react";
import { z } from "zod";
import { backend } from "@/api/backend";
import DeckStudio from "@/components/slides/DeckStudio";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import LoadingState from "@/components/LoadingState";
import { Button } from "@/components/ui/button";
import { openSharedDeck, saveSharedDeck } from "@/lib/deck-fns";
import { useWorkspace } from "@/hooks/useWorkspace";

export const Route = createFileRoute("/_studio/slides/$fileId")({
  ssr: false,
  validateSearch: z.object({ key: z.string().max(80).optional().catch(undefined) }),
  head: () => ({ meta: [{ title: "Presentation — ReflectIQ Workspace" }, { name: "referrer", content: "no-referrer" }] }),
  component: SlidePage,
});

function SlidePage() {
  const { fileId } = Route.useParams();
  const { key } = Route.useSearch();
  const { user } = Route.useRouteContext();
  // Comments, chat and versions carry the workspace's name, or the person's own
  // name on a personal workspace, rather than a bare login name.
  const { displayName } = useWorkspace();
  const openShared = useServerFn(openSharedDeck);
  const saveShared = useServerFn(saveSharedDeck);
  const [state, setState] = useState({ status: "loading" });

  useEffect(() => {
    let alive = true;
    const show = (next) => alive && setState(next);
    setState({ status: "loading" });
    // The owner opens the record itself; anyone else needs the edit link's key.
    backend.entities.DocFile.get(fileId)
      .then((file) => (file.kind === "slides" ? show({ status: "ready", file }) : show({ status: "missing" })))
      .catch((error) => {
        if (key) return openShared({ data: { fileId, key } }).then((file) => show({ status: "ready", file, shared: true })).catch(() => show({ status: "missing" }));
        return show(error?.status === 404 ? { status: "missing" } : { status: "error", message: error?.message });
      });
    return () => { alive = false; };
  }, [fileId, key, openShared]);

  const shared = state.shared;
  const save = useCallback(async (patch) => {
    if (shared) { await saveShared({ data: { fileId, key, ...patch } }); return; }
    const next = { ...patch, last_opened_at: new Date().toISOString() };
    if (next.snapshot?.share?.edit) {
      // People who joined by link are recorded on the server, so they are kept.
      const stored = (await backend.entities.DocFile.get(fileId)).snapshot?.share;
      if (stored?.key === next.snapshot.share.key) next.snapshot = { ...next.snapshot, share: { ...next.snapshot.share, editors: stored.editors || [] } };
    }
    await backend.entities.DocFile.update(fileId, next);
  }, [fileId, key, shared, saveShared]);

  if (state.status === "ready") return <DeckStudio key={fileId} file={state.file} onSave={save} shareKey={shared ? key : ""} user={{ ...user, full_name: displayName }} />;
  return (
    <div className="flex h-dvh items-center justify-center bg-[#f3f3f3] p-6">
      {state.status === "loading" && <LoadingState rows={3} label="Opening your presentation" />}
      {state.status === "error" && <ErrorState title="We couldn't open that presentation" message={state.message || "Check your connection and try again."} />}
      {state.status === "missing" && (
        <EmptyState icon={Presentation} title="That presentation isn't here" description="It may have been deleted, or its owner stopped sharing it.">
          <Button asChild className="btn-brand h-11 rounded-full px-4 text-sm font-semibold"><Link to="/slides">Back to presentations</Link></Button>
        </EmptyState>
      )}
    </div>
  );
}
