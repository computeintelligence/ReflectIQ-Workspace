import { Hand, MicOff, Pin, PinOff, SignalLow, SignalMedium } from "lucide-react";
import { cn } from "@/lib/utils";
import { StreamVideo } from "@/components/meet/room/StreamMedia";
import { initialsFor, tintFor } from "@/components/meet/room/room-utils";

function TileButton({ label, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid h-8 w-8 place-items-center rounded-full bg-black/60 text-white outline-none transition-colors hover:bg-black/80 focus-visible:ring-2 focus-visible:ring-white"
    >
      {children}
    </button>
  );
}

// One face in the call: a live camera, or the avatar that stands in for it.
export default function MeetTile({
  person,
  stream,
  state,
  quality,
  speaking,
  pinned,
  onPin,
  onMute,
  compact,
  className,
  style,
}) {
  const showVideo = Boolean(stream && person.cameraOn);
  const connecting = !person.self && state !== "connected";
  const weak = !connecting && (quality === "poor" || quality === "fair");

  return (
    <div
      style={style}
      className={cn("group relative overflow-hidden rounded-2xl bg-[#1f2229] text-white", className)}
    >
      {showVideo ? (
        <StreamVideo stream={stream} mirrored={person.self} />
      ) : (
        <div className="absolute inset-0 grid place-items-center">
          <span
            style={{ backgroundColor: tintFor(person.name) }}
            className={cn(
              "grid place-items-center rounded-full font-semibold",
              compact ? "h-11 w-11 text-sm" : "h-20 w-20 text-2xl sm:h-24 sm:w-24 sm:text-3xl"
            )}
          >
            {initialsFor(person.name)}
          </span>
        </div>
      )}

      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 rounded-2xl border-[3px] transition-colors duration-150",
          speaking ? "border-[#7da2ff]" : "border-transparent"
        )}
      />

      <div className="absolute right-2 top-2 flex items-center gap-1.5">
        {onMute && person.micOn ? (
          <span className="opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
            <TileButton label={`Mute ${person.name}`} onClick={() => onMute(person)}>
              <MicOff className="h-4 w-4" aria-hidden="true" />
            </TileButton>
          </span>
        ) : null}
        {onPin ? (
          <span
            className={cn(
              "transition-opacity",
              !pinned && "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
            )}
          >
            <TileButton label={pinned ? `Unpin ${person.name}` : `Pin ${person.name}`} onClick={() => onPin(person.id)}>
              {pinned ? <PinOff className="h-4 w-4" aria-hidden="true" /> : <Pin className="h-4 w-4" aria-hidden="true" />}
            </TileButton>
          </span>
        ) : null}
      </div>

      {person.handAt ? (
        <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-[#fdd663] px-2 py-1 text-[11px] font-semibold text-[#202124]">
          <Hand className="h-3.5 w-3.5" aria-hidden="true" />
          <span className={cn(compact && "sr-only")}>Hand raised</span>
        </span>
      ) : null}

      <div className="absolute bottom-2 left-2 flex max-w-[calc(100%-16px)] items-center gap-1.5 rounded-lg bg-black/60 px-2 py-1 text-[12px] font-medium">
        {person.micOn ? null : <MicOff className="h-3.5 w-3.5 shrink-0 text-[#f6aea9]" aria-label="Microphone off" />}
        <span className="truncate">{person.self ? "You" : person.name}</span>
        {connecting ? <span className="shrink-0 text-white/70">Connecting…</span> : null}
        {weak ? (
          quality === "poor" ? (
            <SignalLow className="h-3.5 w-3.5 shrink-0 text-[#f28b82]" aria-label="Poor connection" />
          ) : (
            <SignalMedium className="h-3.5 w-3.5 shrink-0 text-[#fdd663]" aria-label="Fair connection" />
          )
        ) : null}
      </div>
    </div>
  );
}
