import { createFileRoute } from "@tanstack/react-router";
import ReflectIQPage from "@/components/reflectiq/ReflectIQPage";

// The assistant's own page: used when no editor is open, so ReflectIQ is a
// destination in its own right rather than a panel over a file. A prompt can be
// handed over from the home page (`/reflectiq?prompt=…`).
export const Route = createFileRoute("/_authed/reflectiq")({
  ssr: false,
  component: ReflectIQRoute,
  validateSearch: (search) => ({
    prompt: typeof search.prompt === "string" ? search.prompt : undefined,
  }),
  head: () => ({
    meta: [
      { title: "ReflectIQ — Workspace assistant" },
      {
        name: "description",
        content:
          "Ask ReflectIQ for anything, or have it design a document, deck, spreadsheet, poster or flyer you can download or save to Storage.",
      },
    ],
  }),
});

function ReflectIQRoute() {
  const { prompt } = Route.useSearch();
  return <ReflectIQPage initialPrompt={prompt} />;
}
