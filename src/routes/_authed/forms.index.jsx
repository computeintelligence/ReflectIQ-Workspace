import { createFileRoute } from "@tanstack/react-router";
import { ClipboardList } from "lucide-react";
import DocGrid from "@/components/office/DocGrid";
import FormTemplateBrowser from "@/components/forms/FormTemplateBrowser";

export const Route = createFileRoute("/_authed/forms/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Forms — ReflectIQ Workspace" }] }),
  component: FormsPage,
});

function FormsPage() {
  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-canvas text-ink-muted">
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="text-[15px] font-bold text-ink">Form</h1>
            <p className="mt-0.5 max-w-3xl text-[12px] leading-relaxed text-ink-muted">
              Clear, concise form content for streamlined communication and enhanced user engagement. Build a form,
              share its link with anyone, and collect the answers in your workspace.
            </p>
          </div>
        </div>
      </section>

      <FormTemplateBrowser />

      <DocGrid
        kind="form"
        title="Your forms"
        subtitle="Open a form to edit it, or share its link to start collecting answers."
        createLabel="New form"
        icon={ClipboardList}
        seed={{ snapshot: { display: "form", components: [] } }}
      />
    </div>
  );
}