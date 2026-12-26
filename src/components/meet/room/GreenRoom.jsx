import { Link } from "@tanstack/react-router";
import { ArrowLeft, Loader2, Mic, MicOff, Video, VideoOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLevelMeter } from "@/hooks/useMeetLevels";
import { StreamVideo } from "@/components/meet/room/StreamMedia";
import { durationLabel, initialsFor, tintFor } from "@/components/meet/room/room-utils";

const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-[#a8c7fa] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0f1115]";
const PRIMARY = cn("inline-flex h-12 items-center justify-center rounded-full bg-[#a8c7fa] px-7 text-[15px] font-semibold text-[#062e6f] transition-colors hover:bg-[#c2d7fb]", FOCUS);
const SECONDARY = cn("inline-flex h-12 items-center justify-center rounded-full border border-white/25 px-6 text-[15px] font-medium text-white transition-colors hover:bg-white/10", FOCUS);

function DeviceSelect({ label, items, value, onPick, fallback }) {
  return (
    <label className="block min-w-0 text-[12px] text-white/70">
      {label}
      <select
        value={value}
        onChange={(event) => onPick(event.target.value)}
        disabled={!items.length}
        className={cn("mt-1 block h-10 w-full truncate rounded-xl border border-white/15 bg-[#1f2229] px-3 text-[13px] text-white disabled:opacity-60", FOCUS)}
      >
        {items.some((item) => item.deviceId === value) ? null : <option value={value}>{fallback}</option>}
        {items.map((item, index) => (
          <option key={item.deviceId} value={item.deviceId}>
            {item.label || `${label} ${index + 1}`}
          </option>
        ))}
      </select>
    </label>
  );
}

function RoundToggle({ on, label, onClick, icon: Icon }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={on}
      className={cn(
        "grid h-12 w-12 place-items-center rounded-full transition-colors",
        on ? "border border-white/40 bg-black/50 text-white hover:bg-black/70" : "bg-[#dc362e] text-white hover:bg-[#c02c25]",
        FOCUS
      )}
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}

function whoIsHere(people) {
  if (!people.length) return "No one else is here yet";
  const names = people.slice(0, 3).map((person) => person.name || "Guest");
  const rest = people.length - names.length;
  if (rest) return `${names.join(", ")} and ${rest} more are in the call`;
  if (names.length === 1) return `${names[0]} is in the call`;
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]} are in the call`;
}

export function GreenRoom({ media, name, roomId, people, connected, onJoin }) {
  const meterRef = useLevelMeter(media.monitor, media.micOn);
  const canPickSpeaker = "setSinkId" in HTMLMediaElement.prototype;

  return (
    <main className="flex min-h-[100svh] w-full flex-col bg-[#0f1115] text-white">
      <div className="p-4">
        <Link to="/meet" className={cn("inline-flex items-center gap-2 rounded-full px-3 py-2 text-[13px] text-white/80 hover:bg-white/10", FOCUS)}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Meet
        </Link>
      </div>

      <div className="mx-auto grid w-full max-w-[1120px] flex-1 content-center items-center gap-x-8 gap-y-5 px-4 pb-10 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-x-12">
        <div className="min-w-0">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#1f2229] sm:aspect-video">
            {media.cameraOn ? (
              <StreamVideo stream={media.stream} mirrored />
            ) : (
              <div className="absolute inset-0 grid place-items-center">
                {media.starting ? (
                  <p className="flex items-center gap-2 text-[14px] text-white/80">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Starting your camera
                  </p>
                ) : (
                  <span
                    style={{ backgroundColor: tintFor(name) }}
                    className="grid h-24 w-24 place-items-center rounded-full text-3xl font-semibold"
                  >
                    {initialsFor(name)}
                  </span>
                )}
              </div>
            )}
            <span className="absolute left-3 top-3 max-w-[70%] truncate rounded-lg bg-black/60 px-2.5 py-1 text-[13px] font-medium">
              {name}
            </span>
            <div className="absolute inset-x-0 bottom-4 flex justify-center gap-3">
              <RoundToggle
                on={media.micOn}
                label={media.micOn ? "Turn off microphone" : "Turn on microphone"}
                onClick={media.toggleMic}
                icon={media.micOn ? Mic : MicOff}
              />
              <RoundToggle
                on={media.cameraOn}
                label={media.cameraOn ? "Turn off camera" : "Turn on camera"}
                onClick={media.toggleCamera}
                icon={media.cameraOn ? Video : VideoOff}
              />
            </div>
          </div>

          <div className="mt-3 flex items-center gap-3 text-[12px] text-white/70">
            <span className="shrink-0">{media.micOn ? "Mic level" : "Mic is off"}</span>
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
              <span ref={meterRef} className="block h-full w-0 rounded-full bg-[#7ddc9b] transition-[width] duration-75" />
            </span>
          </div>

          {[media.problems.camera, media.problems.mic].filter(Boolean).map((problem) => (
            <p key={problem} role="status" className="mt-2 text-[13px] text-[#f6aea9]">
              {problem} You can still join.
            </p>
          ))}
        </div>

        <div className="min-w-0 text-center md:row-span-2 md:text-left">
          <h1 className="text-[28px] font-semibold leading-tight">Ready to join?</h1>
          <p className="mt-2 text-[14px] text-white/70">Room {roomId}</p>
          <p className="mt-5 text-[15px] text-white/90" aria-live="polite">
            {connected ? whoIsHere(people) : "Connecting to the room…"}
          </p>
          <button type="button" onClick={onJoin} className={cn(PRIMARY, "mt-6 w-full md:w-auto")}>
            Join now
          </button>
          <p className="mt-4 text-[12px] text-white/60">No one can see or hear you until you join.</p>
        </div>

        <div className="grid min-w-0 gap-3 sm:grid-cols-3">
          <DeviceSelect label="Camera" items={media.devices.cameras} value={media.cameraId} onPick={media.setCameraId} fallback="Default camera" />
          <DeviceSelect label="Microphone" items={media.devices.mics} value={media.micId} onPick={media.setMicId} fallback="Default microphone" />
          {canPickSpeaker ? (
            <DeviceSelect label="Speaker" items={media.devices.speakers} value={media.speakerId} onPick={media.setSpeakerId} fallback="Default speaker" />
          ) : null}
        </div>
      </div>
    </main>
  );
}

export function LeavingScreen() {
  return (
    <main className="grid min-h-[100svh] w-full place-items-center bg-[#0f1115] p-6 text-white">
      <p role="status" className="flex items-center gap-3 text-[15px]">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        Saving your meeting notes
      </p>
    </main>
  );
}

export function LeftScreen({ length, onRejoin }) {
  return (
    <main className="grid min-h-[100svh] w-full place-items-center bg-[#0f1115] p-6 text-center text-white">
      <div>
        <h1 className="text-[30px] font-semibold leading-tight">You left the meeting</h1>
        <p className="mt-3 text-[15px] text-white/70">
          You were in the call for <span className="tabular-nums text-white">{durationLabel(length)}</span>
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={onRejoin} className={SECONDARY}>
            Rejoin
          </button>
          <Link to="/meet" className={PRIMARY}>
            Back to Meet
          </Link>
        </div>
      </div>
    </main>
  );
}
