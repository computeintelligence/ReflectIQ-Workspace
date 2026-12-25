import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { RotateCw } from "lucide-react";
import SlideView from "@/components/slides/SlideView";
import { uid } from "@/lib/deck/model";
import { SHAPES } from "@/lib/deck/shapes";
import { cn } from "@/lib/utils";

const HANDLES = [["nw", 0, 0], ["n", 0.5, 0], ["ne", 1, 0], ["e", 1, 0.5], ["se", 1, 1], ["s", 0.5, 1], ["sw", 0, 1], ["w", 0, 0.5]];
const rad = (deg) => (deg * Math.PI) / 180;

function inkPath(points) {
  if (points.length < 3) return `M${points.map((q) => q.join(" ")).join("L")}${points.length === 1 ? "l0.1 0" : ""}`;
  let d = `M${points[0].join(" ")}`;
  for (let i = 1; i < points.length - 1; i += 1) d += `Q${points[i].join(" ")} ${(points[i][0] + points[i + 1][0]) / 2} ${(points[i][1] + points[i + 1][1]) / 2}`;
  return `${d}L${points[points.length - 1].join(" ")}`;
}

// The slide being worked on: select, drag with snapping, resize, rotate, type,
// draw and erase, all at whatever zoom the author is using.
export default function Canvas({ d, ui, zoom, setZoom, fit, onContext }) {
  const wrap = useRef(null);
  const stage = useRef(null);
  const [ghost, setGhost] = useState(null);
  const [guides, setGuides] = useState([]);
  const [band, setBand] = useState(null);
  const [stroke, setStroke] = useState(null);
  const gesture = useRef(null);
  const { w: W, h: H } = d.deck.size;

  useLayoutEffect(() => {
    const node = wrap.current;
    if (!node || !fit) return undefined;
    const measure = () => {
      const byWidth = (node.clientWidth - 56) / W;
      setZoom(Math.max(0.1, fit === "width" ? byWidth : Math.min(byWidth, (node.clientHeight - 44) / H)));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    return () => watch.disconnect();
  }, [fit, W, H, setZoom]);

  const toSlide = (event) => {
    const area = stage.current.getBoundingClientRect();
    return [(event.clientX - area.left) / zoom, (event.clientY - area.top) / zoom];
  };
  const elAt = (event) => {
    const id = event.target.closest?.("[data-el]")?.getAttribute("data-el");
    return d.scene.elements.find((el) => el.id === id) || null;
  };

  // While something is being dragged the slide draws from this, and the deck
  // changes once, when the pointer is let go.
  const page = useMemo(() => {
    if (!ghost) return d.page;
    return { ...d.page, elements: d.page.elements.map((el) => (ghost[el.id] ? { ...el, ...ghost[el.id] } : el)) };
  }, [ghost, d.page]);
  const boxOf = (el) => ({ ...el, ...(ghost?.[el.id] || {}) });

  const startEdit = (el, cell) => {
    if (d.kind !== "slide" && el.ph) return;
    if (el.type === "image" && !el.uri && !el.url) { d.setSel([el.id]); ui.pickImage(); return; }
    if (el.type === "chart") { ui.open("chart", { id: el.id, chart: el.chart }); return; }
    if (["image", "ink"].includes(el.type) || SHAPES[el.shape]?.line) return;
    d.setSel([el.id]);
    d.setEdit({ id: el.id, cell: el.type === "table" ? cell || [0, 0] : null });
  };

  const snap = (box) => {
    const others = d.scene.elements.filter((el) => !d.sel.includes(el.id));
    const near = 6 / zoom;
    const lines = [];
    const best = (edges, stops, axis) => {
      let pick = null;
      edges.forEach((edge) => stops.forEach((stop) => { const gap = stop - edge; if (Math.abs(gap) < near && (!pick || Math.abs(gap) < Math.abs(pick.gap))) pick = { gap, stop }; }));
      if (pick) lines.push({ axis, at: pick.stop });
      return pick?.gap || 0;
    };
    const dx = best([box.x, box.x + box.w / 2, box.x + box.w], [0, W / 2, W, ...others.flatMap((el) => [el.x, el.x + el.w / 2, el.x + el.w])], "x");
    const dy = best([box.y, box.y + box.h / 2, box.y + box.h], [0, H / 2, H, ...others.flatMap((el) => [el.y, el.y + el.h / 2, el.y + el.h])], "y");
    return { dx, dy, lines };
  };

  const erase = (event) => {
    const spot = document.elementsFromPoint(event.clientX, event.clientY);
    const [x, y] = toSlide(event);
    const hit = d.live.current.slides.find((s) => s.id === d.page.id)?.elements.filter((el) => el.type === "ink" && x > el.x - 12 && x < el.x + el.w + 12 && y > el.y - 12 && y < el.y + el.h + 12).find((el) => {
      const path = spot[0] && stage.current.querySelector(`[data-el="${el.id}"] path`);
      if (!path) return false;
      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(path.getScreenCTM().inverse());
      const total = path.getTotalLength();
      const reach = 12 + (el.strokeW || 4) / 2;
      for (let at = 0; at <= total; at += 6) { const q = path.getPointAtLength(at); if (Math.hypot(q.x - point.x, q.y - point.y) < reach) return true; }
      return false;
    });
    if (hit) d.updatePage((item) => ({ ...item, elements: item.elements.filter((el) => el.id !== hit.id) }), "erase");
  };

  const down = (event) => {
    if (event.button !== 0) return;
    if (event.target.closest?.("[data-rich]")) return;
    const point = toSlide(event);
    if (ui.tool !== "select" && d.kind === "slide") {
      event.preventDefault();
      wrap.current.setPointerCapture(event.pointerId);
      if (ui.tool === "eraser") { gesture.current = { type: "erase" }; erase(event); return; }
      gesture.current = { type: "ink", points: [point] };
      setStroke([point]);
      return;
    }
    const el = elAt(event);
    if (el && d.painter) { d.paint(el.id); return; }
    const cell = event.target.closest?.("[data-cell]")?.getAttribute("data-cell")?.split(",").map(Number);
    if (d.edit && el?.id === d.edit.id && cell) { event.preventDefault(); d.setEdit({ id: el.id, cell }); return; }
    if (d.edit) d.setEdit(null);
    if (!el) {
      gesture.current = { type: "band", from: point, keep: event.shiftKey ? d.sel : [] };
      if (!event.shiftKey) d.setSel([]);
      wrap.current.setPointerCapture(event.pointerId);
      return;
    }
    const mates = el.group ? d.scene.elements.filter((item) => item.group === el.group).map((item) => item.id) : [el.id];
    let ids = d.sel;
    if (event.shiftKey || event.ctrlKey || event.metaKey) ids = d.sel.includes(el.id) ? d.sel.filter((id) => !mates.includes(id)) : [...d.sel, ...mates];
    else if (!d.sel.includes(el.id)) ids = mates;
    d.setSel(ids);
    const items = d.scene.elements.filter((item) => ids.includes(item.id));
    // Empty placeholders open for typing on a single click, like any deck editor.
    gesture.current = { type: "move", from: point, items, tap: el, empty: el.ph && !el.html && el.type === "text" && !event.shiftKey };
    wrap.current.setPointerCapture(event.pointerId);
  };

  const resizeStart = (event, handle) => {
    event.stopPropagation();
    event.preventDefault();
    gesture.current = { type: handle === "rot" ? "rotate" : "resize", handle, from: toSlide(event), el: d.one };
    wrap.current.setPointerCapture(event.pointerId);
  };

  const move = (event) => {
    const g = gesture.current;
    if (!g) return;
    const point = toSlide(event);
    if (g.type === "erase") { erase(event); return; }
    if (g.type === "ink") { g.points.push(point); setStroke([...g.points]); return; }
    let dx = point[0] - g.from[0];
    let dy = point[1] - g.from[1];
    if (g.type === "band") {
      const area = { x: Math.min(point[0], g.from[0]), y: Math.min(point[1], g.from[1]), w: Math.abs(dx), h: Math.abs(dy) };
      setBand(area);
      d.setSel([...new Set([...g.keep, ...d.scene.elements.filter((el) => el.x < area.x + area.w && el.x + el.w > area.x && el.y < area.y + area.h && el.y + el.h > area.y).map((el) => el.id)])]);
      return;
    }
    if (!g.moved && Math.hypot(dx, dy) * zoom < 4) return;
    g.moved = true;
    if (g.type === "move") {
      if (!g.items.length) return;
      if (event.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      const x = Math.min(...g.items.map((el) => el.x));
      const y = Math.min(...g.items.map((el) => el.y));
      const area = { x: x + dx, y: y + dy, w: Math.max(...g.items.map((el) => el.x + el.w)) - x, h: Math.max(...g.items.map((el) => el.y + el.h)) - y };
      const fix = event.altKey || !ui.view.snap ? { dx: 0, dy: 0, lines: [] } : snap(area);
      setGuides(fix.lines);
      g.next = Object.fromEntries(g.items.map((el) => [el.id, { x: Math.round(el.x + dx + fix.dx), y: Math.round(el.y + dy + fix.dy), w: el.w, h: el.h }]));
    } else if (g.type === "rotate") {
      const angle = (Math.atan2(point[1] - (g.el.y + g.el.h / 2), point[0] - (g.el.x + g.el.w / 2)) * 180) / Math.PI + 90;
      const turned = event.shiftKey ? Math.round(angle / 15) * 15 : [0, 90, 180, 270, 360, -90].find((stop) => Math.abs(stop - angle) < 4) ?? angle;
      g.next = { [g.el.id]: { x: g.el.x, y: g.el.y, w: g.el.w, h: g.el.h, rot: ((Math.round(turned) % 360) + 360) % 360 } };
    } else {
      const { el, handle } = g;
      const a = rad(el.rot || 0);
      const lx = dx * Math.cos(a) + dy * Math.sin(a);
      const ly = -dx * Math.sin(a) + dy * Math.cos(a);
      const flat = SHAPES[el.shape]?.line;
      const min = flat ? 1 : 16;
      const sx = handle.includes("e") ? 1 : handle.includes("w") ? -1 : 0;
      const sy = handle.includes("s") ? 1 : handle.includes("n") ? -1 : 0;
      let w = Math.max(min, el.w + sx * lx);
      let h = Math.max(min, el.h + sy * ly);
      const keep = sx && sy && !flat && (event.shiftKey || ["image", "chart", "ink"].includes(el.type));
      if (keep) { const k = Math.max(w / el.w, h / el.h); w = el.w * k; h = el.h * k; }
      const mx = (sx * (w - el.w)) / 2;
      const my = (sy * (h - el.h)) / 2;
      const cx = el.x + el.w / 2 + mx * Math.cos(a) - my * Math.sin(a);
      const cy = el.y + el.h / 2 + mx * Math.sin(a) + my * Math.cos(a);
      g.next = { [el.id]: { x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w: Math.round(w), h: Math.round(h) } };
    }
    setGhost(g.next);
  };

  const up = () => {
    const g = gesture.current;
    gesture.current = null;
    setGuides([]);
    setBand(null);
    if (!g) return;
    if (g.type === "ink") {
      setStroke(null);
      const pen = ui.pens[ui.tool];
      const xs = g.points.map((q) => q[0]);
      const ys = g.points.map((q) => q[1]);
      const pad = pen.width;
      const x = Math.min(...xs) - pad;
      const y = Math.min(...ys) - pad;
      const w = Math.max(...xs) - x + pad;
      const h = Math.max(...ys) - y + pad;
      const round = (value) => Math.round(value * 10) / 10;
      d.updatePage((item) => ({ ...item, elements: [...item.elements, { id: uid(), type: "ink", x: round(x), y: round(y), w: round(w), h: round(h), vb: [round(w), round(h)], d: inkPath(g.points.map((q) => [round(q[0] - x), round(q[1] - y)])), stroke: pen.color, strokeW: pen.width, marker: pen.marker }] }));
      return;
    }
    if (g.moved && g.next) {
      const next = g.next;
      d.mapEls(Object.keys(next), (el) => next[el.id]);
      setGhost(null);
    } else if (g.empty) startEdit(g.tap);
  };

  // Ctrl + wheel zooms around the slide.
  useEffect(() => {
    const node = wrap.current;
    const wheel = (event) => { if (!event.ctrlKey && !event.metaKey) return; event.preventDefault(); ui.zoomBy(event.deltaY < 0 ? 0.05 : -0.05); };
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, [ui]);

  const { edit: editing, setEdit, mapEls } = d;
  const edit = useMemo(() => {
    if (!editing) return null;
    return {
      ...editing,
      onChange: (html) => mapEls([editing.id], () => ({ html }), `type-${editing.id}`),
      onCell: (r, c, html) => mapEls([editing.id], (el) => ({ rows: el.rows.map((row, ri) => row.map((old, ci) => (ri === r && ci === c ? html : old))) }), `type-${editing.id}-${r}-${c}`),
    };
    // The page is what the writers read, so they are rebuilt with it.
  }, [editing, d.page]);

  useEffect(() => {
    const node = stage.current;
    const done = () => setEdit(null);
    node.addEventListener("deck-done", done);
    return () => node.removeEventListener("deck-done", done);
  }, [setEdit]);

  const one = d.one && boxOf(d.one);
  const line = one && SHAPES[one.shape]?.line;
  const pen = ui.pens[ui.tool];
  const px = (value) => value / zoom;

  return (
    <div
      ref={wrap}
      data-canvas="true"
      className={cn("relative min-h-0 min-w-0 flex-1 overflow-auto", ui.tool !== "select" && "touch-none", d.painter && "cursor-copy")}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => { gesture.current = null; setGhost(null); setBand(null); setStroke(null); setGuides([]); }}
      onDoubleClick={(event) => { const el = elAt(event); if (el && ui.tool === "select") startEdit(el, event.target.closest?.("[data-cell]")?.getAttribute("data-cell")?.split(",").map(Number)); }}
      onContextMenu={(event) => { if (event.target.closest?.("[data-rich]")) return; event.preventDefault(); const el = elAt(event); if (el && !d.sel.includes(el.id)) d.setSel([el.id]); onContext(event, el); }}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => { event.preventDefault(); const picture = [...event.dataTransfer.files].find((item) => item.type.startsWith("image/")); if (picture) d.addImageFile(picture); }}
    >
      <div className="flex min-h-full min-w-full items-center justify-center p-5" style={{ width: "max-content" }}>
        <div className="relative shrink-0 bg-white shadow-[0_1px_4px_rgba(0,0,0,0.12)]" style={{ width: W * zoom, height: H * zoom }}>
          <div ref={stage} lang={d.deck.lang} spellCheck={ui.view.spell} style={{ width: W, height: H, transform: `scale(${zoom})`, transformOrigin: "0 0", "--hair": `${px(1.1)}px`, cursor: ui.tool === "select" ? undefined : "crosshair" }} className="absolute left-0 top-0">
            <SlideView deck={d.deck} slide={page} index={d.index} urls={d.urls} mode="edit" kind={d.kind} edit={edit} />

            {ui.view.grid && <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: "linear-gradient(to right, rgba(43,102,212,.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(43,102,212,.16) 1px, transparent 1px)", backgroundSize: "40px 40px" }} />}
            {ui.view.guides && <><div className="pointer-events-none absolute inset-y-0 border-l border-dashed border-[#e0663f]" style={{ left: W / 2 }} /><div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[#e0663f]" style={{ top: H / 2 }} /></>}
            {guides.map((guide) => <div key={`${guide.axis}${guide.at}`} className="pointer-events-none absolute bg-[#e0663f]" style={guide.axis === "x" ? { left: guide.at, top: 0, bottom: 0, width: px(1) } : { top: guide.at, left: 0, right: 0, height: px(1) }} />)}

            {d.picked.length > 1 && d.picked.map((item) => { const el = boxOf(item); return <div key={el.id} className="pointer-events-none absolute" style={{ left: el.x, top: el.y, width: el.w, height: el.h, border: `${px(1.5)}px solid #2b66d4`, transform: el.rot ? `rotate(${el.rot}deg)` : undefined }} />; })}

            {one && ui.tool === "select" && (
              <div className="pointer-events-none absolute" style={{ left: one.x, top: one.y, width: one.w, height: one.h, transform: one.rot ? `rotate(${one.rot}deg)` : undefined, border: line ? "none" : `${px(1.5)}px solid #2b66d4` }}>
                {(line ? HANDLES.filter(([id]) => (one.flip ? ["sw", "ne"] : ["nw", "se"]).includes(id)) : HANDLES).map(([id, fx, fy]) => (
                  <span key={id} data-handle={id} onPointerDown={(event) => resizeStart(event, id)} className="pointer-events-auto absolute rounded-full border border-[#2b66d4] bg-white" style={{ width: px(10), height: px(10), left: `calc(${fx * 100}% - ${px(5)}px)`, top: `calc(${fy * 100}% - ${px(5)}px)`, cursor: { n: "ns", s: "ns", e: "ew", w: "ew", nw: "nwse", se: "nwse", ne: "nesw", sw: "nesw" }[id] + "-resize" }} />
                ))}
                {!line && (
                  <span data-handle="rot" onPointerDown={(event) => resizeStart(event, "rot")} className="pointer-events-auto absolute flex cursor-grab items-center justify-center rounded-full border border-[#2b66d4] bg-white text-[#2b66d4]" style={{ width: px(18), height: px(18), left: `calc(50% - ${px(9)}px)`, top: px(one.y * zoom < 34 ? 10 : -30) }}>
                    <RotateCw style={{ width: px(11), height: px(11) }} aria-hidden="true" />
                  </span>
                )}
              </div>
            )}

            {band && <div className="pointer-events-none absolute bg-[#2b66d4]/10" style={{ left: band.x, top: band.y, width: band.w, height: band.h, border: `${px(1)}px solid #2b66d4` }} />}
            {stroke && pen && (
              <svg className="pointer-events-none absolute inset-0 overflow-visible" width={W} height={H} aria-hidden="true">
                <path d={inkPath(stroke)} fill="none" stroke={pen.color} strokeWidth={pen.width} strokeOpacity={pen.marker ? 0.5 : 1} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>

          {ui.view.comments && d.kind === "slide" && d.deck.comments.filter((note) => note.slide === d.page.id && !note.done).map((note) => (
            <button key={note.id} type="button" aria-label={`Comment by ${note.by}`} title={note.text} onPointerDown={(event) => event.stopPropagation()} onClick={() => ui.setPanel("comments")} className="absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full rounded-bl-none bg-[#f3b23c] text-[11px] font-bold text-[#3b2a05] shadow" style={{ left: note.x * zoom, top: note.y * zoom }}>
              {(note.by || "?")[0].toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
