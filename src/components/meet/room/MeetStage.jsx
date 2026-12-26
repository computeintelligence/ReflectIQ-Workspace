import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import MeetTile from "@/components/meet/MeetTile";
import { StreamVideo } from "@/components/meet/room/StreamMedia";
import { bestGrid } from "@/components/meet/room/room-utils";

const PAGE_SIZE = 16;
const GAP = 10;

function useBox() {
  const ref = useRef(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setBox({ width, height });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, box];
}

function PageButton({ label, disabled, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-8 w-8 place-items-center rounded-full outline-none transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function Gallery({ people, box, tileProps }) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(people.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const shown = people.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const grid = bestGrid(shown.length, box.width, box.height, GAP);
  const alone = people.length === 1;

  return (
    <div className="flex h-full w-full flex-wrap content-center justify-center" style={{ gap: GAP }}>
      {shown.map((person) => (
        <MeetTile
          key={person.id}
          {...tileProps(person)}
          compact={grid.width < 240}
          style={alone ? { width: "100%", height: "100%" } : { width: grid.width, height: grid.height }}
        />
      ))}
      {pages > 1 ? (
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/75 px-1.5 py-1 text-[12px] text-white">
          <PageButton label="Previous page" disabled={current === 0} onClick={() => setPage(current - 1)}>
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </PageButton>
          <span className="tabular-nums">
            {current + 1} of {pages}
          </span>
          <PageButton label="Next page" disabled={current === pages - 1} onClick={() => setPage(current + 1)}>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </PageButton>
        </div>
      ) : null}
    </div>
  );
}

function Focus({ main, strip, side, tileProps }) {
  return (
    <div className={cn("flex h-full w-full gap-2.5", side ? "flex-row" : "flex-col-reverse")}>
      <div className="relative min-h-0 min-w-0 flex-1">{main}</div>
      {strip.length ? (
        <div
          className={cn(
            "flex shrink-0 gap-2.5",
            side ? "w-[200px] flex-col overflow-y-auto" : "h-[92px] overflow-x-auto sm:h-[112px]"
          )}
        >
          {strip.map((person) => (
            <MeetTile
              key={person.id}
              {...tileProps(person)}
              compact
              className={cn("aspect-video shrink-0", side ? "w-full" : "h-full")}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function SharedScreen({ person, stream, onStop }) {
  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-black">
      <StreamVideo stream={stream} contain />
      <div className="absolute bottom-2 left-2 flex max-w-[calc(100%-16px)] items-center gap-2 rounded-lg bg-black/70 px-2.5 py-1 text-[12px] font-medium text-white">
        <span className="truncate">{person.self ? "You are presenting" : `${person.name} is presenting`}</span>
        {person.self ? (
          <button
            type="button"
            onClick={onStop}
            className="shrink-0 rounded-md bg-white/20 px-2 py-0.5 outline-none hover:bg-white/30 focus-visible:ring-2 focus-visible:ring-white"
          >
            Stop
          </button>
        ) : null}
      </div>
    </div>
  );
}

// Arranges everyone. A shared screen always takes the stage unless someone has
// been pinned; otherwise the chosen layout decides.
export default function MeetStage({ people, layout, presenter, pinnedId, activeId, tileProps, onStopShare }) {
  const [ref, box] = useBox();
  const others = people.filter((person) => !person.self);
  const self = people.find((person) => person.self);
  const pinned = people.find((person) => person.id === pinnedId);
  const speaker = pinned || others.find((person) => person.id === activeId) || others[0] || self;
  const roomy = box.width >= 760;

  let content = null;
  if (box.width && box.height) {
    if (presenter && !pinned) {
      content = (
        <Focus
          main={<SharedScreen person={presenter.person} stream={presenter.stream} onStop={onStopShare} />}
          strip={people}
          side={roomy}
          tileProps={tileProps}
        />
      );
    } else if (pinned || layout === "speaker" || layout === "sidebar" || (layout === "auto" && people.length > PAGE_SIZE)) {
      content = (
        <Focus
          main={<MeetTile {...tileProps(speaker)} className="h-full w-full" />}
          strip={people.filter((person) => person.id !== speaker.id)}
          side={layout === "sidebar" && box.width >= 520}
          tileProps={tileProps}
        />
      );
    } else if (layout === "auto" && others.length === 1) {
      content = (
        <>
          <MeetTile {...tileProps(others[0])} className="h-full w-full" />
          <MeetTile
            {...tileProps(self)}
            compact
            className="absolute bottom-3 right-3 aspect-video w-[132px] shadow-lg ring-1 ring-white/20 sm:w-[200px]"
          />
        </>
      );
    } else {
      content = <Gallery people={people} box={box} tileProps={tileProps} />;
    }
  }

  return (
    <div ref={ref} className="relative h-full w-full overflow-hidden">
      {content}
    </div>
  );
}
