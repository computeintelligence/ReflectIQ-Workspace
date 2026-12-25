import { createFileRoute } from "@tanstack/react-router";
import { Presentation } from "lucide-react";
import DocGrid from "@/components/office/DocGrid";

export const Route = createFileRoute("/_authed/slides/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Presentations — ReflectIQ Workspace" }] }),
  component: SlidesPage,
});

function SlidesPage() {
  return (
    <DocGrid
      kind="slides"
      title="Presentations"
      subtitle="Build a deck slide by slide, then present it full screen. Decks save themselves into Storage."
      createLabel="New presentation"
      icon={Presentation}
    />
  );
}