import { createFileRoute } from "@tanstack/react-router";
import { ClipboardList } from "lucide-react";
import PageHero from "@/components/PageHero";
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
      <PageHero
        icon={ClipboardList}
        title="Forms"
        subtitle="Build a form, share its link with anyone, and collect the answers in your workspace."
      />

      <FormTemplateBrowser />

      {/* DocGrid brings the list, its own “Your forms” heading and its New form action; only
          that heading's size is matched to the section headings above, so the page reads as
          one column of sections. */}
      <section className="space-y-4 pt-1">
        <DocGrid
          kind="form"
          title="Your forms"
          subtitle="Open a form to edit it, or share its link to start collecting answers."
          createLabel="New form"
          icon={ClipboardList}
          compact
          seed={{ snapshot: { display: "form", components: [] } }}
        />
      </section>
    </div>
  );
}
