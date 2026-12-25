import { drawFrame } from "@/lib/studio/render";
import { projectDuration } from "@/lib/studio/project";

export function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export const fileSlug = (value) =>
  String(value || "design")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50) || "design";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function canvasFor(project, scale = 1) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(project.w * scale);
  canvas.height = Math.round(project.h * scale);
  return canvas;
}

// A still of the frame under the playhead.
export async function exportFrame(project, time, pool, type = "image/png", scale = 1) {
  // Footage needs to be parked on the frame before it can be drawn.
  pool.sync(project, time, false);
  await wait(250);
  const canvas = canvasFor(project, scale);
  const ctx = canvas.getContext("2d");
  if (type === "image/jpeg") {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  drawFrame(ctx, project, time, pool);
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The frame came out empty."))), type, 0.92);
    } catch {
      reject(new Error("One of the files in this design blocks exporting. Remove it or upload your own copy."));
    }
  });
}

const MIME_CHOICES = [
  ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "mp4"],
  ["video/webm;codecs=vp9,opus", "webm"],
  ["video/webm;codecs=vp8,opus", "webm"],
  ["video/webm", "webm"],
];

// Records the whole timeline in real time into a video file, sound included.
export async function exportVideo(project, pool, { onProgress, signal } = {}) {
  if (typeof MediaRecorder === "undefined") throw new Error("This browser can't record video. Try Chrome or Edge.");
  const choice = MIME_CHOICES.find(([mime]) => MediaRecorder.isTypeSupported(mime));
  if (!choice) throw new Error("This browser can't record video. Try Chrome or Edge.");

  const canvas = canvasFor(project);
  const ctx = canvas.getContext("2d");
  const duration = projectDuration(project);

  pool.sync(project, 0, false);
  drawFrame(ctx, project, 0, pool);
  try {
    canvas.getContext("2d").getImageData(0, 0, 1, 1);
  } catch {
    throw new Error("One of the files in this design blocks exporting. Remove it or upload your own copy.");
  }
  await wait(500);

  const stream = canvas.captureStream(30);
  const audio = pool.captureAudio();
  audio?.getAudioTracks().forEach((track) => stream.addTrack(track));
  pool.graph?.context?.resume?.();

  const recorder = new MediaRecorder(stream, { mimeType: choice[0], videoBitsPerSecond: 6_000_000 });
  const chunks = [];
  recorder.ondataavailable = (event) => event.data.size && chunks.push(event.data);
  const finished = new Promise((resolve) => {
    recorder.onstop = resolve;
  });

  recorder.start(250);
  const started = performance.now();
  await new Promise((resolve) => {
    const tick = () => {
      const time = (performance.now() - started) / 1000;
      if (signal?.aborted || time >= duration) {
        resolve();
        return;
      }
      pool.sync(project, time, true);
      drawFrame(ctx, project, time, pool);
      onProgress?.(time / duration);
      requestAnimationFrame(tick);
    };
    tick();
  });
  recorder.stop();
  await finished;
  pool.pauseAll();
  stream.getTracks().forEach((track) => track.stop());

  if (signal?.aborted) throw new Error("Export cancelled.");
  return { blob: new Blob(chunks, { type: choice[0].split(";")[0] }), ext: choice[1], skippedAudio: pool.unrecordable() };
}
