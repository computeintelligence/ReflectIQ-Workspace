import { createFileRoute } from "@tanstack/react-router";
import CalendarApp from "@/components/calendar/CalendarApp";

export const Route = createFileRoute("/_authed/calendar")({
  ssr: false,
  head: () => ({ meta: [{ title: "Calendar — ReflectIQ Workspace" }] }),
  validateSearch: (search) => ({
    connected: typeof search.connected === "string" ? search.connected : undefined,
  }),
  component: CalendarPage,
});

function CalendarPage() {
  const { connected } = Route.useSearch();
  return <CalendarApp connected={connected} />;
}
