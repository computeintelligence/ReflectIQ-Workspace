import { Hand, Mic, MicOff, Pin } from "lucide-react";
import { cn } from "@/lib/utils";

function initialsFor(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean).slice(0, 2);
  if (!parts.length) return "G";
  return parts.map((part) => part[0]).join("").toUpperCase();
}

// One face in the call: a live camera, a shared screen, or the brand-tinted
// avatar that stands in while the camera is off.
export default function MeetTile({ person, stream, screen, size = "thumb", pinned, onPin, caption }) {
  const stage = size === "stage";
  const video = screen || stream;
  const showVideo = Boolean(video && (screen || person?.cameraOn));

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-[#0B1220]",
        stage ? "min-h-0 flex-1 rounded-2xl border-2" : "aspect-video rounded-xl border-2",
        pinned ? "border-brand-violet" : "border-brand-violet/30"
      )}
    >
      {showVideo ? (
        <video
          ref={(node) => {
            if (node && node.srcObject !== video) node.srcObject = video;
          }}
          autoPlay
          playsInline
          muted
          className={cn(
            "h-full w-full",
            screen ? "bg-black object-contain" : cn("object-cover", person?.self && "scale-x-[-1]")
          )}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#241f45] via-[#1b1830] to-[#0f172a]">
          <span
            className={cn(
              "grid place-items-center rounded-full bg-gradient-to-br from-brand-violet to-brand-blue font-semibold text-white ring-2 ring-white/20",
              stage ? "h-20 w-20 text-2xl" : "h-11 w-11 text-sm"
            )}
          >
            {initialsFor(person?.name)}
          </span>
          {stage ? (
            <p className="text-[11px] text-white/60">
              {caption || (person?.cameraOn ? "Starting your camera…" : "Your camera is off")}
            </p>
          ) : null}
        </div>
      )}

      <span
        className={cn(
          "absolute bottom-2 left-2 flex items-center gap-1.5 rounded-lg bg-black/55 font-medium text-white backdrop-blur",
          stage ? "px-2.5 py-1 text-[12px]" : "px-1.5 py-0.5 text-[10.5px]"
        )}
      >
        {person?.handRaised ? <Hand className="h-3 w-3" aria-hidden="true" /> : null}
        {person?.name}
        {person?.self ? <span className="text-white/60">(You)</span> : null}
      </span>

      <span className="absolute bottom-2 right-2 flex items-center gap-1">
        {person?.micOn ? (
          <span className="grid h-6 w-6 place-items-center rounded-md bg-black/45 text-white/85 backdrop-blur">
            <Mic className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        ) : (
          <span className="grid h-6 w-6 place-items-center rounded-md bg-[#F04438]/90 text-white">
            <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        )}
        {stage && onPin ? (
          <button
            type="button"
            onClick={onPin}
            aria-label={pinned ? "Unpin this view" : "Pin this view"}
            title={pinned ? "Unpin this view" : "Pin this view"}
            className="grid h-6 w-6 place-items-center rounded-md bg-black/45 text-white/85 backdrop-blur transition-colors hover:bg-black/65"
          >
            <Pin className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </span>
    </div>
  );
}
