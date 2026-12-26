import { createContext } from "react";
import { allClips, clipEnd, findClip, projectDuration } from "@/lib/studio/project";

// Lets asset thumbnails anywhere in the side panels offer "more options".
export const AssetActions = createContext(null);

// Footage or music gives a design a running time: play, the video editor and video export.
export const hasMedia = (project) => project.tracks.some((track) => track.clips.some((clip) => clip.type === "video" || clip.type === "audio"));

// A design's layers share one length. When a change makes the design longer
// (a video or music arrives), the layers that spanned all of it — and any new
// ones — are stretched to match. Trimmed layers are left alone.
export function stretchStill(before, after) {
  const was = projectDuration(before);
  const length = Math.max(was, projectDuration(after));
  const known = new Set(allClips(before).map(({ clip }) => clip.id));
  const next = structuredClone(after);
  allClips(next).forEach(({ clip }) => {
    if (clip.type === "video" || clip.type === "audio") return;
    if (!known.has(clip.id) || (clip.start === 0 && clipEnd(clip) >= was - 0.01)) {
      clip.start = 0;
      clip.dur = length;
    }
  });
  return next;
}

// Timeline designs draw by lane, so layer order there means moving the clip's
// lane among the lanes of the same kind. Returns the same project if it can't.
export function reorderLane(project, id, where) {
  const found = findClip(project, id);
  if (!found) return project;
  const { track } = found;
  const lanes = project.tracks.filter((item) => item.kind === track.kind && item.clips.length);
  const from = lanes.indexOf(track);
  const to =
    where === "front" ? lanes.length - 1 : where === "back" ? 0 : where === "up" ? Math.min(lanes.length - 1, from + 1) : Math.max(0, from - 1);
  if (to === from) return project;
  const tracks = project.tracks.filter((item) => item !== track);
  const anchor = tracks.indexOf(lanes[to]);
  tracks.splice(to > from ? anchor + 1 : anchor, 0, track);
  return { ...project, tracks };
}
