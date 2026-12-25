import { useState } from "react";
import { Mic, MicOff, Video, VideoOff } from "lucide-react";
import MeetTile from "@/components/meet/MeetTile";

function initialsFor(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean).slice(0, 2);
  if (!parts.length) return "G";
  return parts.map((part) => part[0]).join("").toUpperCase();
}

// Who is in the call, and whether each of them is on camera and unmuted. The
// other people's cameras sit here, beside the stage, so the speaker stays large.
export default function ParticipantsPanel({ people, others = [], onPin, onInvite }) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? people : people.slice(0, 5);

  return (
    <section className="flex shrink-0 flex-col rounded-2xl border border-line bg-surface shadow-soft">
      <header className="flex items-center justify-between gap-2 px-3.5 pb-2 pt-3">
        <h2 className="text-[13px] font-semibold text-ink">Participant ({people.length})</h2>
        {people.length > 5 ? (
          <button
            type="button"
            onClick={() => setShowAll((open) => !open)}
            className="text-[11px] font-semibold text-brand-violet transition-colors hover:text-brand-blue"
          >
            {showAll ? "Show less" : "View all"}
          </button>
        ) : null}
      </header>

      {others.length ? (
        <div className="grid grid-cols-2 gap-2 px-2 pb-2.5">
          {others.map((person) => (
            <button
              key={person.id}
              type="button"
              onClick={() => onPin?.(person.id)}
              className="text-left"
              aria-label={`Show ${person.name} on the stage`}
            >
              <MeetTile person={person} />
            </button>
          ))}
        </div>
      ) : (
        <p className="px-3.5 pb-2.5 text-[11.5px] leading-relaxed text-ink-muted">
          Nobody else yet.{" "}
          <button
            type="button"
            onClick={onInvite}
            className="font-semibold text-brand-violet transition-colors hover:text-brand-blue"
          >
            Copy the invite link
          </button>
        </p>
      )}

      <ul className="space-y-0.5 px-1.5 pb-2">
        {visible.map((person) => (
          <li key={person.id} className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 hover:bg-canvas/70">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-violet to-brand-blue text-[11px] font-semibold text-white">
              {initialsFor(person.name)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12.5px] font-medium leading-tight text-ink">
                {person.name}
                {person.self ? <span className="text-ink-muted"> (You)</span> : null}
              </span>
              {person.handRaised ? (
                <span className="block text-[10.5px] leading-tight text-brand-violet">Hand raised</span>
              ) : null}
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              {person.cameraOn ? (
                <Video className="h-3.5 w-3.5 text-ink-muted" aria-label="Camera on" />
              ) : (
                <VideoOff className="h-3.5 w-3.5 text-[#D92D20]" aria-label="Camera off" />
              )}
              {person.micOn ? (
                <Mic className="h-3.5 w-3.5 text-ink-muted" aria-label="Microphone on" />
              ) : (
                <MicOff className="h-3.5 w-3.5 text-[#D92D20]" aria-label="Microphone off" />
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
