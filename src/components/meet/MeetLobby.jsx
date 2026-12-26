import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Keyboard, Video } from "lucide-react";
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
    <div className="mx-auto w-full max-w-3xl space-y-5">
      <div className="px-1">
        <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Meet</h1>
        <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-muted">
          Voice and video calls with screen sharing and live chat, everyone you invite on one link.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <section className="flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-soft">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-violet/10 text-brand-violet">
            <Video className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-3 text-[15px] font-bold text-ink">Start a meeting</h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-ink-muted">
            Open a room and share its link. Your camera and microphone stay on your device until you share
            your screen.
          </p>
          <Button type="button" onClick={start} className="btn-brand mt-4 h-10 rounded-xl text-sm font-semibold">
            Start now
            <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
          </Button>
        </section>

        <section className="flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-soft">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-blue/10 text-brand-blue">
            <Keyboard className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-3 text-[15px] font-bold text-ink">Join a meeting</h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-ink-muted">
            Paste the code or the whole link someone sent you.
          </p>
          <form onSubmit={join} className="mt-4 flex items-center gap-2">
            <Input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="abc-defg-hij"
              aria-label="Meeting code"
              className="h-10 rounded-xl border-line bg-canvas/60 text-[13px]"
            />
            <Button
              type="submit"
              disabled={!normaliseRoomCode(code)}
              className="h-10 shrink-0 rounded-xl px-4 text-sm font-semibold"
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
