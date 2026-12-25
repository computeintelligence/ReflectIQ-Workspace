import { AUDIO, TEXT_PRESETS, pickStock } from "@/lib/studio/library";
import { addClip, makeClip, projectDuration } from "@/lib/studio/project";

const AI_ASPECT = { "16:9": "16:9", "9:16": "9:16", "1:1": "1:1", "4:5": "4:5", "3:2": "16:9" };
export const aiAspect = (ratio) => AI_ASPECT[ratio] || "16:9";

function captionClip(text, start, dur) {
  const preset = TEXT_PRESETS.find((item) => item.id === "caption");
  return makeClip("text", {
    text,
    start,
    dur,
    label: text.slice(0, 28),
    x: 0.08,
    y: preset.y,
    w: 0.84,
    h: preset.h,
    style: { ...preset.style, anim: "rise" },
  });
}

// Turns a planned storyboard into clips appended after what the project already
// holds: one scene of footage (or an AI picture) with its caption on screen.
export async function appendStoryboard(project, { scenes, mode, seconds, music, makePicture }) {
  let next = project;
  const hasClips = project.tracks.some((track) => track.clips.length);
  const origin = hasClips ? projectDuration(project) : 0;
  const per = Math.max(1.5, seconds / scenes.length);
  const used = new Set();
  let firstId = null;

  for (let index = 0; index < scenes.length; index += 1) {
    const scene = scenes[index];
    const start = origin + index * per;
    let media = null;

    if (mode === "ai" && makePicture) {
      const url = await makePicture(scene.keywords || scene.caption).catch(() => "");
      if (url) media = { type: "image", src: url, thumb: url, label: `Scene ${index + 1}.png` };
    }
    if (!media) media = pickStock(scene.keywords || scene.caption, used, { prefer: mode === "ai" ? "image" : "video" });

    const base = {
      src: media.src,
      thumb: media.thumb,
      label: media.label,
      dur: per,
      tin: index ? { type: index % 2 ? "fade" : "slide", dur: 0.6 } : null,
    };
    const clip =
      media.type === "video"
        ? makeClip("video", { ...base, volume: 0 })
        : makeClip("image", { ...base, kenburns: true });

    const placed = addClip(next, clip, { kind: "main", at: start });
    next = placed.project;
    if (!firstId) firstId = placed.id;
    next = addClip(next, captionClip(scene.caption, start + 0.3, Math.max(1, per - 0.6)), { kind: "text", at: start + 0.3 }).project;
  }

  if (music) {
    const song = AUDIO[0];
    next = addClip(
      next,
      makeClip("audio", { src: song.src, label: song.label, start: origin, dur: scenes.length * per, volume: 0.55, tout: { type: "fade", dur: 1.2 } }),
      { kind: "audio", at: origin }
    ).project;
  }
  return { project: next, firstId };
}
