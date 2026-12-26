import { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  Bookmark,
  ChevronDown,
  Columns2,
  Eye,
  EyeOff,
  Lock,
  LockOpen,
  Magnet,
  MousePointer2,
  Music2,
  Redo2,
  Scan,
  Scissors,
  Shapes,
  Sparkles,
  Square,
  Trash2,
  Type,
  Undo2,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { IconButton } from "@/components/designstudio/ui";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { TRACK_META, clipEnd, formatTime, moveClip, projectDuration, trimClip } from "@/lib/studio/project";
import { cn } from "@/lib/utils";

const GUTTER = 104;
const ROW = 42;
const TRACK_COLORS = { effect: "#c95bd8", text: "#34a6c6", shape: "#6b6b76", audio: "#4a4a53" };

function seeded(label) {
  let seed = 0;
  for (const char of String(label)) seed = (seed * 31 + char.charCodeAt(0)) >>> 0;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function Waveform({ label, width }) {
  const bars = Math.max(8, Math.min(320, Math.floor(width / 3)));
  const heights = useMemo(() => {
    const rand = seeded(label);
    let level = 0.5;
    return Array.from({ length: bars }, () => {
      level = Math.min(1, Math.max(0.12, level + (rand() - 0.5) * 0.7));
      return level;
    });
  }, [label, bars]);
  return (
    <svg className="h-full w-full" viewBox={`0 0 ${bars * 3} 20`} preserveAspectRatio="none" aria-hidden="true">
      {heights.map((height, i) => (
        <rect key={i} x={i * 3} y={10 - height * 9} width="1.6" height={height * 18} rx="0.8" fill="rgba(255,255,255,0.78)" />
      ))}
    </svg>
  );
}

const ClipBody = memo(function ClipBody({ clip, width }) {
  if (clip.type === "video" || clip.type === "image") {
    const frame = Math.round((ROW - 8) * (16 / 9));
    return (
      <span
        className="absolute inset-0 rounded-[9px]"
        style={{
          backgroundImage: clip.thumb ? `url(${clip.thumb})` : undefined,
          backgroundColor: "#cfcfd6",
          backgroundSize: `${frame}px 100%`,
          backgroundRepeat: "repeat-x",
        }}
      />
    );
  }
  const Icon = clip.type === "effect" ? Sparkles : clip.type === "text" ? Type : clip.type === "audio" ? Music2 : Shapes;
  return (
    <span className="absolute inset-0 flex items-center gap-1.5 overflow-hidden rounded-[9px] px-2 text-[11.5px] font-medium text-white">
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-white/20">
        <Icon className="h-3 w-3" aria-hidden="true" />
      </span>
      <span className="relative z-10 truncate">{clip.type === "text" ? clip.text : clip.label}</span>
      {clip.type === "audio" && (
        <span className="absolute inset-y-1 left-[calc(8px+1.25rem+90px)] right-2 opacity-90">
          <Waveform label={clip.label} width={Math.max(0, width - 130)} />
        </span>
      )}
    </span>
  );
});

function Ruler({ duration, pps, markers, onSeek, onSeekStart }) {
  const step = pps >= 120 ? 1 : pps >= 60 ? 2 : pps >= 30 ? 5 : 10;
  const labels = [];
  for (let t = 0; t <= duration; t += step) labels.push(t);
  return (
    <div
      className="relative h-7 cursor-pointer select-none border-b border-[#eeeef0]"
      style={{
        width: duration * pps,
        backgroundImage: "linear-gradient(to right, #c9c9d0 1px, transparent 1px)",
        backgroundSize: `${(pps * step) / 5}px 6px`,
        backgroundRepeat: "repeat-x",
        backgroundPosition: "0 100%",
      }}
      onPointerDown={onSeekStart}
      onPointerMove={(event) => event.buttons === 1 && onSeek(event)}
    >
      {labels.map((t) => (
        <span key={t} className="pointer-events-none absolute top-1 -translate-x-1/2 text-[10.5px] tabular-nums text-[#8a8a93]" style={{ left: t * pps + 12 }}>
          {formatTime(t, false)}
        </span>
      ))}
      {markers.map((marker) => (
        <Bookmark key={marker} className="pointer-events-none absolute top-0.5 h-3.5 w-3.5 -translate-x-1/2 fill-[#f59e0b] text-[#f59e0b]" style={{ left: marker * pps }} />
      ))}
    </div>
  );
}

// The editing timeline: a toolbar, a ruler, and a lane for each kind of layer.
export default function Timeline({
  onClose,
  project,
  time,
  selectedId,
  tool,
  onTool,
  snap,
  onSnap,
  recording,
  onSeek,
  onSelect,
  onMark,
  onLive,
  onCommit,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onSplit,
  onDelete,
  onBookmark,
  onRecord,
  onTrack,
  onDropItem,
}) {
  const scrollRef = useRef(null);
  const [pps, setPps] = useState(90);
  const gesture = useRef(null);
  const duration = Math.max(projectDuration(project) + 3, 8);
  const total = duration * pps;

  // Start zoomed so the whole project fits the width the first time it opens.
  const fitted = useRef(false);
  const fit = () => {
    const el = scrollRef.current;
    if (!el) return;
    const room = el.clientWidth - GUTTER - 48;
    setPps(Math.min(220, Math.max(24, room / Math.max(projectDuration(project) + 1, 4))));
  };
  useEffect(() => {
    if (fitted.current) return;
    fitted.current = true;
    fit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the playhead in view while playing.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const x = time * pps;
    if (x > el.scrollLeft + el.clientWidth - GUTTER - 60) el.scrollLeft = x - 120;
    else if (x < el.scrollLeft) el.scrollLeft = Math.max(0, x - 40);
  }, [time, pps]);

  const timeAt = (event) => {
    const lane = scrollRef.current.querySelector("[data-lane]");
    const rect = lane.getBoundingClientRect();
    return Math.max(0, (event.clientX - rect.left) / pps);
  };

  const seekFromRuler = (event) => onSeek(timeAt(event));

  // Edges worth snapping to: the playhead, every clip edge, every marker.
  const snapPoints = (excludeId) => {
    const points = [0, time, ...project.markers];
    project.tracks.forEach((track) =>
      track.clips.forEach((clip) => {
        if (clip.id !== excludeId) points.push(clip.start, clipEnd(clip));
      })
    );
    return points;
  };
  const snapTo = (value, excludeId) => {
    if (!snap) return value;
    const limit = 8 / pps;
    let best = value;
    let distance = limit;
    snapPoints(excludeId).forEach((point) => {
      if (Math.abs(point - value) < distance) {
        best = point;
        distance = Math.abs(point - value);
      }
    });
    return best;
  };

  const startClipDrag = (event, clip, track, mode) => {
    event.stopPropagation();
    if (track.locked) return;
    onSelect(clip.id, { openEditor: true });
    if (tool === "razor" && mode === "move") {
      onSplit(clip.id, timeAt(event));
      return;
    }
    gesture.current = { mode, base: project, clip, track, x: event.clientX, moved: false };
    // Window listeners, because a clip dragged to another layer is re-mounted.
    const move = (moveEvent) => onClipMove(moveEvent);
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      gesture.current = null;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const onClipMove = (event) => {
    const g = gesture.current;
    if (!g) return;
    const dx = event.clientX - g.x;
    if (!g.moved) {
      const lane = g.mode === "move" ? laneUnder(event) : null;
      if (Math.abs(dx) < 3 && !(lane && lane !== g.track.id)) return;
      g.moved = true;
      onMark();
    }
    const dt = dx / pps;
    if (g.mode === "move") {
      const start = g.clip.start + dt;
      const snapped = snapTo(start, g.clip.id);
      const snappedEnd = snapTo(start + g.clip.dur, g.clip.id) - g.clip.dur;
      const next = snapped !== start ? snapped : snappedEnd;
      onLive(moveClip(g.base, g.clip.id, Math.max(0, next), laneUnder(event) || g.track.id));
    } else if (g.mode === "left") {
      onLive(trimClip(g.base, g.clip.id, "left", snapTo(g.clip.start + dt, g.clip.id)));
    } else {
      onLive(trimClip(g.base, g.clip.id, "right", snapTo(clipEnd(g.clip) + dt, g.clip.id)));
    }
  };

  const laneUnder = (event) => {
    const lanes = document.elementsFromPoint(event.clientX, event.clientY).find((el) => el.dataset?.laneRow);
    return lanes?.dataset.laneRow || null;
  };

  const onLaneDrop = (event, track) => {
    event.preventDefault();
    const raw = event.dataTransfer.getData("application/x-studio-item");
    if (!raw) return;
    try {
      onDropItem(JSON.parse(raw), timeAt(event), track);
    } catch {
      // Not one of the studio's own items.
    }
  };

  const playheadX = GUTTER + time * pps;

  return (
    <div className="flex h-full min-h-0 flex-col rounded-2xl border border-[#e8e8eb] bg-white shadow-[0_1px_2px_rgba(16,16,20,0.04)]">
      <div className="flex shrink-0 items-center gap-1.5 border-b border-[#eeeef0] px-3 py-2">
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Timeline tool"
            className="flex h-8 items-center gap-1 rounded-lg border border-[#e8e8eb] bg-white px-2 text-[#2a2a30] hover:bg-[#f3f3f5]"
          >
            {tool === "razor" ? <Scissors className="h-4 w-4" /> : <MousePointer2 className="h-4 w-4" />}
            <ChevronDown className="h-3 w-3" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuRadioGroup value={tool} onValueChange={onTool}>
              <DropdownMenuRadioItem value="select">Select</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="razor">Razor — click a clip to cut it</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <span className="mx-1 h-5 w-px bg-[#e8e8eb]" />
        <IconButton label="Undo" onClick={onUndo} disabled={!canUndo}>
          <Undo2 className="h-4 w-4" />
        </IconButton>
        <IconButton label="Redo" onClick={onRedo} disabled={!canRedo}>
          <Redo2 className="h-4 w-4" />
        </IconButton>
        <IconButton label="Split at the playhead (S)" onClick={() => onSplit()} disabled={!selectedId}>
          <Columns2 className="h-4 w-4" />
        </IconButton>
        <IconButton label="Delete the selected clip" onClick={onDelete} disabled={!selectedId}>
          <Trash2 className="h-4 w-4" />
        </IconButton>
        <IconButton label="Add a marker at the playhead" onClick={onBookmark}>
          <Bookmark className="h-4 w-4" />
        </IconButton>

        <div className="ml-auto flex items-center gap-1.5">
          <IconButton label={recording ? "Stop the voiceover" : "Record a voiceover at the playhead"} active={recording} onClick={onRecord}>
            {recording ? <Square className="h-3.5 w-3.5 fill-current" /> : <MicIcon />}
          </IconButton>
          <IconButton label="Snap to clip edges and the playhead" active={snap} onClick={() => onSnap(!snap)}>
            <Magnet className="h-4 w-4" />
          </IconButton>
          <IconButton label="Fit the timeline to the window" onClick={fit}>
            <Scan className="h-4 w-4" />
          </IconButton>
          <span className="mx-1 h-5 w-px bg-[#e8e8eb]" />
          <IconButton label="Zoom out" onClick={() => setPps((value) => Math.max(20, value / 1.25))}>
            <ZoomOut className="h-4 w-4" />
          </IconButton>
          <input
            type="range"
            aria-label="Timeline zoom"
            min={20}
            max={300}
            value={pps}
            onChange={(event) => setPps(Number(event.target.value))}
            className="h-1 w-24 cursor-pointer appearance-none rounded-full bg-[#e8e8eb] accent-[#141418]"
          />
          <IconButton label="Zoom in" onClick={() => setPps((value) => Math.min(300, value * 1.25))}>
            <ZoomIn className="h-4 w-4" />
          </IconButton>
          {onClose && (
            <IconButton label="Close the video editor" onClick={onClose}>
              <X className="h-4 w-4" />
            </IconButton>
          )}
        </div>
      </div>

      <div ref={scrollRef} className="relative min-h-0 flex-1 overflow-auto">
        <div className="relative" style={{ width: GUTTER + total, minHeight: "100%" }}>
          <div className="sticky top-0 z-30 flex bg-white">
            <div className="sticky left-0 z-40 shrink-0 bg-white" style={{ width: GUTTER }} />
            <div data-lane>
              <Ruler duration={duration} pps={pps} markers={project.markers} onSeek={seekFromRuler} onSeekStart={(event) => {
                try {
                  event.currentTarget.setPointerCapture?.(event.pointerId);
                } catch {
                  // Capture is only a convenience for dragging the playhead.
                }
                seekFromRuler(event);
              }} />
            </div>
          </div>

          {project.tracks.map((track) => (
            <div key={track.id} className="flex" style={{ height: ROW }}>
              <div
                className="sticky left-0 z-20 flex shrink-0 items-center justify-center gap-2.5 bg-white text-[#8a8a93]"
                style={{ width: GUTTER }}
              >
                <button type="button" aria-label={track.locked ? "Unlock layer" : "Lock layer"} onClick={() => onTrack(track.id, { locked: !track.locked })} className="hover:text-[#141418]">
                  {track.locked ? <Lock className="h-3.5 w-3.5 text-[#141418]" /> : <LockOpen className="h-3.5 w-3.5" />}
                </button>
                <button type="button" aria-label={track.hidden ? "Show layer" : "Hide layer"} onClick={() => onTrack(track.id, { hidden: !track.hidden })} className="hover:text-[#141418]">
                  {track.hidden ? <EyeOff className="h-3.5 w-3.5 text-[#141418]" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
                <button type="button" aria-label={track.muted ? "Unmute layer" : "Mute layer"} onClick={() => onTrack(track.id, { muted: !track.muted })} className="hover:text-[#141418]">
                  {track.muted ? <VolumeX className="h-3.5 w-3.5 text-[#141418]" /> : <Volume2 className="h-3.5 w-3.5" />}
                </button>
              </div>

              <div
                data-lane-row={track.id}
                aria-label={`${TRACK_META[track.kind].label} layer`}
                className={cn("relative my-[3px] rounded-[10px] bg-[#f4f4f6]", track.hidden && "opacity-50")}
                style={{ width: total, height: ROW - 6 }}
                onPointerDown={(event) => {
                  if (event.target !== event.currentTarget) return;
                  onSelect(null);
                  onSeek(timeAt(event));
                }}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => onLaneDrop(event, track)}
              >
                {track.clips.map((clip) => {
                  const left = clip.start * pps;
                  const width = Math.max(10, clip.dur * pps);
                  const selected = clip.id === selectedId;
                  const color = clip.type === "video" || clip.type === "image" ? "transparent" : TRACK_COLORS[clip.type] || TRACK_COLORS.shape;
                  return (
                    <div
                      key={clip.id}
                      data-clip={clip.id}
                      title={clip.label || clip.text}
                      onPointerDown={(event) => startClipDrag(event, clip, track, "move")}
                      className={cn(
                        "group absolute inset-y-0 touch-none rounded-[10px]",
                        tool === "razor" ? "cursor-crosshair" : "cursor-grab",
                        selected && "z-10 ring-2 ring-[#141418]"
                      )}
                      style={{ left, width, background: color }}
                    >
                      <ClipBody clip={clip} width={width} />
                      {(clip.tin || clip.tout) && (
                        <span className="pointer-events-none absolute bottom-1 left-1 right-1 flex justify-between">
                          <span className={cn("h-1.5 w-1.5 rounded-full bg-white/90", !clip.tin && "opacity-0")} />
                          <span className={cn("h-1.5 w-1.5 rounded-full bg-white/90", !clip.tout && "opacity-0")} />
                        </span>
                      )}
                      {["left", "right"].map((edge) => (
                        <span
                          key={edge}
                          onPointerDown={(event) => startClipDrag(event, clip, track, edge)}
                          className={cn(
                            "absolute inset-y-0 z-20 flex w-2.5 cursor-ew-resize items-center justify-center",
                            edge === "left" ? "left-0" : "right-0",
                            selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                          )}
                        >
                          <span className="h-4 w-[3px] rounded-full bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.35)]" />
                        </span>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="pointer-events-none absolute bottom-0 top-0 z-30" style={{ left: playheadX }}>
            <span className="absolute -left-[6px] top-[14px] h-3 w-3 rounded-full border-2 border-[#141418] bg-white" />
            <span className="absolute -left-px top-[20px] bottom-0 w-[2px] bg-[#141418]" />
          </div>
        </div>
      </div>
    </div>
  );
}

function MicIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <rect x="6" y="1.5" width="4" height="8" rx="2" />
      <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.5" />
    </svg>
  );
}
