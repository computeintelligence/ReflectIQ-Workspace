import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import NewBookForm from "@/components/books/NewBookForm";

export const Route = createFileRoute("/_authed/create")({
  ssr: false,
  head: () => ({ meta: [{ title: "New book — ReflectIQ Workspace" }] }),
  component: CreatePage,
});

function CreatePage() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <Link to="/home" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to home
      </Link>

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Start a <span className="brand-gradient-text">new book</span>
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
          Give it a working title and a genre template. Chapters, layout and covers come next.
        </p>
      </div>

      <NewBookForm />
    </div>
  );
}