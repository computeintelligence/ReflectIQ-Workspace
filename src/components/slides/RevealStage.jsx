import { useEffect, useRef } from "react";
import "reveal.js/dist/reveal.css";
import SlideStage from "@/components/office/SlideStage";
import { revealConfig, revealThemeVars, revealTransition } from "@/lib/reveal-deck";
import { cn } from "@/lib/utils";

// The editing canvas, driven by reveal.js. The engine holds the whole deck and
// the author edits one slide at a time; the rail moves the engine, and the
// engine's own navigation moves the rail back.
export default function RevealStage({ slides, index, theme, transition, onIndex, className }) {
  const hostRef = useRef(null);
  const deckRef = useRef(null);
  const live = useRef({ index, transition, onIndex });
  live.current = { index, transition, onIndex };

  useEffect(() => {
    let alive = true;
    let deck = null;
    let stopObserver = () => {};

    (async () => {
      const { default: Reveal } = await import("reveal.js");
      if (!alive) return;

      deck = new Reveal(hostRef.current, revealConfig({ transition: live.current.transition }));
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
      deck.on("slidechanged", (event) => {
        if (event.indexh !== live.current.index) live.current.onIndex?.(event.indexh);
      });

      // The engine fits the slide to the space it is given, so a resize of the
      // canvas (a rail collapsing, a window narrowing) re-fits it.
      const observer = new ResizeObserver(() => deck.layout());
      observer.observe(hostRef.current);
      stopObserver = () => observer.disconnect();
    })();

    return () => {
      alive = false;
      stopObserver();
      const current = deckRef.current;
      deckRef.current = null;
      try {
        current?.destroy();
      } catch {
        // nothing left to clean up
      }
    };
    // The engine starts once; slides, index and theme flow in through the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    deckRef.current?.configure({ transition: revealTransition(transition) });
  }, [transition]);

  // A slide was added, duplicated or deleted: the engine re-reads the sections.
  useEffect(() => {
    deckRef.current?.sync();
  }, [slides.length]);

  useEffect(() => {
    const deck = deckRef.current;
    if (deck && deck.getIndices().h !== index) deck.slide(index);
  }, [index]);

  return (
    <div
      className={cn("relative overflow-hidden rounded-2xl border border-line shadow-soft", className)}
      style={revealThemeVars(theme)}
    >
      <div ref={hostRef} className="reveal h-full w-full">
        <div className="slides">
          {slides.map((slide, i) => (
            <section key={i}>
              <div className="slide-surface">
                <SlideStage slide={slide} scale={1} theme={theme} />
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}