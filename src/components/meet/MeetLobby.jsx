import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Keyboard, Video } from "lucide-react";
import PageHero from "@/components/PageHero";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import RecentNotes from "@/components/meet/notes/RecentNotes";
import { makeRoomCode, normaliseRoomCode } from "@/lib/meet";

// The way into a meeting: open a new room, or paste the code someone sent you.
export default function MeetLobby() {
  const navigate = useNavigate();
  const [code, setCode] = useState("");

  const start = () => {
    navigate({ to: "/meet/$roomId", params: { roomId: makeRoomCode() } });
  };

  const join = (event) => {
    event.preventDefault();
    const room = normaliseRoomCode(code);
    if (!room) return;
    navigate({ to: "/meet/$roomId", params: { roomId: room } });
  };

  return (
    <div className="w-full space-y-6">
      <PageHero
        lead="Start or join"
        title="a meeting"
        subtitle="Voice and video calls with screen sharing and live chat, everyone you invite on one link."
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <section className="flex flex-col rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-canvas text-ink">
            <Video className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
          </span>
          <h2 className="mt-3 text-[17px] font-medium tracking-tight text-ink">Start a meeting</h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-ink-muted">
            Open a room and share its link. Your camera and microphone stay on your device until you share
            your screen.
          </p>
          <Button type="button" onClick={start} className="btn-brand mt-4 h-10 self-start rounded-full px-5 text-sm font-medium">
            Start now
            <ArrowRight className="ml-1.5 h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
          </Button>
        </section>

        <section className="flex flex-col rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-canvas text-ink">
            <Keyboard className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
          </span>
          <h2 className="mt-3 text-[17px] font-medium tracking-tight text-ink">Join a meeting</h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-ink-muted">
            Paste the code or the whole link someone sent you.
          </p>
          <form onSubmit={join} className="mt-4 flex items-center gap-2">
            <Input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="abc-defg-hij"
              aria-label="Meeting code"
              className="h-10 rounded-full border-line bg-canvas/60 text-[13px]"
            />
            <Button
              type="submit"
              disabled={!normaliseRoomCode(code)}
              className="h-10 shrink-0 rounded-full px-4 text-sm font-medium"
            >
              Join
            </Button>
          </form>
        </section>
      </div>

      <RecentNotes />
    </div>
  );
}
