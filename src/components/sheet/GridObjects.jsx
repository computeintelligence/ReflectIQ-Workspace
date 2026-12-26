import { memo, useMemo, useRef, useState } from "react";
import { OBJECT_NAMES, objectSvg } from "@/lib/sheet/objects";
import Slicer from "./Slicer";
import { cn } from "@/lib/utils";

const CORNERS = [["nw", 0, 0], ["n", 0.5, 0], ["ne", 1, 0], ["e", 1, 0.5], ["se", 1, 1], ["s", 0.5, 1], ["sw", 0, 1], ["w", 0, 0.5]];

const Picture = memo(function Picture({ item, calc, index }) {
  const svg = useMemo(() => objectSvg(item, calc, index), [item, calc, index]);
  if (item.kind === "image") return <img src={item.data.src} alt={item.data.alt || ""} draggable={false} className="h-full w-full" />;
  return <div className="h-full w-full [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />;
});

// Charts, SmartArt, shapes and pictures: drag to move, pull a handle to resize,
// or use the arrow keys.
export default function GridObjects({ sheet, calc, index, zoom, picked, onChoose, onMove, onRemove, onMenu, run, readOnly, shows, rtl }) {
  const [drag, setDrag] = useState(null);
  const start = useRef(null);

  const begin = (event, item, corner) => {
    if (event.button) return;
    event.stopPropagation();
    const kept = picked.includes(item.id) && !event.shiftKey;
    if (!kept) onChoose(item.id, event.shiftKey);
    if (readOnly && !item.free) return;
    event.preventDefault();
    event.currentTarget.closest("[data-object]").focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    start.current = { x: event.clientX, y: event.clientY, item, corner, box: null, others: corner ? [] : sheet.objects.filter((other) => other.id !== item.id && (kept ? picked.includes(other.id) : item.group && other.group === item.group)) };
  };
  const move = (event) => {
    const from = start.current;
    if (!from) return;
    const [dx, dy] = [((event.clientX - from.x) / zoom) * (rtl ? -1 : 1), (event.clientY - from.y) / zoom];
    if (!from.box && Math.hypot(dx, dy) < 3) return;
    const { item, corner } = from;
    const box = { x: item.x, y: item.y, w: item.w, h: item.h };
    if (!corner) {
      box.x = Math.max(0, item.x + dx);
      box.y = Math.max(0, item.y + dy);
    } else {
      if (corner.includes("e")) box.w = Math.max(40, item.w + dx);
      if (corner.includes("s")) box.h = Math.max(30, item.h + dy);
      if (corner.includes("w")) { box.w = Math.max(40, item.w - dx); box.x = item.x + item.w - box.w; }
      if (corner.includes("n")) { box.h = Math.max(30, item.h - dy); box.y = item.y + item.h - box.h; }
      // A picture pulled by its corner keeps its proportions.
      if (["image", "ink"].includes(item.kind) && corner.length === 2) { const h = (box.w * item.h) / item.w; if (corner.includes("n")) box.y = item.y + item.h - h; box.h = h; }
    }
    Object.keys(box).forEach((key) => { box[key] = Math.round(box[key]); });
    from.box = box;
    from.moved = new Map([[item.id, box], ...from.others.map((other) => [other.id, { x: Math.max(0, other.x + box.x - item.x), y: Math.max(0, other.y + box.y - item.y), w: other.w, h: other.h }])]);
    setDrag(from.moved);
  };
  const end = () => {
    const from = start.current;
    start.current = null;
    setDrag(null);
    if (from?.box) onMove([...from.moved]);
  };
  const keys = (event, item) => {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (event.key === "Escape") { event.stopPropagation(); onChoose(null); return; }
    if (readOnly && !item.free) return;
    if (event.key === "Delete" || event.key === "Backspace") { event.preventDefault(); event.stopPropagation(); onRemove(item.id); }
    if (by) { event.preventDefault(); event.stopPropagation(); const k = event.shiftKey ? 10 : 2; onMove(sheet.objects.filter((other) => picked.includes(other.id)).map((other) => [other.id, { x: Math.max(0, other.x + by[0] * k * (rtl ? -1 : 1)), y: Math.max(0, other.y + by[1] * k) }]), "nudge"); }
  };

  return sheet.objects.map((item) => {
    const box = drag?.get(item.id) || item;
    if (!shows(box)) return null;
    const on = picked.includes(item.id);
    const locked = readOnly && !item.free;
    return (
      <div
        key={item.id}
        data-object={item.id}
        role="group"
        tabIndex={0}
        aria-label={`${OBJECT_NAMES[item.kind]}${item.data.title ? `: ${item.data.title}` : ""}`}
        className={cn("pointer-events-auto absolute cursor-move touch-none outline-none focus-visible:ring-2 focus-visible:ring-[#217346]", item.kind === "chart" && "border border-[#d5dae3] bg-white", on && "ring-2 ring-[#217346]")}
        style={{ left: box.x * zoom, top: box.y * zoom, width: box.w * zoom, height: box.h * zoom, transform: rtl ? "scaleX(-1)" : undefined }}
        onPointerDown={(event) => begin(event, item, null)}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onFocus={() => { if (!on) onChoose(item.id); }}
        onKeyDown={(event) => keys(event, item)}
        onContextMenu={(event) => { event.preventDefault(); event.stopPropagation(); if (!on) onChoose(item.id); onMenu(event, { object: item.id }); }}
      >
        {item.kind === "slicer" ? <Slicer item={item} sheet={sheet} calc={calc} index={index} run={run} zoom={zoom} /> : <Picture item={item} calc={calc} index={index} />}
        {on && picked.length === 1 && !locked && CORNERS.map(([name, fx, fy]) => (
          <i key={name} data-corner={name} onPointerDown={(event) => begin(event, item, name)} className="absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center" style={{ left: `${fx * 100}%`, top: `${fy * 100}%`, cursor: `${name}-resize` }}>
            <b className="h-2.5 w-2.5 rounded-[2px] border border-[#217346] bg-white" />
          </i>
        ))}
      </div>
    );
  });
}
