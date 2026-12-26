import { useState } from "react";
import { Hand, Mic, MicOff, Pin, PinOff, Search, UserPlus, Video, VideoOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { initialsFor, tintFor } from "@/components/meet/room/room-utils";

const QUALITY = {
  good: { label: "Good connection", tone: "bg-[#12805c]" },
  fair: { label: "Fair connection", tone: "bg-[#b7791f]" },
  poor: { label: "Poor connection", tone: "bg-[#c0362c]" },
};

const ICON_BUTTON =
  "grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-muted outline-none transition-colors hover:bg-canvas hover:text-ink focus-visible:ring-2 focus-visible:ring-primary";

function PersonRow({ person, peer, pinned, onPin, onMute }) {
  const quality = QUALITY[peer?.quality];
  const status = person.self ? "You" : peer?.state === "connected" ? quality?.label || "Connected" : "Connecting…";
  return (
    <li className="flex items-center gap-2.5 py-1.5">
      <span
        aria-hidden="true"
        style={{ backgroundColor: tintFor(person.name) }}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[12px] font-semibold text-white"
      >
        {initialsFor(person.name)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-[13.5px] font-medium text-ink">
          <span className="truncate">{person.name}</span>
          {person.handAt ? <Hand className="h-3.5 w-3.5 shrink-0 text-[#b7791f]" aria-label="Hand raised" /> : null}
        </p>
        <p className="flex items-center gap-1.5 text-[11.5px] text-ink-muted">
          {quality ? <span className={cn("h-1.5 w-1.5 rounded-full", quality.tone)} aria-hidden="true" /> : null}
          <span className="truncate">{status}</span>
        </p>
      </div>
      {person.cameraOn ? (
        <Video className="h-4 w-4 shrink-0 text-ink-muted" aria-label="Camera on" />
      ) : (
        <VideoOff className="h-4 w-4 shrink-0 text-ink-muted" aria-label="Camera off" />
      )}
      {person.micOn && !person.self ? (
        <button type="button" onClick={() => onMute(person)} aria-label={`Mute ${person.name}`} title={`Mute ${person.name}`} className={ICON_BUTTON}>
          <Mic className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : (
        <span className="grid h-9 w-9 shrink-0 place-items-center text-ink-muted">
          {person.micOn ? (
            <Mic className="h-4 w-4" aria-label="Microphone on" />
          ) : (
            <MicOff className="h-4 w-4 text-[#c0362c]" aria-label="Microphone off" />
          )}
        </span>
      )}
      <button
        type="button"
        onClick={() => onPin(person.id)}
        aria-pressed={pinned}
        aria-label={pinned ? `Unpin ${person.name}` : `Pin ${person.name}`}
        title={pinned ? "Unpin" : "Pin"}
        className={ICON_BUTTON}
      >
        {pinned ? <PinOff className="h-4 w-4" aria-hidden="true" /> : <Pin className="h-4 w-4" aria-hidden="true" />}
      </button>
    </li>
  );
}

// Everyone in the call: raised hands first, in the order they went up.
export default function ParticipantsPanel({ people, peers, pinnedId, onPin, onMute, onInvite }) {
  const [query, setQuery] = useState("");
  const wanted = query.trim().toLowerCase();
  const matches = people.filter((person) => person.name.toLowerCase().includes(wanted));
  const raised = matches.filter((person) => person.handAt).sort((a, b) => a.handAt - b.handAt);
  const rest = matches.filter((person) => !person.handAt);

  const list = (group) => (
    <ul>
      {group.map((person) => (
        <PersonRow
          key={person.id}
          person={person}
          peer={peers[person.id]}
          pinned={pinnedId === person.id}
          onPin={onPin}
          onMute={onMute}
        />
      ))}
    </ul>
  );

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
      <button
        type="button"
        onClick={onInvite}
        className="mb-3 flex h-10 w-full items-center justify-center gap-2 rounded-full border border-line text-[13px] font-semibold text-primary outline-none transition-colors hover:bg-canvas focus-visible:ring-2 focus-visible:ring-primary"
      >
        <UserPlus className="h-4 w-4" aria-hidden="true" />
        Copy invite link
      </button>
      <label className="relative mb-4 block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Search people"
          placeholder="Search people"
          className="h-10 w-full rounded-xl border border-line bg-canvas pl-9 pr-3 text-[13.5px] text-ink outline-none placeholder:text-ink-muted focus-visible:ring-2 focus-visible:ring-primary"
        />
      </label>
      {raised.length ? (
        <section className="mb-4">
          <h3 className="mb-1 text-[12px] font-semibold text-ink-muted">Raised hands ({raised.length})</h3>
          {list(raised)}
        </section>
      ) : null}
      {rest.length ? (
        <section>
          <h3 className="mb-1 text-[12px] font-semibold text-ink-muted">In the call ({rest.length})</h3>
          {list(rest)}
        </section>
      ) : null}
      {matches.length ? null : <p className="py-6 text-center text-[13px] text-ink-muted">No one matches that name.</p>}
    </div>
  );
}
