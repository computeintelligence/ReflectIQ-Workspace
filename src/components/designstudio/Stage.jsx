import { useEffect, useRef, useState } from "react";
import { Crop, Grid3x3, Maximize2, Pause, Play } from "lucide-react";
import { IconButton, Panel } from "@/components/designstudio/ui";
import { drawFrame, hitTest } from "@/lib/studio/render";
import { clipsAt, formatTime, projectDuration } from "@/lib/studio/project";
import { updateClip } from "@/lib/studio/project";
import { cn } from "@/lib/utils";

const HANDLES = [
  ["nw", "left-0 top-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize"],
  ["ne", "right-0 top-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize"],
  ["sw", "bottom-0 left-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize"],
  ["se", "bottom-0 right-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize"],
];

// The preview: the project painted on a canvas, with a move and resize frame
// over the selected clip and the transport controls underneath.
export default function Stage({
  project,
  time,
  playing,
  pool,
  tick,
  selected,
  onSelect,
  onEditText,
  onMark,
  onLive,
  onPlay,
  onFitToggle,
}) {
  const canvasRef = useRef(null);
  const boxRef = useRef(null);
  const wrapRef = useRef(null);
  const [fit, setFit] = useState({ w: 0, h: 0 });
  const [grid, setGrid] = useState(false);
  const drag = useRef(null);

  // Fit the canvas inside the available space at the project's aspect ratio.
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return undefined;
    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      const scale = Math.min(width / project.w, height / project.h);
      setFit({ w: Math.max(40, Math.floor(project.w * scale)), h: Math.max(40, Math.floor(project.h * scale)) });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [project.w, project.h]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (canvas.width !== project.w || canvas.height !== project.h) {
      canvas.width = project.w;
      canvas.height = project.h;
    }
    drawFrame(canvas.getContext("2d"), project, time, pool);
  }, [project, time, pool, tick]);

  const duration = projectDuration(project);
  const visible = selected && clipsAt(project, time).some(({ clip }) => clip.id === selected.id);

  const point = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height };
  };

  const begin = (event, mode, clip) => {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drag.current = { mode, base: project, clip, start: point(event), moved: false };
  };

  const onStagePointerDown = (event) => {
    const p = point(event);
    const hit = hitTest(project, time, p.x, p.y)[0];
    if (!hit) {
      onSelect(null);
      return;
    }
    onSelect(hit.id, { openEditor: true });
    begin(event, "move", hit);
  };

  const onPointerMove = (event) => {
    const state = drag.current;
    if (!state) return;
    const p = point(event);
    const dx = p.x - state.start.x;
    const dy = p.y - state.start.y;
    if (!state.moved) {
      if (Math.hypot(dx * fit.w, dy * fit.h) < 3) return;
      state.moved = true;
      onMark();
    }
    const { clip } = state;
    let patch;
    if (state.mode === "move") {
      let x = clip.x + dx;
      const y = clip.y + dy;
      if (Math.abs(x + clip.w / 2 - 0.5) < 0.012) x = 0.5 - clip.w / 2;
      patch = { x, y };
    } else {
      const east = state.mode.includes("e");
      const south = state.mode.includes("s");
      const w = Math.max(0.04, east ? clip.w + dx : clip.w - dx);
      const h = Math.max(0.03, south ? clip.h + dy : clip.h - dy);
      patch = { w, h, x: east ? clip.x : clip.x + (clip.w - w), y: south ? clip.y : clip.y + (clip.h - h) };
    }
    onLive(updateClip(state.base, clip.id, patch));
  };

  const endDrag = () => {
    drag.current = null;
  };

  const fullscreen = () => wrapRef.current?.requestFullscreen?.().catch(() => {});

  return (
    <Panel className="flex h-full min-h-0 flex-col p-3">
      <div ref={boxRef} className="relative flex min-h-0 flex-1 items-center justify-center">
        <div
          ref={wrapRef}
          className="relative overflow-hidden rounded-xl bg-black shadow-[0_8px_30px_rgba(16,16,20,0.18)]"
          style={{ width: fit.w, height: fit.h }}
        >
          <canvas ref={canvasRef} className="block h-full w-full" aria-label="Design preview" />

          {grid && (
            <div className="pointer-events-none absolute inset-0">
              {[1 / 3, 2 / 3].map((p) => (
                <span key={`v${p}`} className="absolute inset-y-0 w-px bg-white/45" style={{ left: `${p * 100}%` }} />
              ))}
              {[1 / 3, 2 / 3].map((p) => (
                <span key={`h${p}`} className="absolute inset-x-0 h-px bg-white/45" style={{ top: `${p * 100}%` }} />
              ))}
            </div>
          )}

          <div
            className="absolute inset-0 touch-none"
            onPointerDown={onStagePointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onDoubleClick={() => selected?.type === "text" && onEditText?.()}
          >
            {visible && !selected.locked && selected.type !== "effect" && selected.type !== "audio" && (
              <div
                className="pointer-events-none absolute border-2 border-[#1ab3c8]"
                style={{
                  left: `${selected.x * 100}%`,
                  top: `${selected.y * 100}%`,
                  width: `${selected.w * 100}%`,
                  height: `${selected.h * 100}%`,
                  transform: `rotate(${selected.rot || 0}deg)`,
                }}
              >
                {HANDLES.map(([mode, position]) => (
                  <span
                    key={mode}
                    onPointerDown={(event) => begin(event, mode, selected)}
                    className={cn(
                      "pointer-events-auto absolute h-3 w-3 rounded-full border-2 border-[#1ab3c8] bg-white",
                      position
                    )}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 flex shrink-0 flex-wrap items-center justify-center gap-x-3 gap-y-2 min-[900px]:justify-between">
        <div
          className="flex items-center gap-1.5 rounded-xl border border-[#e8e8eb] bg-white px-3 py-1.5 font-mono text-[12px] tabular-nums text-[#141418]"
          aria-label="Playback time"
        >
          <span>{formatTime(time)}</span>
          <span className="text-[#a0a0a8]">/</span>
          <span className="text-[#1ab3c8]">{formatTime(duration)}</span>
        </div>

        <button
          type="button"
          onClick={onPlay}
          aria-label={playing ? "Pause" : "Play"}
          className="flex h-9 w-12 items-center justify-center rounded-xl border border-[#e8e8eb] bg-white text-[#141418] hover:bg-[#f3f3f5]"
        >
          {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
        </button>

        <div className="flex items-center gap-1.5">
          <IconButton label="Show guides" active={grid} onClick={() => setGrid(!grid)} className="h-9 w-9">
            <Grid3x3 className="h-4 w-4" />
          </IconButton>
          <IconButton
            label="Switch the selected clip between fill and fit"
            onClick={onFitToggle}
            disabled={!selected || (selected.type !== "video" && selected.type !== "image")}
            className="h-9 w-9"
          >
            <Crop className="h-4 w-4" />
          </IconButton>
          <IconButton label="Full screen" onClick={fullscreen} className="h-9 w-9">
            <Maximize2 className="h-4 w-4" />
          </IconButton>
        </div>
      </div>
    </Panel>
  );
}
