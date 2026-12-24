import { createFileRoute } from "@tanstack/react-router";
import ReflectIQPage from "@/components/reflectiq/ReflectIQPage";

// The assistant's own page: used when no editor is open, so ReflectIQ is a
// destination in its own right rather than a panel over a file.
export const Route = createFileRoute("/_authed/reflectiq")({
  component: ReflectIQPage,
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