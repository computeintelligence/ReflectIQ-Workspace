import { createFileRoute } from "@tanstack/react-router";
import MeetLobby from "@/components/meet/MeetLobby";

export const Route = createFileRoute("/_authed/meet/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Meet — ReflectIQ Workspace" }] }),
  component: MeetLobby,
});
