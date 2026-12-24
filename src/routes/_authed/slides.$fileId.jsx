import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Presentation } from "lucide-react";
import DocWorkspace from "@/components/office/DocWorkspace";
import DeckEditor from "@/components/office/DeckEditor";

export const Route = createFileRoute("/_authed/slides/$fileId")({
  ssr: false,
  head: () => ({ meta: [{ title: "Presentation — ReflectIQ Workspace" }] }),
  component: SlidePage,
});

function SlidePage() {
  const { fileId } = Route.useParams();

  return (
    <DocWorkspace
      fileId={fileId}
      kind="slides"
      icon={Presentation}
      backTo="/slides"
      emptyTitle="That presentation isn't here"
      emptyText="It may have been deleted, or it belongs to another workspace."
    >
      {({ file, save }) => (
        <div className="space-y-3">
          <Link
            to="/slides"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All presentations
          </Link>
          <DeckEditor file={file} onSave={save} />
        </div>
      )}
    </DocWorkspace>
  );
}