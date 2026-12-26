import { useRef, useState } from "react";
import { inkPath } from "@/lib/sheet/objects";

// The sheet of glass a pen draws on. It lies over the cells only while a pen or
// the eraser is chosen, and hands back a finished stroke in sheet coordinates.
export default function InkLayer({ tool, pen, spotOf, zoom, left, top, rtl, onInk, onErase }) {
  const [stroke, setStroke] = useState(null);
  const points = useRef(null);
  const erasing = tool === "eraser";
  const at = (event) => { const { gx, gy } = spotOf(event); return [Number((gx / zoom).toFixed(1)), Number((gy / zoom).toFixed(1))]; };
  const here = (event) => { const box = event.currentTarget.getBoundingClientRect(); return [rtl ? box.right - event.clientX : event.clientX - box.left, event.clientY - box.top]; };
  const down = (event) => {
    if (event.button) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    points.current = [at(event)];
    if (erasing) onErase(...at(event)); else setStroke([here(event)]);
  };
  const move = (event) => {
    if (!points.current) return;
    event.stopPropagation();
    if (erasing) { onErase(...at(event)); return; }
    const next = at(event);
    const last = points.current[points.current.length - 1];
    if (Math.hypot(next[0] - last[0], next[1] - last[1]) < 1.2) return;
    points.current.push(next);
    const spot = here(event);
    setStroke((now) => [...(now || []), spot]);
  };
  const up = (event) => {
    if (!points.current) return;
    event.stopPropagation();
    const done = points.current;
    points.current = null;
    setStroke(null);
    if (!erasing) onInk(done, pen);
  };
  return (
    <div data-ink className="absolute bottom-0 right-0 z-20 touch-none" style={{ left, top, cursor: erasing ? "cell" : "crosshair" }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {stroke && <svg className="h-full w-full" aria-hidden="true"><path d={inkPath(stroke)} fill="none" stroke={pen.color} strokeWidth={pen.width * zoom} strokeOpacity={pen.opacity || 1} strokeLinecap="round" strokeLinejoin="round" /></svg>}
    </div>
  );
}
