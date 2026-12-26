// Builders for the media-free templates: everything is drawn from shapes and
// type, so no template depends on a remote picture, clip or track.

import { STILL_SECONDS, makeClip, newProject, newTrack, ratioById, uid } from "@/lib/studio/project";

// A text box; `size` is a fraction of the canvas height.
export function text(content, x, y, w, h, size, style = {}, extra = {}) {
  return makeClip("text", {
    text: content,
    label: content.replace(/\n/g, " ").slice(0, 28),
    x,
    y,
    w,
    h,
    style: { font: "poppins", weight: 600, color: "#111114", align: "center", leading: 1.15, ...style, size },
    ...extra,
  });
}

export function shape(kind, x, y, w, h, fill, extra = {}) {
  return makeClip("shape", { shape: kind, label: kind === "ellipse" ? "Circle" : "Shape", x, y, w, h, fill, ...extra });
}

export const rect = (x, y, w, h, fill, extra) => shape("rect", x, y, w, h, fill, extra);
export const grad = (x, y, w, h, colors, gradDeg = 180, extra = {}) => shape("rect", x, y, w, h, undefined, { grad: colors, gradDeg, ...extra });
// `d` is a share of the width; the height follows so it stays round.
export const dot = (x, y, d, fill, extra = {}) => shape("ellipse", x, y, d, d, fill, { sq: true, ...extra });

const square = (clip, project) => {
  const placed = { ...clip };
  if (placed.sq) placed.h = (placed.w * project.w) / project.h;
  delete placed.sq;
  return placed;
};

function stillTracks(layers, project) {
  const tracks = layers.map((clip, z) => {
    const track = newTrack(clip.type === "text" ? "text" : "overlay");
    track.clips.push({ ...square(clip, project), start: 0, dur: STILL_SECONDS, z });
    return track;
  });
  ["effect", "text", "overlay", "audio"].forEach((kind) => {
    if (!tracks.some((track) => track.kind === kind)) tracks.push(newTrack(kind));
  });
  return tracks;
}

// A still design template; pass several `pages` for a multi-page one.
export function still({ id, name, category, desc, size, bg = "#ffffff", layers, pages }) {
  const dims = ratioById(size);
  return {
    id,
    name,
    category,
    desc,
    size,
    kind: "image",
    ratio: size,
    dims: `${dims.w} × ${dims.h}`,
    seconds: STILL_SECONDS,
    build: () => {
      const project = newProject({ name, ratio: size, bg, mode: "image" });
      const built = (pages || [{ bg, layers }]).map((page) => ({
        id: uid("pg"),
        bg: page.bg || bg,
        // Fresh ids on every build, so two uses never share a layer id.
        tracks: stillTracks(page.layers().map((clip) => ({ ...clip, id: uid() })), project),
      }));
      project.tracks = built[0].tracks;
      project.bg = built[0].bg;
      if (built.length > 1) {
        project.pages = built;
        project.page = 0;
      }
      return project;
    },
  };
}

// A timed template: scenes play one after another. A layer's `at` delays it
// inside its scene and `tin` overrides its entrance.
export function video({ id, name, desc, ratio, effect, scenes }) {
  const seconds = scenes.reduce((sum, scene) => sum + scene.dur, 0);
  return {
    id,
    name,
    category: "Video",
    kind: "video",
    ratio,
    seconds,
    desc,
    build: () => {
      const project = newProject({ name, ratio, bg: "#0b0b0d" });
      const lanes = { text: [], overlay: [] };
      let start = 0;
      scenes.forEach((scene, index) => {
        const count = { text: 0, overlay: 0 };
        const [first, second = first] = [].concat(scene.bg);
        const background = grad(0, 0, 1, 1, [first, second], 160, { label: `Scene ${index + 1}`, tin: index ? { type: scene.enter || "fade", dur: 0.5 } : null });
        [background, ...scene.layers()].forEach((layer) => {
          const kind = layer.type === "text" ? "text" : "overlay";
          const lane = count[kind]++;
          const { at = 0, ...clip } = layer;
          if (!lanes[kind][lane]) lanes[kind][lane] = newTrack(kind);
          const isBackground = kind === "overlay" && lane === 0;
          lanes[kind][lane].clips.push({
            ...square(clip, project),
            id: uid(),
            start: start + at,
            dur: scene.dur - at,
            tin: isBackground ? clip.tin : clip.tin || { type: kind === "text" ? "slideup" : "fade", dur: 0.6 },
          });
        });
        start += scene.dur;
      });
      const effects = newTrack("effect");
      if (effect) effects.clips.push(makeClip("effect", { effect, label: "Effect", start: 0, dur: seconds }));
      project.tracks = [effects, ...lanes.text, newTrack("main"), ...lanes.overlay, newTrack("audio")];
      if (!lanes.text.length) project.tracks.splice(1, 0, newTrack("text"));
      return project;
    },
  };
}
