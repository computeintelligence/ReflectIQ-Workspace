import { useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check, Copy, Disc, MonitorUp, Radio, Square } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/AuthContext";
import useMeetMedia from "@/hooks/useMeetMedia";
import useMeetRecorder from "@/hooks/useMeetRecorder";
import useMeetRoom from "@/hooks/useMeetRoom";
import useMeetTranscriber from "@/hooks/useMeetTranscriber";
import { meetingDateLabel } from "@/lib/meet";
import MeetTile from "@/components/meet/MeetTile";
import MeetControls from "@/components/meet/MeetControls";
import ParticipantsPanel from "@/components/meet/ParticipantsPanel";
import TranscriberPanel from "@/components/meet/TranscriberPanel";

// The meeting room: the stage, the faces, the controls and the two panels
// beside them, in the reference's arrangement and ReflectIQ's colours.
export default function MeetRoom({ roomId }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const media = useMeetMedia();
  const recorder = useMeetRecorder(media.stream);
  const [handRaised, setHandRaised] = useState(false);
  const [pinnedId, setPinnedId] = useState(null);
  const [copied, setCopied] = useState(false);

  const name = user?.full_name || user?.email?.split("@")[0] || "Guest";

  const presence = useMemo(
    () => ({ name, cameraOn: media.cameraOn, micOn: media.micOn, handRaised }),
    [name, media.cameraOn, media.micOn, handRaised]
  );
  const room = useMeetRoom({ roomId, presence });
  const transcriber = useMeetTranscriber({ roomId, stream: media.stream });

  const others = room.participants
    .filter((person) => person.id !== room.selfId)
    .map((person) => ({ ...person, self: false }));
  const me = { id: room.selfId, name, cameraOn: media.cameraOn, micOn: media.micOn, handRaised, self: true };
  const people = [me, ...others];
  const onStage = people.find((person) => person.id === pinnedId) || me;

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast("Invite link copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("Copy the address from your browser to invite people");
    }
  };

  // Leaving is also the end of the notes: the last words are transcribed and the
  // whole meeting is saved to Storage before the room closes.
  const leave = async () => {
    await Promise.race([transcriber.finish(), new Promise((resolve) => setTimeout(resolve, 8000))]);
    recorder.stop();
    media.stopShare();
    media.stream?.getTracks().forEach((track) => track.stop());
    navigate({ to: "/meet" });
  };

  return (
    <div className="flex min-h-[100svh] flex-col gap-3 p-3 md:p-4 xl:h-[100svh] xl:min-h-0 xl:overflow-hidden">
      <header className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface px-3 py-2.5 shadow-soft">
        <Link
          to="/meet"
          aria-label="Leave this room"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </Link>

        <div className="min-w-[180px] flex-1">
          <h1 className="truncate text-[14.5px] font-bold leading-tight text-ink">
            ReflectIQ Meet, {meetingDateLabel()}
          </h1>
          <p className="truncate text-[11.5px] leading-tight text-ink-muted">
            Room {roomId} · {people.length} in the call
          </p>
        </div>

        {recorder.recording ? (
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#FEF3F2] px-2.5 py-1 text-[11px] font-semibold text-[#B42318]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#D92D20]" aria-hidden="true" />
            Recording
          </span>
        ) : (
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-brand-violet/10 px-2.5 py-1 text-[11px] font-semibold text-brand-violet">
            <Radio className="h-3 w-3" aria-hidden="true" />
            Live
          </span>
        )}

        <button
          type="button"
          onClick={recorder.recording ? recorder.stop : recorder.start}
          aria-label={recorder.recording ? "Stop recording" : "Record this meeting"}
          title={recorder.recording ? "Stop recording" : "Record this meeting"}
          className={cn(
            "grid h-9 w-9 shrink-0 place-items-center rounded-xl border transition-colors",
            recorder.recording
              ? "border-[#FECDCA] bg-[#FEF3F2] text-[#B42318]"
              : "border-line text-ink-muted hover:bg-canvas hover:text-ink"
          )}
        >
          {recorder.recording ? <Square className="h-3.5 w-3.5" aria-hidden="true" /> : <Disc className="h-4 w-4" aria-hidden="true" />}
        </button>

        <button
          type="button"
          onClick={copyInvite}
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-line px-3 text-[12px] font-semibold text-ink transition-colors hover:bg-canvas"
        >
          {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
          <span className="hidden sm:inline">{copied ? "Copied" : "Copy invite"}</span>
        </button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-3 xl:flex-row">
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          <div className="relative flex min-h-[260px] flex-1 flex-col">
            <MeetTile
              person={onStage}
              stream={onStage.self ? media.stream : null}
              screen={onStage.self ? media.screen : null}
              size="stage"
              pinned={Boolean(pinnedId)}
              onPin={() => setPinnedId(pinnedId ? null : onStage.id)}
              caption={
                media.error
                  ? "Camera unavailable"
                  : media.stream
                    ? "Your camera is off"
                    : "Starting your camera…"
              }
            />

            {media.screen ? (
              <div className="absolute left-3 top-3 flex items-center gap-2 rounded-xl bg-black/55 px-2.5 py-1.5 text-[11px] font-medium text-white backdrop-blur">
                <MonitorUp className="h-3.5 w-3.5" aria-hidden="true" />
                You're presenting
                <button
                  type="button"
                  onClick={media.stopShare}
                  className="ml-1 rounded-md bg-white/15 px-1.5 py-0.5 text-[10.5px] font-semibold transition-colors hover:bg-white/25"
                >
                  Stop
                </button>
              </div>
            ) : null}

            {media.error ? (
              <p className="absolute left-1/2 top-3 w-[80%] -translate-x-1/2 rounded-lg bg-black/60 px-2.5 py-1.5 text-center text-[10.5px] leading-snug text-white/85 backdrop-blur">
                {media.error}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
            {others.map((person) => (
              <button
                key={person.id}
                type="button"
                onClick={() => setPinnedId(person.id)}
                className="text-left"
                aria-label={`Show ${person.name} on the stage`}
              >
                <MeetTile person={person} />
              </button>
            ))}

            {others.length === 0 ? (
              <div className="flex aspect-video flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line bg-canvas/50 px-2 text-center">
                <p className="text-[11px] font-semibold text-ink">Nobody else yet</p>
                <button
                  type="button"
                  onClick={copyInvite}
                  className="text-[10.5px] font-semibold text-brand-violet transition-colors hover:text-brand-blue"
                >
                  Copy the invite link
                </button>
              </div>
            ) : null}
          </div>

          <div className="relative">
            {room.reactions.length ? (
              <div className="pointer-events-none absolute -top-9 left-1/2 flex -translate-x-1/2 gap-1.5">
                {room.reactions.slice(-4).map((reaction) => (
                  <span
                    key={reaction.id}
                    className="animate-in fade-in slide-in-from-bottom-2 rounded-full border border-line bg-surface px-2 py-0.5 text-[14px] shadow-soft"
                  >
                    {reaction.emoji}
                  </span>
                ))}
              </div>
            ) : null}

            <MeetControls
              cameraOn={media.cameraOn}
              micOn={media.micOn}
              onToggleCamera={media.toggleCamera}
              onToggleMic={media.toggleMic}
              cameras={media.devices.cameras}
              mics={media.devices.mics}
              cameraId={media.cameraId}
              micId={media.micId}
              onPickCamera={media.setCameraId}
              onPickMic={media.setMicId}
              sharing={Boolean(media.screen)}
              onShare={media.shareScreen}
              onStopShare={media.stopShare}
              handRaised={handRaised}
              onRaiseHand={() => setHandRaised((raised) => !raised)}
              onReact={room.react}
              onLeave={leave}
            />
          </div>
        </div>

        <aside className="flex w-full shrink-0 flex-col gap-3 xl:min-h-0 xl:w-[312px] 2xl:w-[336px]">
          <ParticipantsPanel people={people} />
          <TranscriberPanel transcriber={transcriber} />
        </aside>
      </div>
    </div>
  );
}
