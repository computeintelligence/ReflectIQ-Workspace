import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Eraser, Maximize, MousePointer2, NotebookPen, PenLine, X } from "lucide-react";
import SlideView, { ScaledSlide } from "@/components/slides/SlideView";
import { sceneOf } from "@/lib/deck/model";
import { playTransition } from "@/lib/deck/transitions";
import { playStep, stepsOf } from "@/lib/deck/animations";
import { cn } from "@/lib/utils";

const nodeIn = (host, id) => host?.querySelector(`[data-el="${CSS.escape(id)}"]`);

// Elements that carry on from one slide to the next, for the Morph transition:
// copies of the same object first, then the same kind of placeholder.
function pairsOf(deck, from, to, prev, next) {
  const before = sceneOf(deck, from).elements;
  const used = new Set();
  return sceneOf(deck, to).elements.flatMap((b) => {
    const key = b.morph || b.id;
    const a = before.find((el) => !used.has(el.id) && (el.morph || el.id) === key) || before.find((el) => !used.has(el.id) && b.ph && el.ph === b.ph);
    const nodes = a && { from: nodeIn(prev, a.id), to: nodeIn(next, b.id) };
    if (!nodes?.from || !nodes.to) return [];
    used.add(a.id);
    return [{ ...nodes, a, b }];
  });
}

export function TransitionStage({ deck, urls, from, to, transition, width, onDone, hostRef }) {
  const stage = useRef(null);
  const prev = useRef(null);
  const next = useRef(null);
  const done = useRef(onDone);
  done.current = onDone;
  const { w, h } = deck.size;
  const slide = to && deck.slides[to.index];
  const before = from && deck.slides[from.index];
  useLayoutEffect(() => {
    const pairs = transition?.type === "morph" && before && slide ? pairsOf(deck, before, slide, prev.current, next.current) : [];
    return playTransition({ stage: stage.current, prev: prev.current, next: next.current, transition: before ? transition : null, size: deck.size, pairs, onDone: () => done.current?.() });
    // One run per change of slide.
  }, [to.run]);
  return (
    <div className="relative shrink-0 overflow-hidden bg-black" style={{ width, height: (h * width) / w }}>
      <div ref={stage} className="absolute left-0 top-0" style={{ width: w, height: h, transform: `scale(${width / w})`, transformOrigin: "0 0" }}>
        {before && <div key={`p${from.run}`} ref={prev} className="absolute inset-0"><SlideView deck={deck} slide={before} index={from.index} urls={urls} /></div>}
        <div key={`n${to.run}`} ref={(node) => { next.current = node; if (hostRef) hostRef.current = node; }} className="absolute inset-0"><SlideView deck={deck} slide={slide} index={to.index} urls={urls} /></div>
      </div>
    </div>
  );
}

const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

const Tool = ({ icon: Icon, label, on, ...rest }) => <button type="button" aria-label={label} title={label} aria-pressed={on} className={cn("flex h-9 w-9 items-center justify-center rounded-md outline-none hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white disabled:opacity-30", on && "bg-white/25")} {...rest}><Icon className="h-[18px] w-[18px]" aria-hidden="true" /></button>;

// The show: transitions, click-by-click animations, timed advance, laser, pen,
// and — for the speaker — notes, the next slide and a clock.
export default function Presenter({ deck, urls, start = 0, notes: startNotes = false, title, onClose, embedded }) {
  const order = useMemo(() => deck.slides.map((slide, index) => ({ slide, index })).filter(({ slide }, i) => !slide.hidden || i === start), [deck.slides, start]);
  const [show, setShow] = useState(() => ({ at: Math.max(0, order.findIndex((item) => item.index === start)), from: null, run: 0 }));
  const [step, setStep] = useState(0);
  const [ended, setEnded] = useState(false);
  const [notes, setNotes] = useState(startNotes);
  const [tool, setTool] = useState("");
  const [black, setBlack] = useState(false);
  const [dot, setDot] = useState(null);
  const [ink, setInk] = useState([]);
  const [seconds, setSeconds] = useState(0);
  const [area, setArea] = useState([0, 0]);
  const root = useRef(null);
  const wrap = useRef(null);
  const host = useRef(null);
  const busy = useRef(false);
  const auto = useRef(0);
  const closing = useRef(onClose);
  closing.current = onClose;
  const now = order[show.at];
  const plan = useMemo(() => stepsOf(now.slide), [now.slide]);
  const width = Math.max(0, Math.min(area[0], (area[1] * deck.size.w) / deck.size.h));

  useEffect(() => { const timer = setInterval(() => setSeconds((value) => value + 1), 1000); return () => clearInterval(timer); }, []);
  useLayoutEffect(() => {
    const watch = new ResizeObserver(([entry]) => setArea([entry.contentRect.width, entry.contentRect.height]));
    watch.observe(wrap.current);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (embedded) return undefined;
    root.current.focus();
    root.current.requestFullscreen?.().catch(() => {});
    const left = () => { if (!document.fullscreenElement) closing.current?.(); };
    document.addEventListener("fullscreenchange", left);
    return () => { document.removeEventListener("fullscreenchange", left); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  }, [embedded]);

  const go = useCallback((at, back) => {
    if (at < 0 || at >= order.length) return;
    clearTimeout(auto.current);
    busy.current = !back;
    setEnded(false);
    setInk([]);
    setStep(0);
    setShow((old) => ({ at, from: back ? null : { index: order[old.at].index, run: old.run }, run: old.run + 1, back }));
  }, [order]);

  // Things that animate in wait out of sight until their turn.
  useLayoutEffect(() => {
    if (!host.current || !width || show.back) return;
    const seen = new Set();
    (now.slide.animations || []).forEach((item) => { if (seen.has(item.el)) return; seen.add(item.el); const node = nodeIn(host.current, item.el); if (node && item.kind === "in") node.style.visibility = "hidden"; });
  }, [show.run, show.back, now.slide, Boolean(width)]);

  const forward = useCallback(() => {
    if (ended) { closing.current?.(); return; }
    if (busy.current) return;
    if (!show.back && step < plan.steps.length) { playStep(plan.steps[step], (id) => nodeIn(host.current, id)); setStep(step + 1); return; }
    if (show.at < order.length - 1) go(show.at + 1);
    else if (!embedded) setEnded(true);
  }, [ended, show, step, plan, order.length, go, embedded]);
  const back = useCallback(() => { if (ended) setEnded(false); else if (step) go(show.at, true); else go(show.at - 1, true); }, [ended, step, show.at, go]);

  const [ready, setReady] = useState(-1);
  const arrived = () => { busy.current = false; if (!show.back) playStep(plan.auto, (id) => nodeIn(host.current, id)); setReady(show.run); };
  useEffect(() => {
    const timing = now.slide.transition;
    if (!timing?.auto || ready !== show.run || ended) return undefined;
    auto.current = setTimeout(forward, Math.max(0.2, Number(timing.delay) || 0) * 1000);
    return () => clearTimeout(auto.current);
  }, [now.slide, ready, show.run, ended, step]);

  useEffect(() => {
    const press = (event) => {
      const key = event.key;
      if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter", "n"].includes(key)) { if ((key === " " || key === "Enter") && event.target.closest?.("button,a")) return; event.preventDefault(); forward(); }
      else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace", "p"].includes(key)) { event.preventDefault(); back(); }
      else if (key === "Home") go(0, true);
      else if (key === "End") go(order.length - 1, true);
      else if (key === "Escape" && !embedded) { event.preventDefault(); closing.current?.(); }
      else if (key === "b" || key === ".") setBlack((on) => !on);
      else if (key === "l") setTool((on) => (on === "laser" ? "" : "laser"));
      else if (key === "d") setTool((on) => (on === "pen" ? "" : "pen"));
      event.stopPropagation();
    };
    window.addEventListener("keydown", press, true);
    return () => window.removeEventListener("keydown", press, true);
  }, [forward, back, go, order.length, embedded]);

  const spot = (event) => { const box = event.currentTarget.getBoundingClientRect(); return [((event.clientX - box.left) / box.width) * deck.size.w, ((event.clientY - box.top) / box.height) * deck.size.h]; };
  const press = (event) => {
    if (tool === "pen") return;
    const link = event.target.closest?.("a")?.getAttribute("href") || event.target.closest?.("[data-link]")?.getAttribute("data-link");
    if (link) {
      event.preventDefault();
      const slide = /^#slide=(\d+)$/.exec(link);
      if (slide) { const at = order.findIndex((item) => item.index === Number(slide[1]) - 1); if (at >= 0) go(at); } else window.open(link, "_blank", "noopener,noreferrer");
      return;
    }
    if (ended || now.slide.transition?.onClick !== false || step < plan.steps.length) forward();
  };
  const upcoming = order[show.at + 1];

  return (
    <div ref={root} tabIndex={-1} role="dialog" aria-label={`Presenting ${title}`} className={cn("flex flex-col bg-black text-white outline-none", embedded ? "h-dvh w-full" : "fixed inset-0 z-[80]")}>
      <div className="flex min-h-0 flex-1">
        <div ref={wrap} className="flex min-w-0 flex-1 items-center justify-center overflow-hidden">
          {width > 0 && (
            <div className={cn("relative", tool === "laser" && "cursor-none", tool === "pen" && "cursor-crosshair touch-none")} onClick={press}
              onPointerDown={(event) => { if (tool === "pen") { event.currentTarget.setPointerCapture(event.pointerId); setInk((lines) => [...lines, [spot(event)]]); } }}
              onPointerMove={(event) => { if (tool === "laser") setDot(spot(event)); else if (tool === "pen" && event.buttons) { const at = spot(event); setInk((lines) => (lines.length ? [...lines.slice(0, -1), [...lines[lines.length - 1], at]] : lines)); } }}
              onPointerLeave={() => setDot(null)}>
              <TransitionStage deck={deck} urls={urls} from={show.from} to={{ index: now.index, run: show.run }} transition={now.slide.transition} width={width} hostRef={host} onDone={arrived} />
              <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${deck.size.w} ${deck.size.h}`} aria-hidden="true">
                {ink.map((line, i) => <polyline key={i} points={line.map((point) => point.join(",")).join(" ")} fill="none" stroke="#ff3b30" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />)}
                {tool === "laser" && dot && <circle cx={dot[0]} cy={dot[1]} r="9" fill="#ff2d2d" stroke="#ff9a9a" strokeWidth="5" strokeOpacity=".6" />}
              </svg>
              {(black || ended) && <div className="absolute inset-0 flex items-center justify-center bg-black text-sm text-white/80">{ended ? "End of the show. Click to exit." : ""}</div>}
            </div>
          )}
        </div>
        {notes && (
          <aside className="flex w-[300px] shrink-0 flex-col gap-3 overflow-y-auto border-l border-white/15 bg-[#17181b] p-3 text-sm">
            <p className="text-2xl font-semibold tabular-nums">{clock(seconds)}</p>
            <div><p className="mb-1 text-xs text-white/70">Next</p>{upcoming ? <ScaledSlide deck={deck} slide={upcoming.slide} index={upcoming.index} urls={urls} width={276} className="rounded" /> : <p className="rounded border border-dashed border-white/25 p-5 text-center text-xs text-white/70">Last slide</p>}</div>
            <div><p className="mb-1 text-xs text-white/70">Notes</p><p className="whitespace-pre-wrap text-[15px] leading-relaxed">{now.slide.notes || "No notes on this slide."}</p></div>
          </aside>
        )}
      </div>
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 bg-[#17181b] px-3 text-xs">
        <span className="min-w-0 truncate text-white/75">{title}</span>
        <span className="flex items-center gap-0.5">
          <Tool icon={ChevronLeft} label="Previous" disabled={!show.at && !step} onClick={back} />
          <span className="min-w-14 text-center tabular-nums" aria-live="polite">{show.at + 1} / {order.length}</span>
          <Tool icon={ChevronRight} label="Next" onClick={forward} disabled={embedded && show.at === order.length - 1 && step >= plan.steps.length} />
          <Tool icon={MousePointer2} label="Laser pointer (L)" on={tool === "laser"} onClick={() => setTool(tool === "laser" ? "" : "laser")} />
          <Tool icon={PenLine} label="Draw on slide (D)" on={tool === "pen"} onClick={() => setTool(tool === "pen" ? "" : "pen")} />
          {ink.length > 0 && <Tool icon={Eraser} label="Clear drawing" onClick={() => setInk([])} />}
          {!embedded && <Tool icon={NotebookPen} label="Speaker notes" on={notes} onClick={() => setNotes(!notes)} />}
          {embedded ? <Tool icon={Maximize} label="Full screen" onClick={() => root.current.requestFullscreen?.().catch(() => {})} /> : <Tool icon={X} label="End show" onClick={() => closing.current?.()} />}
        </span>
      </div>
    </div>
  );
}
