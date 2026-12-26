import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Palette } from "lucide-react";
import { backend } from "@/api/backend";
import Editor from "@/components/designstudio/Editor";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import EmptyState from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { newProject, parseProject } from "@/lib/studio/project";

export const Route = createFileRoute("/_studio/design/$bookId")({
  ssr: false,
  head: () => ({ meta: [{ title: "Design — ReflectIQ Workspace" }] }),
  component: DesignEditor,
});

function DesignEditor() {
  const { bookId } = Route.useParams();
  const [state, setState] = useState({ status: "loading" });

  useEffect(() => {
    let alive = true;
    setState({ status: "loading" });
    backend.entities.Book.get(bookId)
      .then((row) => {
        if (!alive) return;
        // A record with no studio project yet (or a scene from the retired
        // editor) opens as a fresh canvas named after the record.
        const project = parseProject(row.design_scene) || newProject({ name: row.title || "Untitled design" });
        setState({ status: "ready", row, project });
      })
      .catch((error) => {
        if (!alive) return;
        setState(error?.status === 404 ? { status: "missing" } : { status: "error", message: error?.message || "We couldn't open this design." });
      });
    return () => {
      alive = false;
    };
  }, [bookId]);

  if (state.status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center bg-[#f1f1f3]">
        <LoadingState rows={3} label="Opening the design studio" />
      </div>
    );
  }
  if (state.status === "error") return <ErrorState title="We couldn't open the design studio" message={state.message} />;
  if (state.status === "missing") {
    return (
      <EmptyState icon={Palette} title="This design isn't here" description="It may have been deleted, or it belongs to another account.">
        <Button asChild className="btn-brand h-11 rounded-full px-4 text-sm font-semibold">
          <Link to="/design" search={{ tab: "projects" }}>
            See your designs
          </Link>
        </Button>
      </EmptyState>
    );
  }
  return <Editor key={state.row.id} row={state.row} initialProject={state.project} />;
}
