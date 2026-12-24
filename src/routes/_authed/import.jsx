import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import ImportForm from "@/components/books/ImportForm";

export const Route = createFileRoute("/_authed/import")({
  ssr: false,
  head: () => ({ meta: [{ title: "Import — ReflectIQ Workspace" }] }),
  component: ImportPage,
});

function ImportPage() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <Link to="/home" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to home
      </Link>

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Import a manuscript</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
          We keep your file in your library and create a book draft from its name. Chapter parsing
          arrives in Phase 2 — nothing is guessed about your text until then.
        </p>
      </div>

      <ImportForm />
    </div>
  );
}