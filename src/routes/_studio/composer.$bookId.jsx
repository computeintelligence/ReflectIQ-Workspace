import { createFileRoute } from "@tanstack/react-router";
import ChapterComposer from "@/components/composer/ChapterComposer";

export const Route = createFileRoute("/_studio/composer/$bookId")({
  ssr: false,
  head: () => ({ meta: [{ title: "Documents — ReflectIQ Workspace" }] }),
  component: ComposerBook,
});

function ComposerBook() {
  const { bookId } = Route.useParams();
  return <ChapterComposer bookId={bookId} />;
}