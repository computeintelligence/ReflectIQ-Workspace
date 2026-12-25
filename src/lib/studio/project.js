// The design studio's project model: a canvas size plus tracks of clips on a
// timeline. Everything here is pure — each operation returns a new project — so
// undo, redo and autosave are just a matter of keeping the previous objects.

export const RATIOS = [
  { id: "16:9", label: "16:9", name: "Landscape video", w: 1280, h: 720 },
  { id: "9:16", label: "9:16", name: "Reel / Story", w: 720, h: 1280 },
  { id: "1:1", label: "1:1", name: "Square post", w: 1080, h: 1080 },
  { id: "4:5", label: "4:5", name: "Portrait post", w: 864, h: 1080 },
  { id: "3:2", label: "3:2", name: "Photo", w: 1200, h: 800 },
];

export const ratioById = (id) => RATIOS.find((item) => item.id === id) || RATIOS[0];

export const KIND_ORDER = ["effect", "text", "main", "overlay", "audio"];

export const TRACK_META = {
  effect: { label: "Effects", accepts: ["effect"] },
  text: { label: "Text", accepts: ["text"] },
  main: { label: "Video", accepts: ["video", "image"] },
  overlay: { label: "Overlay", accepts: ["video", "image", "shape"] },
  audio: { label: "Audio", accepts: ["audio"] },
};

export const DEFAULT_KIND = {
  video: "main",
  image: "main",
  text: "text",
  shape: "overlay",
  effect: "effect",
  audio: "audio",
};

export const uid = (prefix = "c") => `${prefix}${Math.random().toString(36).slice(2, 9)}`;

const clone = (value) => structuredClone(value);
const EPS = 1e-6;

export const clipEnd = (clip) => clip.start + clip.dur;

export function newTrack(kind) {
  return { id: uid("t"), kind, locked: false, hidden: false, muted: false, clips: [] };
}

export function newProject({ name = "Untitled design", ratio = "16:9", bg = "#000000" } = {}) {
  const size = ratioById(ratio);
  return {
    v: 2,
    name,
    ratio: size.id,
    w: size.w,
    h: size.h,
    bg,
    tracks: KIND_ORDER.map(newTrack),
    markers: [],
    uploads: [],
  };
}

export function makeClip(type, props = {}) {
  return {
    id: uid(),
    type,
    start: 0,
    dur: 3,
    label: "",
    x: 0,
    y: 0,
    w: 1,
    h: 1,
    rot: 0,
    opacity: 1,
    volume: 1,
    trim: 0,
    filter: "none",
    tin: null,
    tout: null,
    ...props,
  };
}

export function allClips(project) {
  const out = [];
  project.tracks.forEach((track) => track.clips.forEach((clip) => out.push({ clip, track })));
  return out;
}

export function findClip(project, id) {
  if (!id) return null;
  for (const track of project.tracks) {
    const clip = track.clips.find((item) => item.id === id);
    if (clip) return { clip, track };
  }
  return null;
}

export function projectDuration(project) {
  let max = 0;
  allClips(project).forEach(({ clip }) => {
    max = Math.max(max, clipEnd(clip));
  });
  return Math.max(max, 1);
}

const isFree = (track, start, dur, ignoreId) =>
  !track.clips.some(
    (clip) => clip.id !== ignoreId && start < clipEnd(clip) - EPS && start + dur > clip.start + EPS
  );

const trackEnd = (track) => track.clips.reduce((max, clip) => Math.max(max, clipEnd(clip)), 0);

// Puts a clip on the first track of its kind that has room, adding a track when
// every one is busy. `append` places it after what the track already holds.
export function addClip(project, clip, { kind, at = 0, append = false } = {}) {
  const next = clone(project);
  const target = kind || DEFAULT_KIND[clip.type] || "overlay";
  let tracks = next.tracks.filter((track) => track.kind === target);
  if (!tracks.length) {
    const created = newTrack(target);
    const index = KIND_ORDER.indexOf(target);
    const after = next.tracks.findLastIndex((track) => KIND_ORDER.indexOf(track.kind) <= index);
    next.tracks.splice(after + 1, 0, created);
    tracks = [created];
  }

  let start = Math.max(0, append ? trackEnd(tracks[0]) : at);
  let host = tracks.find((track) => !track.locked && isFree(track, start, clip.dur));
  if (!host) {
    if (target === "main") {
      host = tracks[0];
      start = trackEnd(host);
    } else {
      host = newTrack(target);
      const last = next.tracks.findLastIndex((track) => track.kind === target);
      next.tracks.splice(last + 1, 0, host);
    }
  }

  const placed = { ...clip, start };
  host.clips.push(placed);
  host.clips.sort((a, b) => a.start - b.start);
  return { project: next, id: placed.id };
}

export function updateClip(project, id, patch) {
  const next = clone(project);
  const found = findClip(next, id);
  if (!found) return project;
  Object.assign(found.clip, patch);
  if (patch.style) found.clip.style = { ...(findClip(project, id).clip.style || {}), ...patch.style };
  return next;
}

export function moveClip(project, id, start, toTrackId) {
  const next = clone(project);
  const found = findClip(next, id);
  if (!found) return project;
  const { clip, track } = found;
  const target = toTrackId ? next.tracks.find((item) => item.id === toTrackId) : track;
  if (!target || target.locked || !TRACK_META[target.kind].accepts.includes(clip.type)) return project;
  const at = Math.max(0, start);
  if (!isFree(target, at, clip.dur, clip.id)) return project;
  track.clips = track.clips.filter((item) => item.id !== id);
  clip.start = at;
  target.clips.push(clip);
  target.clips.sort((a, b) => a.start - b.start);
  return next;
}

export function trimClip(project, id, edge, time, minDur = 0.3) {
  const next = clone(project);
  const found = findClip(next, id);
  if (!found) return project;
  const { clip, track } = found;
  const media = clip.type === "video" || clip.type === "audio";
  if (edge === "left") {
    const end = clipEnd(clip);
    let start = Math.min(Math.max(0, time), end - minDur);
    if (media) start = Math.max(start, clip.start - clip.trim);
    const delta = start - clip.start;
    const trimmed = { ...clip, start, dur: clip.dur - delta, trim: media ? clip.trim + delta : clip.trim };
    if (!isFree(track, trimmed.start, trimmed.dur, id)) return project;
    Object.assign(clip, trimmed);
  } else {
    let dur = Math.max(minDur, time - clip.start);
    if (media && clip.srcDur) dur = Math.min(dur, clip.srcDur - clip.trim);
    if (!isFree(track, clip.start, dur, id)) return project;
    clip.dur = dur;
  }
  return next;
}

export function splitClip(project, id, time) {
  const next = clone(project);
  const found = findClip(next, id);
  if (!found) return project;
  const { clip, track } = found;
  if (time <= clip.start + 0.1 || time >= clipEnd(clip) - 0.1) return project;
  const media = clip.type === "video" || clip.type === "audio";
  const tail = {
    ...clone(clip),
    id: uid(),
    start: time,
    dur: clipEnd(clip) - time,
    trim: media ? clip.trim + (time - clip.start) : clip.trim,
    tin: null,
  };
  clip.dur = time - clip.start;
  clip.tout = null;
  track.clips.push(tail);
  track.clips.sort((a, b) => a.start - b.start);
  return next;
}

export function deleteClip(project, id) {
  const next = clone(project);
  for (const track of next.tracks) track.clips = track.clips.filter((clip) => clip.id !== id);
  next.tracks = next.tracks.filter(
    (track, index, list) =>
      track.clips.length || list.findIndex((item) => item.kind === track.kind) === index
  );
  return next;
}

export function duplicateClip(project, id) {
  const found = findClip(project, id);
  if (!found) return { project, id: null };
  const { clip, track } = found;
  const copy = { ...clone(clip), id: uid(), start: clipEnd(clip) };
  return addClip(project, copy, { kind: track.kind, at: copy.start });
}

export function updateTrack(project, trackId, patch) {
  const next = clone(project);
  const track = next.tracks.find((item) => item.id === trackId);
  if (track) Object.assign(track, patch);
  return next;
}

export function resizeCanvas(project, ratioId) {
  const size = ratioById(ratioId);
  const next = clone(project);
  next.ratio = size.id;
  next.w = size.w;
  next.h = size.h;
  return next;
}

export function clipsAt(project, time) {
  return allClips(project).filter(
    ({ clip }) => time >= clip.start - EPS && time < clipEnd(clip) - EPS
  );
}

export function formatTime(seconds, withFrames = true) {
  const total = Math.max(0, seconds);
  const mins = Math.floor(total / 60);
  const secs = Math.floor(total % 60);
  const frames = Math.floor((total % 1) * 30);
  const pad = (n) => String(n).padStart(2, "0");
  return withFrames ? `00:${pad(mins)}:${pad(secs)}:${pad(frames)}` : `${pad(mins)}:${pad(secs)}`;
}

export function parseProject(raw) {
  try {
    const value = typeof raw === "string" ? JSON.parse(raw) : raw;
    return value && value.v === 2 && Array.isArray(value.tracks) ? value : null;
  } catch {
    return null;
  }
}
