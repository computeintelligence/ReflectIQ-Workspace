import { useEffect, useRef, useState } from "react";
import { Clapperboard, Crop, Grid3x3, Maximize2, MoreHorizontal, Pause, Play } from "lucide-react";
import { IconButton, Panel } from "@/components/designstudio/ui";
import { drawFrame, hitTest } from "@/lib/studio/render";
import { clipsAt, findClip, formatTime, projectDuration } from "@/lib/studio/project";
import { updateClip } from "@/lib/studio/project";
import { cn } from "@/lib/utils";

const HANDLES = [
  ["nw", "left-0 top-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize"],
  ["ne", "right-0 top-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize"],
  ["sw", "bottom-0 left-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize"],
  ["se", "bottom-0 right-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize"],
];

// Edge handles stretch a layer in one direction only.
const EDGES = [
  ["n", "left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 h-2 w-5 cursor-ns-resize"],
  ["s", "bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 h-2 w-5 cursor-ns-resize"],
  ["e", "right-0 top-1/2 -translate-y-1/2 translate-x-1/2 h-5 w-2 cursor-ew-resize"],
  ["w", "left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 h-5 w-2 cursor-ew-resize"],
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
  still = false,
  motion = !still,
  onMenu,
  onEditVideo,
  toolbar = null,
  pageControls = null,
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
    if (event.button !== 0) return;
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
      let y = clip.y + dy;
      if (Math.abs(x + clip.w / 2 - 0.5) < 0.012) x = 0.5 - clip.w / 2;
      if (still && Math.abs(y + clip.h / 2 - 0.5) < 0.012) y = 0.5 - clip.h / 2;
      patch = { x, y };
    } else if (state.mode === "rot") {
      const cx = clip.x + clip.w / 2;
      const cy = clip.y + clip.h / 2;
      let deg = (Math.atan2((p.y - cy) * project.h, (p.x - cx) * project.w) * 180) / Math.PI + 90;
      deg = ((((deg + 180) % 360) + 360) % 360) - 180;
      if (event.shiftKey || Math.abs(deg % 45) < 3) deg = Math.round(deg / 45) * 45;
      patch = { rot: Math.round(deg) };
    } else {
      const mode = state.mode;
      const east = mode.includes("e");
      const west = mode.includes("w");
      const south = mode.includes("s");
      const north = mode.includes("n");
      const corner = mode.length === 2;
      let w = clip.w;
      let h = clip.h;
      if (east) w = Math.max(0.04, clip.w + dx);
      if (west) w = Math.max(0.04, clip.w - dx);
      if (south) h = Math.max(0.03, clip.h + dy);
      if (north) h = Math.max(0.03, clip.h - dy);
      // Pictures keep their proportions when dragged by a corner.
      if (corner && (clip.type === "image" || clip.type === "video") && !event.shiftKey) h = (w * clip.h) / clip.w;
      patch = { w, h, x: west ? clip.x + (clip.w - w) : clip.x, y: north ? clip.y + (clip.h - h) : clip.y };
    }
    onLive(updateClip(state.base, clip.id, patch));
  };

  const openMenu = (x, y, id) => {
    const found = id && findClip(project, id);
    onMenu?.({ x, y, clip: found ? { ...found.clip, locked: found.track.locked } : null });
  };

  const onContextMenu = (event) => {
    event.preventDefault();
    drag.current = null;
    const p = point(event);
    // Locked layers can't be dragged, but right-click must still reach them to unlock.
    const open = { ...project, tracks: project.tracks.map((track) => ({ ...track, locked: false })) };
    const hit = hitTest(open, time, p.x, p.y)[0];
    onSelect(hit?.id || null);
    openMenu(event.clientX, event.clientY, hit?.id);
  };

  const endDrag = () => {
    drag.current = null;
  };

  const fullscreen = () => wrapRef.current?.requestFullscreen?.().catch(() => {});

  return (
    <Panel className="flex h-full min-h-0 flex-col p-3">
      {toolbar}
      <div ref={boxRef} className="relative flex min-h-0 flex-1 items-center justify-center">
        {visible && selected.type !== "effect" && selected.type !== "audio" && (
          <div className="absolute right-0 top-0 z-10 flex gap-1.5">
            {selected.type === "video" && onEditVideo && (
              <button
                type="button"
                onClick={() => onEditVideo(selected.id)}
                className="flex h-8 items-center gap-1.5 rounded-xl bg-[#141418] px-3 text-[12px] font-semibold text-white hover:bg-[#2a2a30]"
              >
                <Clapperboard className="h-3.5 w-3.5" aria-hidden="true" /> Edit as video
              </button>
            )}
            <IconButton
              label="More options"
              onClick={(event) => {
                const rect = event.currentTarget.getBoundingClientRect();
                openMenu(rect.left, rect.bottom, selected.id);
              }}
            >
              <MoreHorizontal className="h-4 w-4" />
            </IconButton>
          </div>
        )}
        <div
          ref={wrapRef}
          className={cn("relative rounded-xl bg-black shadow-[0_8px_30px_rgba(16,16,20,0.18)]", !still && "overflow-hidden")}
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
            onContextMenu={onContextMenu}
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
                {still && (
                  <>
                    <span className="pointer-events-none absolute -top-6 left-1/2 h-6 w-px -translate-x-1/2 bg-[#1ab3c8]" />
                    <span
                      role="presentation"
                      aria-label="Rotate"
                      onPointerDown={(event) => begin(event, "rot", selected)}
                      className="pointer-events-auto absolute -top-8 left-1/2 h-4 w-4 -translate-x-1/2 cursor-grab rounded-full border-2 border-[#1ab3c8] bg-white"
                    />
                  </>
                )}
                {EDGES.map(([mode, position]) => (
                  <span
                    key={mode}
                    onPointerDown={(event) => begin(event, mode, selected)}
                    className={cn("pointer-events-auto absolute rounded-full border-2 border-[#1ab3c8] bg-white", position)}
                  />
                ))}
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

      <div className={cn("mt-3 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2", !motion ? "justify-center" : "justify-center min-[900px]:justify-between")}>
        {motion && (
          <div
            className="flex items-center gap-1.5 rounded-xl border border-[#e8e8eb] bg-white px-3 py-1.5 font-mono text-[12px] tabular-nums text-[#141418]"
            aria-label="Playback time"
          >
            <span>{formatTime(time)}</span>
            <span className="text-[#a0a0a8]">/</span>
            <span className="text-[#1ab3c8]">{formatTime(duration)}</span>
          </div>
        )}

        {motion && (
          <button
            type="button"
            onClick={onPlay}
            aria-label={playing ? "Pause" : "Play"}
            className="flex h-9 w-12 items-center justify-center rounded-xl border border-[#e8e8eb] bg-white text-[#141418] hover:bg-[#f3f3f5]"
          >
            {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
          </button>
        )}

        <div className="flex min-w-0 flex-wrap items-center justify-center gap-1.5">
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
          {pageControls}
        </div>
      </div>
    </Panel>
  );
}
