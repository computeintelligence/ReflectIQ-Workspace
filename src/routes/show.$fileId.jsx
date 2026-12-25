import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import Presenter from "@/components/slides/Presenter";
import LoadingState from "@/components/LoadingState";
import { openDeck } from "@/lib/deck/model";
import { getPublicDeck } from "@/lib/deck-fns";

export const Route = createFileRoute("/show/$fileId")({
  // The show measures the window and signs picture links per visit.
  ssr: false,
  loader: ({ params }) => getPublicDeck({ data: { fileId: params.fileId } }),
  head: ({ loaderData }) => ({ meta: [{ title: loaderData?.title || "Presentation" }, { name: "robots", content: "noindex" }] }),
  pendingComponent: () => <div className="p-10"><LoadingState rows={3} label="Opening the presentation" /></div>,
  errorComponent: () => <Gone text="We couldn't open this presentation. Check your connection and reload the page." />,
  component: PublicShow,
});

const Gone = ({ text }) => <main className="flex h-dvh items-center justify-center bg-[#17181b] p-6 text-center text-white"><p className="max-w-sm text-lg">{text}</p></main>;

// What a "watch" link opens: the slides, and nothing else from the file.
function PublicShow() {
  const found = Route.useLoaderData();
  const deck = useMemo(() => found && openDeck(found.snapshot), [found]);
  if (!deck) return <Gone text="This presentation isn't shared, or the link is no longer active." />;
  return <Presenter deck={deck} urls={found.urls} title={found.title} embedded />;
}
