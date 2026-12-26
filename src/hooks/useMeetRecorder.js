import { useCallback, useEffect, useRef, useState } from "react";
import { bestGrid, initialsFor, tintFor } from "@/components/meet/room/room-utils";

const WIDTH = 1280;
const HEIGHT = 720;
const FPS = 20;
const GAP = 12;
const TYPES = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];

function drawTile(ctx, tile, video, box, contain) {
  const { x, y, w, h } = box;
  ctx.save();
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, 14);
  else ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = "#1f2229";
  ctx.fillRect(x, y, w, h);
  if (video?.videoWidth) {
    const fit = contain ? Math.min : Math.max;
    const scale = fit(w / video.videoWidth, h / video.videoHeight);
    const dw = video.videoWidth * scale;
    const dh = video.videoHeight * scale;
    ctx.drawImage(video, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  } else {
    const radius = Math.min(w, h) * 0.2;
    ctx.fillStyle = tintFor(tile.name);
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = `600 ${Math.round(radius * 0.8)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initialsFor(tile.name), x + w / 2, y + h / 2);
  }
  ctx.font = "500 15px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const label = contain ? `${tile.name} is presenting` : tile.name;
  const width = Math.min(ctx.measureText(label).width + 16, w - 16);
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(x + 8, y + h - 34, width, 26);
  ctx.fillStyle = "#fff";
  ctx.fillText(label, x + 16, y + h - 20, Math.max(10, width - 16));
  ctx.restore();
}

// Records the whole call on this device: every face and shared screen drawn on
// one canvas, every voice mixed into one track, saved as a .webm when it stops.
// `sceneRef.current` is { tiles: [{ id, name, video }], screen: { name, video } | null,
// audio: MediaStream[] }.
export default function useMeetRecorder(sceneRef) {
  const [recording, setRecording] = useState(false);
  const sessionRef = useRef(null);

  const stop = useCallback(() => {
    const recorder = sessionRef.current?.recorder;
    if (recorder && recorder.state !== "inactive") recorder.stop();
  }, []);

  const start = useCallback(() => {
    if (sessionRef.current) return false;
    const canvas = document.createElement("canvas");
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (typeof MediaRecorder === "undefined" || !canvas.captureStream || !AudioContextClass) return false;
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext("2d");
    const audio = new AudioContextClass();
    audio.resume().catch(() => {});
    const mix = audio.createMediaStreamDestination();
    const videos = new Map();
    const sources = new Map();

    const videoFor = (stream) => {
      if (!stream) return null;
      let video = videos.get(stream);
      if (!video) {
        video = document.createElement("video");
        video.muted = true;
        video.playsInline = true;
        video.srcObject = stream;
        videos.set(stream, video);
      }
      if (video.paused) video.play().catch(() => {});
      return video;
    };

    const draw = () => {
      const { tiles, screen, audio: voices } = sceneRef.current;
      const tracks = new Set(voices.flatMap((stream) => stream?.getAudioTracks() || []));
      for (const track of tracks) {
        if (sources.has(track) || track.readyState !== "live") continue;
        const source = audio.createMediaStreamSource(new MediaStream([track]));
        source.connect(mix);
        sources.set(track, source);
      }
      for (const [track, source] of sources) {
        if (tracks.has(track)) continue;
        source.disconnect();
        sources.delete(track);
      }
      const shown = new Set([screen?.video, ...tiles.map((tile) => tile.video)]);
      for (const [stream, video] of videos) {
        if (shown.has(stream)) continue;
        video.srcObject = null;
        videos.delete(stream);
      }

      ctx.fillStyle = "#0f1115";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      if (screen) {
        const strip = 220;
        const main = { x: GAP, y: GAP, w: WIDTH - strip - GAP * 3, h: HEIGHT - GAP * 2 };
        drawTile(ctx, screen, videoFor(screen.video), main, true);
        const each = Math.min((strip * 9) / 16, (HEIGHT - GAP * (tiles.length + 1)) / Math.max(1, tiles.length));
        tiles.forEach((tile, index) => {
          const box = { x: WIDTH - strip - GAP, y: GAP + index * (each + GAP), w: strip, h: each };
          drawTile(ctx, tile, videoFor(tile.video), box, false);
        });
        return;
      }
      const grid = bestGrid(tiles.length, WIDTH - GAP * 2, HEIGHT - GAP * 2, GAP);
      const top = (HEIGHT - grid.rows * grid.height - (grid.rows - 1) * GAP) / 2;
      tiles.forEach((tile, index) => {
        const row = Math.floor(index / grid.cols);
        const inRow = Math.min(grid.cols, tiles.length - row * grid.cols);
        const left = (WIDTH - inRow * grid.width - (inRow - 1) * GAP) / 2;
        const box = {
          x: left + (index % grid.cols) * (grid.width + GAP),
          y: top + row * (grid.height + GAP),
          w: grid.width,
          h: grid.height,
        };
        drawTile(ctx, tile, videoFor(tile.video), box, false);
      });
    };

    const output = canvas.captureStream(FPS);
    mix.stream.getAudioTracks().forEach((track) => output.addTrack(track));
    const mimeType = TYPES.find((type) => MediaRecorder.isTypeSupported(type));
    let recorder;
    try {
      recorder = new MediaRecorder(output, { ...(mimeType ? { mimeType } : {}), videoBitsPerSecond: 3000000 });
    } catch {
      audio.close().catch(() => {});
      return false;
    }
    const chunks = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size) chunks.push(event.data);
    };
    draw();
    const timer = setInterval(draw, 1000 / FPS);
    recorder.onstop = () => {
      clearInterval(timer);
      output.getTracks().forEach((track) => track.stop());
      videos.forEach((video) => {
        video.srcObject = null;
      });
      audio.close().catch(() => {});
      sessionRef.current = null;
      setRecording(false);
      const type = recorder.mimeType || "video/webm";
      const blob = new Blob(chunks, { type });
      if (!blob.size) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `reflectiq-meeting-${Date.now()}.${type.includes("mp4") ? "mp4" : "webm"}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    };
    recorder.start(1000);
    sessionRef.current = { recorder };
    setRecording(true);
    return true;
  }, [sceneRef]);

  useEffect(() => stop, [stop]);

  return { recording, start, stop };
}
