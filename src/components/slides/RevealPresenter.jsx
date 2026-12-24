import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Clock, MousePointer2, NotebookPen, X } from "lucide-react";
import "reveal.js/dist/reveal.css";
import SlideStage from "@/components/office/SlideStage";
import { Button } from "@/components/ui/button";
import { revealConfig, revealThemeVars } from "@/lib/reveal-deck";
import { cn } from "@/lib/utils";

const clockOf = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

// The show itself: reveal.js holds the stage, the transitions and the progress,
// while the author keeps the timer, the laser, the next slide and their notes.
export default function RevealPresenter({ slides = [], index, onIndex, transition = "fade", title, theme, onClose }) {
  const hostRef = useRef(null);
  const stageRef = useRef(null);
  const deckRef = useRef(null);
  const live = useRef({ index, onIndex });
  live.current = { index, onIndex };

  const [seconds, setSeconds] = useState(0);
  const [laser, setLaser] = useState(false);
  const [dot, setDot] = useState(null);
  const [notes, setNotes] = useState(true);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let alive = true;
    let deck = null;

    (async () => {
      const { default: Reveal } = await import("reveal.js");
      if (!alive) return;

      // The keys are handled here so one press moves exactly one slide.
      deck = new Reveal(hostRef.current, {
        ...revealConfig({ transition }),
        controls: true,
        controlsTutorial: false,
        progress: true,
        slideNumber: "c/t",
      });
      await deck.initialize();
      if (!alive) {
        try {
          deck.destroy();
        } catch {
          // nothing left to clean up
        }
        return;
      }

      deckRef.current = deck;
      deck.slide(live.current.index);
      deck.on("slidechanged", (event) => live.current.onIndex?.(event.indexh));
    })();

    return () => {
      alive = false;
      const instance = deckRef.current;
      deckRef.current = null;
      try {
        instance?.destroy();
      } catch {
        // nothing left to clean up
      }
    };
    // The show starts once per opening; the deck itself does not change mid-show.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const deck = deckRef.current;
    if (deck && deck.getIndices().h !== index) deck.slide(index);
  }, [index]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight" || event.key === " " || event.key === "PageDown") {
        onIndex(Math.min(slides.length - 1, index + 1));
      }
      if (event.key === "ArrowLeft" || event.key === "PageUp") onIndex(Math.max(0, index - 1));
      if (event.key.toLowerCase() === "l") setLaser((value) => !value);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, slides.length, onIndex, onClose]);

  const slide = slides[index] || slides[0];
  const next = slides[index + 1];

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-black text-white">
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <span className="truncate text-xs font-medium opacity-70">{title}</span>
        <div className="flex items-center gap-1.5">
          <span className="flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-[11px] font-semibold tabular-nums">
            <Clock className="h-3 w-3" aria-hidden="true" />
            {clockOf(seconds)}
          </span>
          <span className="rounded-md bg-white/10 px-2 py-1 text-[11px] font-semibold">
            {index + 1} / {slides.length}
          </span>
          <button
            type="button"
            onClick={() => setNotes((open) => !open)}
            aria-pressed={notes}
            aria-label="Speaker notes"
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-md transition-colors",
              notes ? "bg-white/20" : "hover:bg-white/10"
            )}
          >
            <NotebookPen className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setLaser((value) => !value)}
            aria-pressed={laser}
            aria-label="Laser pointer"
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-md transition-colors",
              laser ? "bg-rose-500 text-white" : "hover:bg-white/10"
            )}
          >
            <MousePointer2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Exit presentation"
            className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-white/10"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className={cn("grid min-h-0 flex-1 gap-3 px-3 pb-2", notes && "lg:grid-cols-[1fr_300px]")}>
        <div
          ref={stageRef}
          onMouseMove={(event) => {
            if (!laser || !stageRef.current) return;
            const box = stageRef.current.getBoundingClientRect();
            setDot({
              x: ((event.clientX - box.left) / box.width) * 100,
              y: ((event.clientY - box.top) / box.height) * 100,
            });
          }}
          onMouseLeave={() => setDot(null)}
          className="relative flex min-h-0 items-center justify-center overflow-hidden"
        >
          <div
            className="relative aspect-video max-h-full w-full overflow-hidden rounded-lg shadow-2xl"
            style={revealThemeVars(theme)}
          >
            <div ref={hostRef} className="reveal h-full w-full">
              <div className="slides">
                {slides.map((item, i) => (
                  <section key={i}>
                    <div className="slide-surface">
                      <SlideStage slide={item} scale={1} theme={theme} />
                    </div>
                  </section>
                ))}
              </div>
            </div>
          </div>
          {laser && dot && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500 ring-2 ring-rose-300/60"
              style={{ left: `${dot.x}%`, top: `${dot.y}%` }}
            />
          )}
        </div>

        {notes && (
          <div className="flex min-h-0 max-h-[35vh] flex-col gap-2 overflow-y-auto lg:max-h-none">
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide opacity-60">Up next</p>
              {next ? (
                <div className="aspect-video w-full overflow-hidden rounded-md border border-white/15">
                  <SlideStage slide={next} scale={0.5} theme={theme} />
                </div>
              ) : (
                <p className="rounded-md border border-dashed border-white/20 px-3 py-6 text-center text-[11px] opacity-60">
                  Last slide
                </p>
              )}
            </div>

            <div className="flex-1">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide opacity-60">Speaker notes</p>
              <p className="whitespace-pre-wrap rounded-md bg-white/5 p-2.5 text-[12px] leading-relaxed">
                {String(slide?.notes || "").trim() || "No notes on this slide."}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-center gap-3 pb-3">
        <Button
          variant="outline"
          onClick={() => onIndex(Math.max(0, index - 1))}
          className="h-10 rounded-xl border-white/30 bg-white/10 text-white hover:bg-white/20"
        >
          <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
          Previous
        </Button>
        <Button
          onClick={() => onIndex(Math.min(slides.length - 1, index + 1))}
          className="h-10 rounded-xl bg-white text-black hover:bg-white/90"
        >
          Next
          <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}