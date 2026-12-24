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
    <div className="space-y-6">
      {/* Header panel: the icon tile, title and one short description, on a white sheet. */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-soft sm:p-6">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-canvas text-ink-muted">
          <ClipboardList className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        <h1 className="mt-3.5 text-[19px] font-bold leading-tight tracking-tight text-ink">Form</h1>
        <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-ink-muted">
          Clear, concise form content for streamlined communication and enhanced user engagement. Build a form,
          share its link with anyone, and collect the answers in your workspace.
        </p>
      </section>

      <FormTemplateBrowser />

      {/* DocGrid brings the list, its own “Your forms” heading and its New form action; only
          that heading's size is matched to the section headings above, so the page reads as
          one column of sections. */}
      <section className="space-y-4 pt-1 [&_h1]:text-[15px] [&_h1]:leading-normal [&_h1]:tracking-normal">
        <DocGrid
          kind="form"
          title="Your forms"
          subtitle="Open a form to edit it, or share its link to start collecting answers."
          createLabel="New form"
          icon={ClipboardList}
          seed={{ snapshot: { display: "form", components: [] } }}
        />
      </section>
    </div>
  );
}
