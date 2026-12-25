import { createFileRoute } from "@tanstack/react-router";
import MeetRoom from "@/components/meet/MeetRoom";

export const Route = createFileRoute("/_authed/meet/$roomId")({
  ssr: false,
  head: () => ({ meta: [{ title: "Meet — ReflectIQ Workspace" }] }),
  component: MeetRoomPage,
});

function MeetRoomPage() {
  const { roomId } = Route.useParams();
  return <MeetRoom roomId={roomId} />;
}
