import { useMemo, useRef, useState } from "react";
import { NodeViewWrapper } from "@tiptap/react";
import { DRAW_W, figureSvg, strokeSvg } from "@/lib/doc-figures";
import { cn } from "@/lib/utils";

const SIDE = { left: "0 auto 0 0", center: "0 auto", right: "0 0 0 auto" };
const near = (stroke, x, y) => stroke.p.some(([px, py]) => Math.hypot(px - x, py - y) < 14 + stroke.w / 2);

// A figure on the page. A click selects it and opens its tools; the corner
// handle resizes it; on a drawing, the Draw tab's pen writes straight on it.
export default function FigureView({ node, editor, extension, selected, updateAttributes }) {
  const { kind, data, width, align } = node.attrs;
  const svg = useMemo(() => figureSvg({ kind, data }), [kind, data]);
  const [live, setLive] = useState(null);
  const work = useRef(null);

  const resize = (event) => {
    event.preventDefault();
    const block = event.currentTarget.parentElement;
    const column = block.parentElement.getBoundingClientRect().width;
    const start = block.getBoundingClientRect().width;
    const from = event.clientX;
    const at = (x) => Math.max(15, Math.min(100, Math.round(((start + x - from) / column) * 100)));
    const move = (next) => { block.style.width = `${at(next.clientX)}%`; };
    const stop = (next) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      updateAttributes({ width: at(next.clientX) });
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
  };

  const spot = (event) => {
    const area = event.currentTarget.getBoundingClientRect();
    const k = DRAW_W / area.width;
    return [Math.round((event.clientX - area.left) * k), Math.round((event.clientY - area.top) * k)];
  };

  const down = (event) => {
    const { pen } = editor.storage.figure;
    if (kind !== "drawing" || !pen || !editor.isEditable) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    work.current = pen.tool === "eraser" ? { erase: data.strokes } : { stroke: { c: pen.color, w: pen.width, ...(pen.tool === "marker" ? { o: 1 } : {}), p: [spot(event)] } };
    move(event);
  };
  const move = (event) => {
    const now = work.current;
    if (!now) return;
    const [x, y] = spot(event);
    if (now.erase) {
      now.erase = now.erase.filter((stroke) => !near(stroke, x, y));
      setLive({ erase: now.erase });
      return;
    }
    const last = now.stroke.p[now.stroke.p.length - 1];
    if (Math.hypot(last[0] - x, last[1] - y) > 3) now.stroke.p.push([x, y]);
    setLive({ stroke: { ...now.stroke } });
  };
  const up = () => {
    const now = work.current;
    if (!now) return;
    work.current = null;
    setLive(null);
    const strokes = now.erase || [...data.strokes, now.stroke];
    if (strokes !== data.strokes && strokes.length !== data.strokes.length) updateAttributes({ data: { ...data, strokes } });
  };

  const shown = live?.erase ? figureSvg({ kind, data: { ...data, strokes: live.erase } }) : live?.stroke ? svg.replace("</svg>", `${strokeSvg(live.stroke)}</svg>`) : svg;

  return (
    <NodeViewWrapper as="div" className="my-3">
      <div
        data-drag-handle
        className={cn("relative rounded-md", selected && "ring-2 ring-brand-violet/50 ring-offset-2 ring-offset-surface")}
        style={{ width: `${width || 100}%`, margin: SIDE[align] || SIDE.center }}
      >
        <div
          data-drawing={kind === "drawing" ? "" : undefined}
          className={cn("[&>svg]:block [&>svg]:h-auto [&>svg]:w-full", kind === "drawing" && "rounded border border-dashed border-[#c5cad6] bg-white", kind === "drawing" && selected && "cursor-crosshair touch-none")}
          onClick={(event) => {
            const found = event.target.closest?.("[data-point]");
            if (found) extension.options.onPoint?.(Number(found.getAttribute("data-point")));
          }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          dangerouslySetInnerHTML={{ __html: shown }}
        />
        {selected && editor.isEditable && <span data-handle className="doc-shape-handle" onPointerDown={resize} role="presentation" aria-hidden="true" />}
      </div>
    </NodeViewWrapper>
  );
}
