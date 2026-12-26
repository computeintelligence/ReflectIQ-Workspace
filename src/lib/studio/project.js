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

// Sizes for still designs, in pixels. They share the canvas model with video
// ratios, so a still can be resized to any of these at any time.
export const IMAGE_SIZES = [
  { id: "ig-post", label: "Instagram post", name: "Instagram post", w: 1080, h: 1080, group: "Social" },
  { id: "ig-portrait", label: "Portrait post", name: "Portrait post", w: 1080, h: 1350, group: "Social" },
  { id: "ig-story", label: "Story", name: "Story / Reel cover", w: 1080, h: 1920, group: "Social" },
  { id: "fb-cover", label: "Facebook cover", name: "Facebook cover", w: 1640, h: 624, group: "Social" },
  { id: "x-header", label: "X / Twitter header", name: "X header", w: 1500, h: 500, group: "Social" },
  { id: "li-banner", label: "LinkedIn banner", name: "LinkedIn banner", w: 1584, h: 396, group: "Social" },
  { id: "pin", label: "Pinterest pin", name: "Pinterest pin", w: 1000, h: 1500, group: "Social" },
  { id: "yt-thumb", label: "YouTube thumbnail", name: "YouTube thumbnail", w: 1280, h: 720, group: "Video" },
  { id: "slide", label: "Presentation", name: "Presentation slide", w: 1920, h: 1080, group: "Documents" },
  { id: "poster", label: "Poster", name: "Poster (3:4)", w: 1080, h: 1440, group: "Print" },
  { id: "a4", label: "A4 flyer", name: "A4 flyer", w: 1240, h: 1754, group: "Print" },
  { id: "card", label: "Business card", name: "Business card", w: 1050, h: 600, group: "Print" },
  { id: "invite", label: "Invitation", name: "Invitation (5×7)", w: 1050, h: 1470, group: "Print" },
];

export const ratioById = (id) =>
  RATIOS.find((item) => item.id === id) || IMAGE_SIZES.find((item) => item.id === id) || RATIOS[0];

export const isImageProject = (project) => project?.mode === "image";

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

export function newProject({ name = "Untitled design", ratio = "16:9", bg = "#000000", mode } = {}) {
  const size = ratioById(ratio);
  return {
    v: 2,
    ...(mode ? { mode } : {}),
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

// A custom pixel size for a still design.
export function setCanvasSize(project, w, h) {
  const next = clone(project);
  next.w = Math.round(Math.min(4000, Math.max(100, w)));
  next.h = Math.round(Math.min(4000, Math.max(100, h)));
  next.ratio = "custom";
  return next;
}

// — Still designs. Every layer is a clip that lasts the whole (five second)
// design, stacked by `z`, so the video tools and renderer carry over unchanged.
export const STILL_SECONDS = 5;

const LAYER_KIND = { text: "text", effect: "effect" };

const zOf = (clip, fallback) => (Number.isFinite(clip.z) ? clip.z : fallback);

// Every picture, shape and text layer from the bottom of the stack to the top.
export function layersOf(project) {
  const list = [];
  let order = 0;
  project.tracks.forEach((track) =>
    track.clips.forEach((clip) => {
      if (clip.type === "effect" || clip.type === "audio") return;
      list.push({ clip, track, order: order++ });
    })
  );
  return list.sort((a, b) => zOf(a.clip, a.order) - zOf(b.clip, b.order) || a.order - b.order);
}

export function addLayer(project, clip, { z } = {}) {
  const top = layersOf(project).reduce((max, item, index) => Math.max(max, zOf(item.clip, index)), -1);
  const layer = { ...clip, start: 0, dur: STILL_SECONDS, z: z ?? top + 1 };
  return addClip(project, layer, { kind: LAYER_KIND[clip.type] || "overlay", at: 0 });
}

export function reorderLayer(project, id, where) {
  const next = clone(project);
  const ordered = layersOf(next).map((item) => item.clip);
  const from = ordered.findIndex((clip) => clip.id === id);
  if (from < 0) return project;
  const [moved] = ordered.splice(from, 1);
  const to =
    where === "front" ? ordered.length : where === "back" ? 0 : where === "up" ? Math.min(ordered.length, from + 1) : Math.max(0, from - 1);
  if (to === from) return project;
  ordered.splice(to, 0, moved);
  ordered.forEach((clip, index) => {
    clip.z = index;
  });
  return next;
}

export function duplicateLayer(project, id) {
  const found = findClip(project, id);
  if (!found) return { project, id: null };
  const copy = { ...clone(found.clip), id: uid(), x: Math.min(0.9, found.clip.x + 0.03), y: Math.min(0.9, found.clip.y + 0.03) };
  delete copy.z;
  return addLayer(project, copy);
}

// Turns a project built from timeline lanes into a still design: every clip
// lasts the whole design, gets its own layer, and is stacked by `z`.
export function toStill(project) {
  const source = clone(project);
  const drawn = ["main", "overlay", "text"];
  const tracks = [];
  let z = 0;
  drawn.forEach((kind) =>
    source.tracks.forEach((track) => {
      if (track.kind !== kind) return;
      track.clips.forEach((clip) => {
        const layer = newTrack(kind === "main" ? "overlay" : kind);
        layer.clips.push({
          ...clip,
          start: 0,
          dur: STILL_SECONDS,
          z: z++,
          tin: null,
          tout: null,
          ...(clip.type === "image" ? { kenburns: false } : {}),
        });
        tracks.push(layer);
      });
    })
  );
  source.tracks.forEach((track) => {
    if (track.kind !== "effect") return;
    track.clips.forEach((clip) => {
      const layer = newTrack("effect");
      layer.clips.push({ ...clip, start: 0, dur: STILL_SECONDS });
      tracks.push(layer);
    });
  });
  ["effect", "text", "overlay", "audio"].forEach((kind) => {
    if (!tracks.some((track) => track.kind === kind)) tracks.push(newTrack(kind));
  });
  return { ...source, mode: "image", tracks, markers: [] };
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

// — Pages (still designs). The open page's content lives in `tracks` and `bg`;
// `pages` keeps every page, and is brought up to date whenever pages change.
export const pageCount = (project) => project.pages?.length || 1;
export const activePage = (project) => project.page || 0;

function syncPages(project) {
  const next = clone(project);
  const pages = next.pages || [{ id: uid("pg") }];
  const index = Math.min(next.page || 0, pages.length - 1);
  pages[index] = { ...pages[index], tracks: next.tracks, bg: next.bg };
  next.pages = pages;
  next.page = index;
  return next;
}

function openPage(project, index) {
  const page = project.pages[index];
  return { ...project, page: index, tracks: clone(page.tracks), bg: page.bg };
}

export function pageView(project, index) {
  if (index === activePage(project) || !project.pages?.[index]) return project;
  return { ...project, tracks: project.pages[index].tracks, bg: project.pages[index].bg };
}

export function goToPage(project, index) {
  const synced = syncPages(project);
  if (index < 0 || index >= synced.pages.length) return project;
  return openPage(synced, index);
}

export function addPage(project) {
  const synced = syncPages(project);
  const at = synced.page + 1;
  synced.pages.splice(at, 0, { id: uid("pg"), tracks: newProject({ mode: project.mode }).tracks, bg: project.bg });
  return openPage(synced, at);
}

export function duplicatePage(project) {
  const synced = syncPages(project);
  const at = synced.page + 1;
  const copy = clone(synced.pages[synced.page]);
  copy.id = uid("pg");
  copy.tracks.forEach((track) => {
    track.id = uid("t");
    track.clips.forEach((clip) => {
      clip.id = uid();
    });
  });
  synced.pages.splice(at, 0, copy);
  return openPage(synced, at);
}

// Plays every page back to back as one video: each page becomes a scene that
// starts where the previous one ends, on shared lanes. Used once footage joins
// a multi-page design, so the video editor, playback and export show them all.
export function mergePages(project) {
  const synced = syncPages(project);
  if (synced.pages.length < 2) return project;
  const tracks = [];
  let offset = 0;
  synced.pages.forEach((page) => {
    const used = new Set();
    let length = 0;
    page.tracks.forEach((source) => {
      if (!source.clips.length) return;
      let lane = tracks.find((track) => track.kind === source.kind && !used.has(track));
      if (!lane) {
        lane = { ...clone(source), id: uid("t"), clips: [] };
        tracks.push(lane);
      }
      used.add(lane);
      source.clips.forEach((clip) => {
        lane.clips.push({ ...clone(clip), start: clip.start + offset });
        length = Math.max(length, clipEnd(clip));
      });
    });
    offset += Math.max(length, STILL_SECONDS);
  });
  // Lanes for every kind stay available, even if no page used one.
  newProject({ mode: synced.mode }).tracks.forEach((empty) => {
    if (!tracks.some((track) => track.kind === empty.kind)) tracks.push(empty);
  });
  const first = synced.pages[0];
  return { ...synced, tracks, bg: first.bg, page: 0, pages: [{ id: first.id, tracks: clone(tracks), bg: first.bg }] };
}

export function deletePage(project) {
  const synced = syncPages(project);
  if (synced.pages.length < 2) return project;
  synced.pages.splice(synced.page, 1);
  return openPage(synced, Math.max(0, synced.page - 1));
}
