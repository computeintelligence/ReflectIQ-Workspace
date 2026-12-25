import { createFileRoute } from "@tanstack/react-router";
import ChapterComposer from "@/components/composer/ChapterComposer";

export const Route = createFileRoute("/_studio/composer/$bookId_/chapters/$chapterId")({
  ssr: false,
  head: () => ({ meta: [{ title: "Chapter — ReflectIQ Workspace" }] }),
  component: ChapterPage,
});

function ChapterPage() {
  const { bookId, chapterId } = Route.useParams();
  return <ChapterComposer bookId={bookId} chapterId={chapterId} />;
}