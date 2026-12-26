import { memo, useEffect, useMemo, useRef, useState } from "react";
import FieldLayer from "@/components/pdf/FieldLayer";
import { DRAG_TOOLS, OUTLINES } from "@/components/pdf/tools";
import { FONTS } from "@/lib/pdf/engine";
import { strokes } from "@/lib/pdf/shapes";
import { cn } from "@/lib/utils";

const CORNERS = [["nw", 0, 0], ["ne", 1, 0], ["sw", 0, 1], ["se", 1, 1]];
const MAX_PIXELS = 16_000_000;

const place = (box, zoom) => ({ left: box.x * zoom, top: box.y * zoom, width: box.w * zoom, height: box.h * zoom });
const between = (a, b) => ({ x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]), h: Math.abs(a[1] - b[1]) });
const isPale = (hex) => [1, 3, 5].reduce((sum, start) => sum + Number.parseInt(hex.slice(start, start + 2), 16), 0) > 660;

// The words being changed, sitting exactly over where they are on the page.
function TextEditor({ draft, zoom, onChange, onDone, onCancel }) {
  const box = useRef(null);
  const { style } = draft;
  useEffect(() => {
    const element = box.current;
    element.focus({ preventScroll: true });
    if (!draft.isNew) element.setSelectionRange(element.value.length, element.value.length);
  }, [draft.id, draft.isNew]);
  return (
    <textarea
      ref={box}
      value={draft.text}
      rows={1}
      aria-label={draft.isNew ? "New text" : "Edit text"}
      onChange={(event) => onChange({ text: draft.isNew ? event.target.value : event.target.value.replace(/\n/g, "") })}
      onPointerDown={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Escape") onCancel();
        if (event.key === "Enter" && (!draft.isNew || event.metaKey || event.ctrlKey)) {
          event.preventDefault();
          onDone();
        }
      }}
      className="absolute z-30 resize-none overflow-hidden whitespace-pre rounded-[2px] p-0 outline outline-2 outline-offset-2 outline-brand-violet [field-sizing:content]"
      style={{
        left: draft.x * zoom,
        top: (draft.baseline - style.size * 1.02) * zoom,
        minWidth: Math.max((draft.width || 40) * zoom, 24),
        fontSize: style.size * zoom,
        lineHeight: 1.25,
        fontFamily: FONTS.find((font) => font.id === style.family)?.css,
        fontWeight: style.bold ? 700 : 400,
        fontStyle: style.italic ? "italic" : "normal",
        color: style.color,
        backgroundColor: isPale(style.color) ? "#334155" : "#ffffff",
      }}
    />
  );
}

// One page: the real page drawn by the engine, with an invisible layer on top
// that knows where every line, picture and field sits.
function PageView({ doc, index, size, zoom, stamp, tool, look, selected, draft, onSelect, onDraft, onCommitDraft, onCancelDraft, onPlace, onDrag, onMove, onField, onVisible }) {
  const frame = useRef(null);
  const canvas = useRef(null);
  const [near, setNear] = useState(index < 2);
  const [gesture, setGesture] = useState(null);

  useEffect(() => {
    const close = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "900px 0px" });
    const seen = new IntersectionObserver(([entry]) => entry.isIntersecting && onVisible(index), { rootMargin: "-45% 0px -45% 0px" });
    close.observe(frame.current);
    seen.observe(frame.current);
    return () => {
      close.disconnect();
      seen.disconnect();
    };
  }, [index, onVisible]);

  useEffect(() => {
    if (!near || !doc.doc) return;
    const scale = Math.min(zoom * Math.min(window.devicePixelRatio || 1, 2.5), Math.sqrt(MAX_PIXELS / (size.width * size.height)));
    const drawn = doc.render(index, scale);
    canvas.current.width = drawn.width;
    canvas.current.height = drawn.height;
    canvas.current.getContext("2d").putImageData(new ImageData(drawn.data, drawn.width, drawn.height), 0, 0);
  }, [doc, index, zoom, near, stamp, size.width, size.height]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const content = useMemo(() => (near && doc.doc ? doc.read(index) : { items: [], fields: [] }), [doc, index, near, stamp]);
  // Smaller things sit above larger ones, words above everything; a background
  // the size of the page is left alone, or nothing else could be clicked.
  const items = useMemo(
    () => content.items
      .filter((item) => item.kind === "text" || item.box.w * item.box.h < size.width * size.height * 0.85)
      .sort((a, b) => (a.kind === "text") - (b.kind === "text") || b.box.w * b.box.h - a.box.w * a.box.h),
    [content, size.width, size.height]
  );
  const current = selected?.page === index ? items.find((item) => item.id === selected.id) : null;
  const editing = draft?.page === index ? draft : null;

  const spot = (event) => {
    const area = frame.current.getBoundingClientRect();
    return [Math.min(Math.max((event.clientX - area.left) / zoom, 0), size.width), Math.min(Math.max((event.clientY - area.top) / zoom, 0), size.height)];
  };

  const down = (event) => {
    if (event.button > 0) return;
    if (tool === "select") {
      onCommitDraft();
      onSelect(null);
      return;
    }
    event.preventDefault();
    const start = spot(event);
    if (tool === "pen" || DRAG_TOOLS.includes(tool)) {
      frame.current.setPointerCapture?.(event.pointerId);
      setGesture({ kind: tool, start, end: start, points: [start] });
    } else onPlace(index, start);
  };

  const grab = (event, item, corner) => {
    if (tool !== "select" || event.button > 0) return;
    event.stopPropagation();
    if (item.kind !== "text") event.preventDefault();
    onCommitDraft();
    frame.current.setPointerCapture?.(event.pointerId);
    setGesture({ kind: corner ? "resize" : "move", item, corner, start: spot(event), box: item.box, moved: false });
  };

  const move = (event) => {
    if (!gesture) return;
    const point = spot(event);
    if (gesture.kind === "pen") {
      const last = gesture.points.at(-1);
      if (Math.hypot(point[0] - last[0], point[1] - last[1]) > 1.2) setGesture({ ...gesture, points: [...gesture.points, point] });
      return;
    }
    const dx = point[0] - gesture.start[0];
    const dy = point[1] - gesture.start[1];
    if (gesture.kind === "move") {
      if (!gesture.moved && Math.hypot(dx, dy) * zoom < 4) return;
      setGesture({ ...gesture, moved: true, box: { ...gesture.item.box, x: gesture.item.box.x + dx, y: gesture.item.box.y + dy } });
    } else if (gesture.kind === "resize") {
      const { item, corner } = gesture;
      const west = corner.includes("w");
      const north = corner.includes("n");
      let w = Math.max(item.box.w + (west ? -dx : dx), 6);
      let h = Math.max(item.box.h + (north ? -dy : dy), 6);
      // Pictures and words keep their shape; hold Shift to stretch a picture.
      if (item.kind === "text" || (item.kind === "image" && !event.shiftKey)) {
        const grow = Math.max(w / item.box.w, h / item.box.h);
        w = item.box.w * grow;
        h = item.box.h * grow;
      }
      setGesture({ ...gesture, moved: true, box: { x: west ? item.box.x + item.box.w - w : item.box.x, y: north ? item.box.y + item.box.h - h : item.box.y, w, h } });
    } else setGesture({ ...gesture, end: point });
  };

  const up = () => {
    if (!gesture) return;
    const { kind, item, box, moved, start, end, points } = gesture;
    setGesture(null);
    if (kind === "move" || kind === "resize") {
      if (moved) onMove(index, item, box);
      else if (item.kind === "text") onDraft(index, item);
      else onSelect({ page: index, id: item.id });
    } else if (kind === "pen") onDrag(index, kind, { points: points.length > 1 ? points : [start, [start[0] + 0.5, start[1] + 0.5]] });
    else if (Math.hypot(end[0] - start[0], end[1] - start[1]) > 3) onDrag(index, kind, { start, end, box: between(start, end) });
  };

  const area = gesture && !["move", "resize", "pen", ...OUTLINES].includes(gesture.kind) ? between(gesture.start, gesture.end) : null;

  return (
    <div
      ref={frame}
      data-page={index + 1}
      role="group"
      aria-label={`Page ${index + 1}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => setGesture(null)}
      className={cn("relative mx-auto bg-white shadow-[0_1px_3px_rgba(15,23,42,0.14),0_14px_40px_-18px_rgba(15,23,42,0.35)]", tool === "text" ? "cursor-text" : tool !== "select" && "cursor-crosshair", (tool !== "select" || gesture) && "touch-none")}
      style={{ width: size.width * zoom, height: size.height * zoom }}
    >
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full select-none" />

      {tool === "select" && items.map((item) => (
        <button
          key={item.id}
          type="button"
          data-kind={item.kind}
          onPointerDown={(event) => grab(event, item)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            if (item.kind === "text") onDraft(index, item);
            else onSelect({ page: index, id: item.id });
          }}
          aria-label={item.kind === "text" ? `Edit: ${item.text}` : item.kind === "image" ? "Picture" : "Drawing"}
          className={cn("absolute rounded-[2px] outline-offset-1 hover:outline hover:outline-[1.5px] hover:outline-brand-violet/60", item.kind === "text" ? "cursor-text hover:bg-brand-violet/[0.06]" : "cursor-move", current?.id === item.id && "outline outline-[1.5px] outline-brand-violet", editing?.id === item.id && "invisible")}
          style={place(item.box, zoom)}
        />
      ))}

      {tool === "select" && <FieldLayer fields={content.fields} zoom={zoom} onFill={(field, value) => onField(index, field, value)} />}

      {current && !gesture && current.kind !== "text" && !current.nested && CORNERS.map(([corner, x, y]) => (
        <span
          key={corner}
          data-corner={corner}
          onPointerDown={(event) => grab(event, current, corner)}
          className="absolute z-20 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 touch-none rounded-full border-2 border-brand-violet bg-white shadow after:absolute after:-inset-2.5"
          style={{ left: (current.box.x + current.box.w * x) * zoom, top: (current.box.y + current.box.h * y) * zoom, cursor: corner === "nw" || corner === "se" ? "nwse-resize" : "nesw-resize" }}
        />
      ))}

      {gesture?.moved && <div className="pointer-events-none absolute z-20 border-2 border-dashed border-brand-violet bg-brand-violet/10" style={place(gesture.box, zoom)} />}
      {area && (
        <div
          className={cn("pointer-events-none absolute z-20", gesture.kind === "ellipse" && "rounded-full", gesture.kind === "highlight" && "mix-blend-multiply")}
          style={{
            ...place(area, zoom),
            ...(gesture.kind === "highlight" ? { backgroundColor: look.marker } : gesture.kind === "redact" ? { backgroundColor: "rgba(0,0,0,0.75)" } : gesture.kind === "whiteout" ? { backgroundColor: "#fff", outline: "1px dashed #94a3b8" } : { border: `${look.width * zoom}px solid ${look.color}`, backgroundColor: look.fill || undefined }),
          }}
        />
      )}
      {gesture && ["pen", ...OUTLINES].includes(gesture.kind) && (
        <svg className="pointer-events-none absolute inset-0 z-20 h-full w-full" viewBox={`0 0 ${size.width} ${size.height}`} aria-hidden="true">
          {(gesture.kind === "pen" ? [gesture.points] : strokes(gesture.kind, { start: gesture.start, end: gesture.end, box: between(gesture.start, gesture.end) }, look.width)).map((line, step) => (
            <polyline key={step} points={line.map((point) => point.join(",")).join(" ")} fill="none" stroke={look.color} strokeWidth={look.width} strokeDasharray={look.dash ? `${look.width * 3} ${look.width * 2.5}` : undefined} opacity={look.opacity} strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </svg>
      )}

      {editing && <TextEditor draft={editing} zoom={zoom} onChange={onDraft} onDone={onCommitDraft} onCancel={onCancelDraft} />}
    </div>
  );
}

export default memo(PageView);
