import { clipEnd } from "@/lib/studio/project";

// Holds the loaded pictures, footage and sound the renderer draws from, and
// keeps playing footage in step with the timeline's clock.

const durations = new Map();

export function probeDuration(src, kind = "video") {
  if (durations.has(src)) return durations.get(src);
  const promise = new Promise((resolve) => {
    const el = document.createElement(kind === "audio" ? "audio" : "video");
    const done = (value) => {
      el.removeAttribute("src");
      el.load();
      resolve(value);
    };
    const timer = setTimeout(() => done(0), 6000);
    el.preload = "metadata";
    el.onloadedmetadata = () => {
      clearTimeout(timer);
      done(Number.isFinite(el.duration) ? el.duration : 0);
    };
    el.onerror = () => {
      clearTimeout(timer);
      done(0);
    };
    el.src = src;
  });
  durations.set(src, promise);
  return promise;
}

export class MediaPool {
  constructor(onUpdate) {
    this.onUpdate = onUpdate;
    this.images = new Map();
    this.videos = new Map();
    this.audios = new Map();
    this.graph = null;
  }

  image(src) {
    if (!src) return null;
    let entry = this.images.get(src);
    if (!entry) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      entry = { img, ready: false };
      img.onload = () => {
        entry.ready = true;
        this.onUpdate?.();
      };
      img.onerror = () => this.onUpdate?.();
      img.src = src;
      this.images.set(src, entry);
    }
    return entry.ready ? entry.img : null;
  }

  element(map, clip, tag) {
    let el = map.get(clip.id);
    if (el && el.dataset.src !== clip.src) {
      el.pause();
      map.delete(clip.id);
      el = null;
    }
    if (!el) {
      el = document.createElement(tag);
      el.crossOrigin = "anonymous";
      el.preload = "auto";
      el.dataset.src = clip.src;
      if (tag === "video") el.playsInline = true;
      el.addEventListener("seeked", () => this.onUpdate?.());
      el.addEventListener("loadeddata", () => this.onUpdate?.());
      // A host without CORS headers refuses a cross-origin load; fall back to a
      // plain load, which still plays but can't be recorded into an export.
      el.addEventListener("error", () => {
        if (el.dataset.nocors) return;
        el.dataset.nocors = "1";
        el.removeAttribute("crossorigin");
        el.src = clip.src;
      });
      el.src = clip.src;
      map.set(clip.id, el);
      this.graph?.attach(el);
    }
    return el;
  }

  video(clip) {
    return this.element(this.videos, clip, "video");
  }

  // Moves every media element to where the clock says it should be.
  sync(project, time, playing) {
    const live = new Set();
    project.tracks.forEach((track) => {
      track.clips.forEach((clip) => {
        if (clip.type !== "video" && clip.type !== "audio") return;
        live.add(clip.id);
        const map = clip.type === "video" ? this.videos : this.audios;
        const active = time >= clip.start && time < clipEnd(clip) && !track.hidden;
        const near = time >= clip.start - 2 && time < clipEnd(clip);
        if (!active && !near) {
          map.get(clip.id)?.pause();
          return;
        }
        const el = this.element(map, clip, clip.type === "video" ? "video" : "audio");
        const target = clip.trim + Math.max(0, time - clip.start);
        el.muted = Boolean(track.muted);
        el.volume = Math.min(1, Math.max(0, clip.volume ?? 1));
        if (!active) {
          if (Math.abs(el.currentTime - clip.trim) > 0.2) el.currentTime = clip.trim;
          el.pause();
          return;
        }
        if (playing) {
          if (Math.abs(el.currentTime - target) > 0.3) el.currentTime = target;
          if (el.paused) el.play().catch(() => {});
        } else {
          el.pause();
          if (Math.abs(el.currentTime - target) > 0.04) el.currentTime = target;
        }
      });
    });
    [this.videos, this.audios].forEach((map) => {
      map.forEach((el, id) => {
        if (!live.has(id)) {
          el.pause();
          map.delete(id);
        }
      });
    });
  }

  pauseAll() {
    this.videos.forEach((el) => el.pause());
    this.audios.forEach((el) => el.pause());
  }

  // Routes every element through one audio graph so an export can record sound.
  captureAudio() {
    if (this.graph) return this.graph.stream;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return null;
    const context = new Context();
    const destination = context.createMediaStreamDestination();
    const attached = new WeakSet();
    this.graph = {
      stream: destination.stream,
      context,
      attach: (el) => {
        if (attached.has(el) || el.dataset.nocors) return;
        attached.add(el);
        try {
          const source = context.createMediaElementSource(el);
          source.connect(destination);
          source.connect(context.destination);
        } catch {
          // An element already routed elsewhere keeps playing normally.
        }
      },
    };
    this.videos.forEach((el) => this.graph.attach(el));
    this.audios.forEach((el) => this.graph.attach(el));
    return destination.stream;
  }

  // Audio that plays in the preview but can't be recorded into an export.
  unrecordable() {
    return [...this.audios.values()].filter((el) => el.dataset.nocors).length;
  }

  dispose() {
    this.pauseAll();
    this.videos.clear();
    this.audios.clear();
    this.images.clear();
    this.graph?.context?.close?.().catch(() => {});
    this.graph = null;
  }
}
