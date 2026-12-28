import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useNavigate } from "@tanstack/react-router";
import ElementMenu from "@/components/designstudio/ElementMenu";
import MobileBar from "@/components/designstudio/MobileBar";
import { AssetActions, hasMedia, reorderLane, stretchStill } from "@/components/designstudio/media-helpers";
import { backend } from "@/api/backend";
import ImageLeftPanel from "@/components/designstudio/ImagePanels";
import LeftPanel from "@/components/designstudio/LeftPanel";
import PageControls from "@/components/designstudio/PageControls";
import RightPanel from "@/components/designstudio/RightPanel";
import Stage from "@/components/designstudio/Stage";
import StillBar from "@/components/designstudio/StillBar";
import StudioRail from "@/components/designstudio/StudioRail";
import StudioPages from "@/components/designstudio/StudioPages";
import useDesignSave from "@/components/designstudio/useDesignSave";
import Timeline from "@/components/designstudio/Timeline";
import TopBar from "@/components/designstudio/TopBar";
import useHistory from "@/components/designstudio/useHistory";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { useBrand } from "@/lib/studio/brand";
import { downloadBlob, exportFrame, exportVideo, fileSlug } from "@/lib/studio/export";
import { FONTS, TEXT_PRESETS, effectById } from "@/lib/studio/library";
import { loadStudioFonts } from "@/lib/studio/fonts";
import { MediaPool, probeDuration } from "@/lib/studio/media";
import {
  STILL_SECONDS,
  addClip,
  addLayer,
  addPage,
  deletePage,
  duplicatePage,
  goToPage,
  deleteClip,
  duplicateClip,
  duplicateLayer,
  findClip,
  isImageProject,
  layersOf,
  makeClip,
  mergePages,
  pageCount,
  projectDuration,
  reorderLayer,
  resizeCanvas,
  setCanvasSize,
  splitClip,
  uid,
  updateClip,
  updateTrack,
} from "@/lib/studio/project";
import { saveDesign } from "@/lib/studio/storage";
import { canvasToBlob, inpaint, loadImage, recognizeText, removeBackground, splitPieces, warmUp } from "@/lib/studio/cutout";
import { drawCover } from "@/lib/studio/render";
import useReflectIQStudio from "@/hooks/useReflectIQStudio";

const STEP = 1 / 30;

async function videoPoster(file) {
  const url = URL.createObjectURL(file);
  try {
    const video = document.createElement("video");
    video.muted = true;
    video.preload = "auto";
    video.src = url;
    await new Promise((resolve, reject) => {
      video.onloadeddata = resolve;
      video.onerror = reject;
    });
    video.currentTime = Math.min(0.5, (video.duration || 1) / 2);
    await new Promise((resolve) => {
      video.onseeked = resolve;
    });
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = Math.round((320 * video.videoHeight) / video.videoWidth) || 180;
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.8));
    if (!blob) return "";
    const { file_url } = await backend.integrations.Core.UploadPublicFile({
      file: new File([blob], "poster.jpg", { type: "image/jpeg" }),
    });
    return file_url;
  } catch {
    return "";
  } finally {
    URL.revokeObjectURL(url);
  }
}

// The full studio: toolkit on the left, preview in the middle, AI tools and the
// inspector on the right, and the timeline underneath.
export default function Editor({ row, initialProject }) {
  const history = useHistory(initialProject);
  const { project, commit, live, mark } = history;
  const [brand, updateBrand] = useBrand();

  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const still = isImageProject(project);
  // The bottom editor is for video work: timeline designs start with it open,
  // other designs open it from "Edit as video".
  const [videoOpen, setVideoOpen] = useState(!still);
  const [menu, setMenu] = useState(null);
  const [copied, setCopied] = useState(null);
  const replaceRef = useRef(null);
  const replaceId = useRef(null);
  const motion = !still || hasMedia(project);
  const showTimeline = videoOpen && motion;
  // The rail's pages (Home, Projects, Audio…) open in the left panel.
  const [section, setSection] = useState(null);
  const navigate = useNavigate();
  const [leftTab, setLeftTab] = useState(still ? "templates" : "media");
  const [rightTab, setRightTab] = useState("assistant");
  const [aiOpen, setAiOpen] = useState(false);
  const [magic, setMagic] = useState(null);
  const [tool, setTool] = useState("select");
  const [snap, setSnap] = useState(true);
  const [panels, setPanels] = useState(() => (typeof window === "undefined" ? true : window.innerWidth >= 960));
  // A phone has no room for two side columns: the studio's bar opens one at a time.
  const isMobile = useIsMobile();
  const [mobilePanel, setMobilePanel] = useState(null);
  const [tick, setTick] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [save, retrySave] = useDesignSave({ id: row.id, owned: Boolean(row.design?.owned), project, at: row.updated_date });

  const projectRef = useRef(project);
  const timeRef = useRef(0);
  const exportingRef = useRef(false);
  const textRef = useRef(null);
  const selectedRef = useRef(null);
  const recorder = useRef(null);
  projectRef.current = project;
  timeRef.current = time;

  const pool = useMemo(() => new MediaPool(() => setTick((value) => value + 1)), []);
  useEffect(() => () => pool.dispose(), [pool]);
  // Web fonts arrive after the first paint, so repaint once they are ready.
  useEffect(() => {
    let alive = true;
    loadStudioFonts().then(() => alive && setTick((value) => value + 1));
    return () => {
      alive = false;
    };
  }, []);

  const duration = projectDuration(project);
  const found = findClip(project, selectedId);
  selectedRef.current = selectedId;
  const selected = found ? { ...found.clip, locked: found.track.locked } : null;
  // Fetch the cut-out model and text reader ahead of time once a picture is picked.
  const pictureSelected = selected?.type === "image";
  useEffect(() => {
    if (pictureSelected) warmUp();
  }, [pictureSelected]);

  // — Playback clock.
  useEffect(() => {
    if (!playing) return undefined;
    let frame;
    let last = performance.now();
    const loop = (now) => {
      const next = timeRef.current + (now - last) / 1000;
      last = now;
      if (next >= projectDuration(projectRef.current)) {
        setPlaying(false);
        setTime(0);
        return;
      }
      timeRef.current = next;
      setTime(next);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  // Keep footage and sound in step with the clock.
  useEffect(() => {
    if (exportingRef.current) return;
    pool.sync(project, time, playing);
  }, [pool, project, time, playing, tick]);

  useEffect(() => {
    if (!playing) pool.pauseAll();
  }, [playing, pool]);

  // — Selection and seeking.
  const select = useCallback((id, options = {}) => {
    setSelectedId(id);
    if (id && options.openEditor) setAiOpen(false);
  }, []);

  const seek = useCallback((value) => {
    const next = Math.max(0, Math.min(value, projectDuration(projectRef.current)));
    timeRef.current = next;
    setTime(next);
  }, []);

  // Applies a pure project change and returns the id it created, if any.
  const place = useCallback(
    (build) => {
      const before = projectRef.current;
      const result = build(before);
      const next = result.project || result;
      const applied = isImageProject(before) ? stretchStill(before, next) : next;
      // Kept current so a follow-up step (e.g. "Edit as video") sees the new clip.
      projectRef.current = applied;
      commit(applied);
      return result.id;
    },
    [commit]
  );

  // Adds a layer to a still design, or a clip to the lane it belongs on.
  const put = useCallback(
    (clip, kind, options = {}) =>
      place((p) => (isImageProject(p) ? addLayer(p, clip) : addClip(p, clip, { kind, at: timeRef.current, ...options }))),
    [place]
  );

  // A still design with several pages becomes one video once footage joins it:
  // its pages play back to back, so none drops out of the timeline.
  const mergeIntoVideo = useCallback(() => {
    const current = projectRef.current;
    if (!isImageProject(current) || pageCount(current) < 2 || !hasMedia(current)) return false;
    const merged = mergePages(current);
    projectRef.current = merged;
    commit(merged);
    toast.success("Pages merged into one video", { description: "Each page plays in order on the timeline. Undo keeps them as pages." });
    return true;
  }, [commit]);

  // — Adding things.
  const addMedia = useCallback(
    async (item) => {
      if (isImageProject(projectRef.current)) {
        if (item.type === "audio") {
          const length = (await probeDuration(item.src, "audio")) || 30;
          const dur = Math.min(length, Math.max(10, projectDuration(projectRef.current)));
          const sound = makeClip("audio", { src: item.src, label: item.label, dur, srcDur: length, volume: 0.7 });
          const soundId = place((p) => addClip(p, sound, { kind: "audio", at: 0 }));
          setVideoOpen(true);
          setSelectedId(soundId);
          toast.success("Music added");
          return soundId;
        }
        const isVideo = item.type === "video";
        const length = isVideo ? (await probeDuration(item.src, "video")) || 6 : 0;
        const size = await new Promise((resolve) => {
          if (isVideo) {
            const video = document.createElement("video");
            video.preload = "metadata";
            video.onloadedmetadata = () => resolve({ w: video.videoWidth || 16, h: video.videoHeight || 9 });
            video.onerror = () => resolve({ w: 16, h: 9 });
            video.src = item.src;
            return;
          }
          const img = new Image();
          img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
          img.onerror = () => resolve({ w: 4, h: 3 });
          img.src = item.src;
        });
        const canvas = projectRef.current;
        const first = layersOf(canvas).length === 0;
        let w = first ? 1 : 0.6;
        let h = (w * canvas.w * (size.h / size.w)) / canvas.h;
        if (!first && h > 0.8) {
          h = 0.8;
          w = (h * canvas.h * (size.w / size.h)) / canvas.w;
        }
        // A tall video on an empty page fills the page, so its frame stays on screen.
        if (isVideo && h > 1) h = 1;
        const clip = makeClip(isVideo ? "video" : "image", {
          src: item.src,
          thumb: isVideo ? item.thumb : item.thumb || item.src,
          label: item.label,
          ...(isVideo ? { srcDur: length, volume: 1 } : { kenburns: false }),
          x: first ? 0 : (1 - w) / 2,
          y: first ? (1 - h) / 2 : (1 - h) / 2,
          w,
          h,
        });
        // A video keeps its own length; everything else spans the design.
        const id = isVideo
          ? place((p) => {
              const added = addLayer(p, clip);
              const placed = findClip(added.project, added.id).clip;
              placed.dur = Math.min(length, 30);
              return added;
            })
          : put(clip, "overlay");
        if (isVideo && mergeIntoVideo()) seek(findClip(projectRef.current, id)?.clip.start ?? 0);
        setSelectedId(id);
        setAiOpen(false);
        return id;
      }
      if (item.type === "audio") {
        const length = (await probeDuration(item.src, "audio")) || 30;
        const dur = Math.min(length, Math.max(8, projectDuration(projectRef.current)));
        place((p) =>
          addClip(p, makeClip("audio", { src: item.src, label: item.label, dur, srcDur: length, volume: 0.7 }), { kind: "audio", at: timeRef.current })
        );
        toast.success("Music added");
        return undefined;
      }
      if (item.type === "video") {
        const length = (await probeDuration(item.src, "video")) || 6;
        const clip = makeClip("video", { src: item.src, thumb: item.thumb, label: item.label, dur: Math.min(length, 30), srcDur: length, volume: 1 });
        const id = place((p) => addClip(p, clip, { kind: "main", append: true }));
        seek(findClip(projectRef.current, id)?.clip.start ?? timeRef.current);
        setSelectedId(id);
        return id;
      }
      const clip = makeClip("image", { src: item.src, thumb: item.thumb || item.src, label: item.label, dur: 4, kenburns: false });
      return place((p) => addClip(p, clip, { kind: "main", append: true }));
    },
    [place, put, seek, mergeIntoVideo]
  );

  const importFile = useCallback(
    async (file) => {
      const type = file.type.startsWith("video") ? "video" : file.type.startsWith("audio") ? "audio" : file.type.startsWith("image") ? "image" : "file";
      if (file.size > 200 * 1024 * 1024) {
        toast.error("That file is over 200 MB. Try a smaller one.");
        return;
      }
      setUploading(true);
      try {
        const { file_url } = await backend.integrations.Core.UploadPublicFile({ file });
        const item = { id: uid("up"), type, label: file.name, src: file_url, size: file.size, thumb: type === "image" ? file_url : undefined };
        if (type === "video") {
          item.dur = await probeDuration(file_url, "video");
          item.thumb = await videoPoster(file);
        }
        commit((p) => ({ ...p, uploads: [item, ...(p.uploads || [])] }));
        if (type === "file") {
          toast.success(`${file.name} uploaded`);
        } else {
          await addMedia(item);
          toast.success(`${file.name} imported`);
        }
      } catch (error) {
        toast.error(error?.message || "We couldn't upload that file.");
      } finally {
        setUploading(false);
      }
    },
    [addMedia, commit]
  );

  const uploadBlob = useCallback(async (blob, name) => {
    const { file_url } = await backend.integrations.Core.UploadPublicFile({ file: new File([blob], name, { type: "image/png" }) });
    return file_url;
  }, []);

  // Takes the background off the selected picture.
  const removeBg = useCallback(
    async (id) => {
      const found = findClip(projectRef.current, id);
      if (!found || found.clip.type !== "image") {
        toast("Select a picture first");
        return;
      }
      setMagic("Preparing…");
      try {
        const blob = await removeBackground(found.clip.src, { onStatus: setMagic });
        setMagic("Saving the result…");
        const url = await uploadBlob(blob, `${(found.clip.label || "picture").replace(/\.[^.]+$/, "")}-no-bg.png`);
        commit((p) => updateClip(p, id, { src: url, thumb: url, label: `${found.clip.label || "Picture"} (no background)` }));
        toast.success("Background removed");
      } catch (error) {
        toast.error(error?.message || "We couldn't remove the background.");
      } finally {
        setMagic(null);
      }
    },
    [commit, uploadBlob]
  );

  // Takes the selected picture apart: a clean background, each object and each
  // line of text as its own layer. Moving or deleting one leaves no trace.
  const extractObjects = useCallback(
    async (id) => {
      const found = findClip(projectRef.current, id);
      if (!found || found.clip.type !== "image") {
        toast("Select a picture first");
        return;
      }
      const source = found.clip;
      const canvasSize = projectRef.current;
      setMagic("Preparing…");
      try {
        const origImg = await loadImage(source.src);
        const boxW = Math.max(1, source.w * canvasSize.w);
        const boxH = Math.max(1, source.h * canvasSize.h);
        const k = Math.min(1, 1200 / Math.max(boxW, boxH));
        const cw = Math.max(1, Math.round(boxW * k));
        const ch = Math.max(1, Math.round(boxH * k));
        const frame = (img) => {
          const surface = document.createElement("canvas");
          surface.width = cw;
          surface.height = ch;
          drawCover(surface.getContext("2d"), img, img.naturalWidth, img.naturalHeight, cw, ch, {
            fit: source.fit,
            crop: source.crop,
            flipX: source.flipX,
            flipY: source.flipY,
          });
          return surface;
        };
        const base = frame(origImg);
        setMagic("Finding objects and reading text…");
        // The cut-out and the text reader work at the same time.
        const [blob, lines0] = await Promise.all([
          removeBackground(source.src, { onStatus: setMagic }),
          recognizeText(base).catch(() => {
            toast("Text couldn't be read this time — the objects and background were still extracted.");
            return [];
          }),
        ]);
        let lines = lines0;
        const surface = frame(await loadImage(URL.createObjectURL(blob)));
        // The cut-out model counts lettering as part of the picture; take it
        // out of the objects so it only comes back as editable text.
        const sctx = surface.getContext("2d", { willReadFrequently: true });
        sctx.globalCompositeOperation = "destination-out";
        lines.forEach((line) => sctx.fillRect(line.x - 2, line.y - 2, line.w + 4, line.h + 4));
        sctx.globalCompositeOperation = "source-over";
        const pieces = splitPieces(surface);

        setMagic("Cleaning the background…");
        const clean = inpaint(base, surface, lines);
        setMagic("Saving the pieces…");
        const [baseUrl, ...urls] = await Promise.all([
          canvasToBlob(clean).then((b) => uploadBlob(b, "background.png")),
          ...pieces.map((piece, i) => canvasToBlob(piece.canvas).then((b) => uploadBlob(b, `extracted-${i + 1}.png`))),
        ]);
        await loadStudioFonts();
        const meter = document.createElement("canvas").getContext("2d");

        const angle = ((source.rot || 0) * Math.PI) / 180;
        const centre = { x: (source.x + source.w / 2) * canvasSize.w, y: (source.y + source.h / 2) * canvasSize.h };
        const place = (px, py, pw, ph) => {
          const dx = ((px + pw / 2) / cw - 0.5) * boxW;
          const dy = ((py + ph / 2) / ch - 0.5) * boxH;
          const cx = centre.x + dx * Math.cos(angle) - dy * Math.sin(angle);
          const cy = centre.y + dx * Math.sin(angle) + dy * Math.cos(angle);
          const w = (pw / cw) * source.w;
          const h = (ph / ch) * source.h;
          return { x: cx / canvasSize.w - w / 2, y: cy / canvasSize.h - h / 2, w, h };
        };

        const clips = [];
        for (let i = 0; i < pieces.length; i += 1) {
          const piece = pieces[i];
          const url = urls[i];
          clips.push(
            makeClip("image", {
              src: url,
              thumb: url,
              label: `Object ${i + 1}`,
              ...place(piece.x, piece.y, piece.w, piece.h),
              rot: source.rot || 0,
              opacity: source.opacity ?? 1,
              adjust: source.adjust,
              fit: "contain",
              kenburns: false,
              start: source.start,
              dur: source.dur,
            })
          );
        }
        lines.forEach((line) => {
          const box = place(line.x, line.y, line.w, line.h);
          // Size the lettering so it spans the same width the original did.
          const realW = line.w * (boxW / cw);
          meter.font = `${line.bold ? 700 : 500} 100px ${FONTS.sans.css}`;
          const fitted = (100 * realW) / Math.max(1, meter.measureText(line.text).width);
          const px = Math.max(6, Math.min(fitted, line.h * (boxH / ch) * 1.15));
          const padN = (px * 0.4) / canvasSize.w;
          clips.push(
            makeClip("text", {
              text: line.text,
              label: line.text.slice(0, 28),
              x: box.x - padN,
              y: box.y - box.h * 0.15,
              w: box.w * 1.12 + padN * 2,
              h: box.h * 1.3,
              rot: source.rot || 0,
              style: { font: "sans", size: px / canvasSize.h, weight: line.bold ? 700 : 500, color: line.color, align: "left" },
              start: source.start,
              dur: source.dur,
            })
          );
        });
        commit((p) =>
          clips.reduce((acc, clip) => {
            const result = isImageProject(acc) ? addLayer(acc, clip) : addClip(acc, clip, { kind: clip.type === "text" ? "text" : "overlay", at: clip.start });
            return result.project || result;
          }, updateClip(p, id, { src: baseUrl, thumb: baseUrl, crop: null, flipX: false, flipY: false, fit: "contain", label: `${source.label || "Picture"} (background)` }))
        );
        if (clips.length) setSelectedId(clips[0].id);
        toast.success(
          `Extracted ${pieces.length} ${pieces.length === 1 ? "object" : "objects"} and ${lines.length} text ${lines.length === 1 ? "line" : "lines"}`,
          { description: "Drag, edit or delete any piece — the background stays clean." }
        );
      } catch (error) {
        toast.error(error?.message || "We couldn't extract that picture.");
      } finally {
        setMagic(null);
      }
    },
    [commit, uploadBlob]
  );

  const addText = useCallback(
    (preset, text) => {
      const clip = makeClip("text", {
        text: text ?? preset.sample,
        label: String(text ?? preset.sample).slice(0, 28),
        dur: 3,
        x: preset.x ?? 0.08,
        y: preset.y ?? 0.5 - preset.h / 2,
        w: preset.w ?? 0.84,
        h: preset.h,
        style: { ...preset.style },
      });
      const id = put(clip, "text");
      select(id, { openEditor: true });
      setTimeout(() => textRef.current?.focus(), 80);
    },
    [put, select]
  );

  const addSticker = useCallback(
    (emoji) => {
      const size = 0.2;
      const clip = makeClip("text", {
        text: emoji,
        label: emoji,
        x: 0.4,
        y: 0.4,
        w: size * (projectRef.current.h / projectRef.current.w),
        h: size,
        style: { font: "sans", size: size * 0.8, weight: 400, color: "#ffffff", align: "center" },
      });
      const id = put(clip, "text");
      select(id, { openEditor: true });
    },
    [put, select]
  );

  const addCaption = useCallback(
    (line) => addText(TEXT_PRESETS.find((item) => item.id === "caption"), line),
    [addText]
  );

  const addShape = useCallback(
    (shape) => {
      const h = shape.square ? shape.w * (projectRef.current.w / projectRef.current.h) : shape.h;
      const clip = makeClip("shape", {
        shape: shape.shape,
        fill: shape.fill,
        grad: shape.grad,
        stroke: shape.stroke,
        strokeW: shape.strokeW,
        radius: shape.radius,
        dash: shape.dash,
        label: shape.label,
        dur: 4,
        w: shape.w,
        h,
        x: (1 - shape.w) / 2,
        y: shape.y ?? (1 - h) / 2,
      });
      const id = put(clip, "overlay");
      select(id, { openEditor: true });
    },
    [put, select]
  );

  const addEffect = useCallback(
    (effect) => {
      if (isImageProject(projectRef.current)) {
        const layer = makeClip("effect", { effect: effect.id, label: effectById(effect.id).label, start: 0, dur: STILL_SECONDS });
        place((p) => addClip(p, layer, { kind: "effect", at: 0 }));
        toast.success(`${effect.label} added to the design`);
        return;
      }
      if (selected?.type === "effect") {
        commit((p) => updateClip(p, selected.id, { effect: effect.id, label: effect.label }));
        return;
      }
      const spanning = selected && (selected.type === "video" || selected.type === "image");
      const clip = makeClip("effect", {
        effect: effect.id,
        label: effectById(effect.id).label,
        start: spanning ? selected.start : timeRef.current,
        dur: spanning ? selected.dur : 3,
      });
      place((p) => addClip(p, clip, { kind: "effect", at: clip.start }));
      toast.success(`${effect.label} added`);
    },
    [commit, place, selected]
  );

  const applyTransition = useCallback(
    (id, where) => {
      if (!selected || selected.type === "audio" || selected.type === "effect") {
        toast("Select a clip on the timeline first");
        return;
      }
      const patch = {};
      const dur = Math.min(0.8, selected.dur / 2.5);
      if (where !== "out") patch.tin = { type: id, dur };
      if (where !== "in") patch.tout = { type: id, dur };
      commit((p) => updateClip(p, selected.id, patch));
    },
    [commit, selected]
  );

  const addGeneratedImage = useCallback(
    (url, prompt) => {
      const item = { id: uid("up"), type: "image", label: `${prompt.slice(0, 24).trim() || "AI picture"}.png`, src: url, thumb: url };
      commit((p) => ({ ...p, uploads: [item, ...(p.uploads || [])] }));
      addMedia(item);
    },
    [addMedia, commit]
  );

  // — Editing.
  const patch = useCallback(
    (id, changes, isLive) => (isLive ? live : commit)((p) => updateClip(p, id, changes)),
    [commit, live]
  );

  const remove = useCallback(() => {
    if (!selectedId) return;
    commit((p) => deleteClip(p, selectedId));
    setSelectedId(null);
  }, [commit, selectedId]);

  const duplicate = useCallback(() => {
    if (!selectedId) return;
    const id = place((p) => (isImageProject(p) ? duplicateLayer(p, selectedId) : duplicateClip(p, selectedId)));
    if (id) setSelectedId(id);
  }, [place, selectedId]);

  const split = useCallback(
    (id, at) => {
      const target = id || selectedId;
      if (!target) return;
      const when = at ?? timeRef.current;
      const next = splitClip(projectRef.current, target, when);
      if (next === projectRef.current) {
        toast("Move the playhead inside the clip to split it");
        return;
      }
      commit(next);
    },
    [commit, selectedId]
  );

  const bookmark = useCallback(() => {
    commit((p) => ({ ...p, markers: [...new Set([...(p.markers || []), Number(timeRef.current.toFixed(2))])].sort((a, b) => a - b) }));
  }, [commit]);

  const setRatio = useCallback((id) => commit((p) => (p.ratio === id ? p : resizeCanvas(p, id))), [commit]);
  const setBackground = useCallback((color, isCommit) => (isCommit ? commit : live)((p) => ({ ...p, bg: color, bgGrad: null })), [commit, live]);
  const setBackgroundFill = useCallback(
    (item) => commit((p) => (item.grad ? { ...p, bgGrad: item.grad, bg: item.grad.colors[0] } : { ...p, bg: item.bg, bgGrad: null })),
    [commit]
  );
  const liveBackgroundGrad = useCallback((grad) => live((p) => ({ ...p, bgGrad: grad })), [live]);
  const reorder = useCallback((id, where) => commit((p) => reorderLayer(p, id, where)), [commit]);
  const toggleLayer = useCallback(
    (id, key) => {
      const found = findClip(projectRef.current, id);
      if (found) commit((p) => updateTrack(p, found.track.id, { [key]: !found.track[key] }));
    },
    [commit]
  );
  const removeLayer = useCallback(
    (id) => {
      commit((p) => deleteClip(p, id));
      setSelectedId((current) => (current === id ? null : current));
    },
    [commit]
  );
  const applyTemplate = useCallback(
    (template) => {
      const built = template.build();
      const video = template.kind === "video";
      // A video template is its own timeline, so it takes the place of every page.
      if (video && projectRef.current.pages?.length > 1 && !window.confirm("This video template replaces all pages of your design. Continue?")) return;
      commit((p) => {
        const next = { ...built, name: p.name, uploads: p.uploads || [] };
        if (p.pages && !video) {
          next.pages = p.pages.map((page, i) => (i === (p.page || 0) ? { ...page, tracks: built.tracks, bg: built.bg } : page));
          next.page = p.page || 0;
        }
        return next;
      });
      setSelectedId(null);
      if (video) {
        setVideoOpen(true);
        setLeftTab("media");
        seek(0);
      }
      toast.success(`${template.name} applied`, { description: "Click any text to rewrite it. Undo brings your last design back." });
    },
    [commit, seek]
  );
  const changePage = useCallback(
    (build) => {
      setPlaying(false);
      seek(0);
      commit(build);
      setSelectedId(null);
    },
    [commit, seek]
  );
  const changeSize = useCallback((id) => commit((p) => resizeCanvas(p, id)), [commit]);
  const customSize = useCallback((w, h) => commit((p) => setCanvasSize(p, w, h)), [commit]);
  const toggleFit = useCallback(() => {
    if (selected) commit((p) => updateClip(p, selected.id, { fit: selected.fit === "contain" ? "cover" : "contain" }));
  }, [commit, selected]);

  const applyGenerated = useCallback(
    (next, firstId) => {
      commit(next);
      const start = findClip(next, firstId)?.clip.start;
      if (start !== undefined) seek(start);
    },
    [commit, seek]
  );

  // — More options (the menu on the canvas and on asset thumbnails).
  const editAsVideo = (id) => {
    mergeIntoVideo();
    const target = findClip(projectRef.current, id)?.clip;
    if (!target) return;
    setVideoOpen(true);
    setSelectedId(id);
    setAiOpen(false);
    if (timeRef.current < target.start || timeRef.current >= target.start + target.dur) seek(target.start);
  };
  const closeVideo = () => {
    setVideoOpen(false);
    setPlaying(false);
    if (still) seek(0);
  };
  const copyClip = (clip) => {
    const { locked, ...rest } = clip;
    setCopied(rest);
  };
  const paste = () => {
    if (!copied) return;
    const clip = { ...structuredClone(copied), id: uid(), x: Math.min(0.9, copied.x + 0.03), y: Math.min(0.9, copied.y + 0.03) };
    delete clip.z;
    const id = place((p) => {
      if (!isImageProject(p)) return addClip(p, clip, { at: timeRef.current });
      if (clip.type === "audio" || clip.type === "effect") return addClip(p, clip, { at: 0 });
      const added = addLayer(p, clip);
      if (clip.type === "video") findClip(added.project, added.id).clip.dur = clip.dur;
      return added;
    });
    setSelectedId(id);
  };
  const reordered = (p, id, where) => (isImageProject(p) ? reorderLayer(p, id, where) : reorderLane(p, id, where));
  const menuApi = {
    still,
    busy: Boolean(magic),
    canPaste: Boolean(copied),
    editAsVideo,
    copy: copyClip,
    paste,
    duplicate: (id) => {
      const next = place((p) => (isImageProject(p) ? duplicateLayer(p, id) : duplicateClip(p, id)));
      if (next) setSelectedId(next);
    },
    remove: removeLayer,
    reorder: (id, where) => commit((p) => reordered(p, id, where)),
    canReorder: (id, where) => reordered(project, id, where) !== project,
    toggleLock: (id) => toggleLayer(id, "locked"),
    align: (clip, where) => {
      const to = {
        left: { x: 0 },
        center: { x: (1 - clip.w) / 2 },
        right: { x: 1 - clip.w },
        top: { y: 0 },
        middle: { y: (1 - clip.h) / 2 },
        bottom: { y: 1 - clip.h },
      }[where];
      commit((p) => updateClip(p, clip.id, to));
    },
    flip: (clip, key) => commit((p) => updateClip(p, clip.id, { [key]: !clip[key] })),
    fit: (clip) => commit((p) => updateClip(p, clip.id, { fit: clip.fit === "contain" ? "cover" : "contain" })),
    asBackground: (id) =>
      commit((p) => {
        const filled = updateClip(p, id, { x: 0, y: 0, w: 1, h: 1, rot: 0, fit: "cover" });
        return reordered(filled, id, "back");
      }),
    removeBg,
    editText: (id) => {
      setSelectedId(id);
      setPanels(true);
      setAiOpen(false);
      setTimeout(() => textRef.current?.focus(), 120);
    },
    crop: (id) => {
      setSelectedId(id);
      setPanels(true);
      setAiOpen(false);
      setTimeout(() => document.querySelector("[data-crop-controls]")?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
    },
    replace: (clip) => {
      replaceId.current = clip.id;
      replaceRef.current.accept = `${clip.type}/*`;
      replaceRef.current.click();
    },
  };

  const replaceFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    const target = findClip(projectRef.current, replaceId.current)?.clip;
    if (!file || !target) return;
    if (!file.type.startsWith(target.type) || file.size > 200 * 1024 * 1024) {
      toast.error(`Choose ${target.type === "image" ? "an image" : "a video"} under 200 MB.`);
      return;
    }
    setUploading(true);
    try {
      const { file_url } = await backend.integrations.Core.UploadPublicFile({ file });
      const changes = { src: file_url, label: file.name, crop: null, thumb: file_url };
      if (target.type === "video") {
        const length = (await probeDuration(file_url, "video")) || target.dur;
        Object.assign(changes, { thumb: await videoPoster(file), srcDur: length, trim: 0, dur: Math.min(target.dur, length) });
      }
      commit((p) => updateClip(p, target.id, changes));
      toast.success("Replaced");
    } catch (error) {
      toast.error(error?.message || "We couldn't upload that file.");
    } finally {
      setUploading(false);
    }
  };

  const assetActions = {
    add: addMedia,
    editAsVideo: async (item) => {
      const id = await addMedia(item);
      if (id) editAsVideo(id);
    },
    canRemove: (item) => (project.uploads || []).some((upload) => upload.id === item.id),
    remove: (item) => commit((p) => ({ ...p, uploads: (p.uploads || []).filter((upload) => upload.id !== item.id) })),
  };

  // — Voiceover.
  const toggleRecord = useCallback(async () => {
    if (recorder.current) {
      recorder.current.stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast.error("This browser can't record audio.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks = [];
      const startedAt = timeRef.current;
      rec.ondataavailable = (event) => event.data.size && chunks.push(event.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        recorder.current = null;
        setRecording(false);
        setPlaying(false);
        try {
          const file = new File(chunks, `Voiceover ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}.webm`, { type: rec.mimeType || "audio/webm" });
          const { file_url } = await backend.integrations.Core.UploadPublicFile({ file });
          const length = (await probeDuration(file_url, "audio")) || Math.max(1, timeRef.current - startedAt);
          place((p) =>
            addClip(p, makeClip("audio", { src: file_url, label: file.name, dur: length, srcDur: length, volume: 1 }), { kind: "audio", at: startedAt })
          );
          toast.success("Voiceover added to the timeline");
        } catch (error) {
          toast.error(error?.message || "We couldn't save the voiceover.");
        }
      };
      rec.start();
      recorder.current = rec;
      setRecording(true);
      setPlaying(true);
    } catch {
      toast.error("Allow microphone access to record a voiceover.");
    }
  }, [place]);

  // Opens another design without leaving the studio, saving this one first.
  const openDesign = useCallback(
    async (id) => {
      if (id === row.id) return setSection(null);
      try {
        await saveDesign(row.id, projectRef.current, Boolean(row.design?.owned));
      } catch {
        toast.error("We couldn't save this design, so it stays open.");
        return undefined;
      }
      return navigate({ to: "/design/$bookId", params: { bookId: id } });
    },
    [navigate, row.id, row.design?.owned]
  );

  // — Export and share.
  const runExport = useCallback(
    async (kind) => {
      setPlaying(false);
      exportingRef.current = true;
      setBusy(true);
      const name = fileSlug(projectRef.current.name);
      const id = toast.loading(kind === "video" ? "Rendering your video…" : "Preparing your image…");
      try {
        if (kind === "video") {
          const { blob, ext, skippedAudio } = await exportVideo(projectRef.current, pool, {
            onProgress: (value) => toast.loading(`Rendering your video… ${Math.round(value * 100)}%`, { id }),
          });
          downloadBlob(blob, `${name}.${ext}`);
          if (skippedAudio) {
            toast.success("Exported", {
              id,
              description: "The demo music plays in the preview but its host blocks recording, so it isn't in the file. Imported audio is included.",
            });
            return;
          }
        } else {
          await loadStudioFonts();
          const type = kind === "jpg" ? "image/jpeg" : kind === "webp" ? "image/webp" : "image/png";
          const scale = kind === "png2x" ? 2 : 1;
          const blob = await exportFrame(projectRef.current, timeRef.current, pool, type, scale);
          downloadBlob(blob, `${name}${scale > 1 ? "@2x" : ""}.${kind === "png2x" ? "png" : kind}`);
        }
        toast.success("Exported", { id });
      } catch (error) {
        toast.error(error?.message || "The export didn't finish.", { id });
      } finally {
        exportingRef.current = false;
        setBusy(false);
        setTick((value) => value + 1);
      }
    },
    [pool]
  );

  const share = useCallback(async () => {
    const current = projectRef.current;
    const still = !current.tracks.some((track) => track.clips.some((clip) => clip.type === "video" || clip.type === "audio"));
    setPlaying(false);
    exportingRef.current = true;
    setBusy(true);
    const id = toast.loading("Preparing a share link…");
    try {
      let file;
      if (still) {
        const blob = await exportFrame(current, Math.min(1, projectDuration(current) / 2), pool);
        file = new File([blob], `${fileSlug(current.name)}.png`, { type: "image/png" });
      } else {
        const { blob, ext } = await exportVideo(current, pool, {
          onProgress: (value) => toast.loading(`Rendering for sharing… ${Math.round(value * 100)}%`, { id }),
        });
        file = new File([blob], `${fileSlug(current.name)}.${ext}`, { type: blob.type });
      }
      const { file_url } = await backend.integrations.Core.UploadPublicFile({ file });
      await navigator.clipboard?.writeText(file_url).catch(() => {});
      toast.success("Link copied — anyone with it can view this export", { id, description: file_url });
    } catch (error) {
      toast.error(error?.message || "We couldn't create a share link.", { id });
    } finally {
      exportingRef.current = false;
      setBusy(false);
      setTick((value) => value + 1);
    }
  }, [pool]);

  // — Keyboard.
  const clipboardRef = useRef(null);
  clipboardRef.current = { copy: () => selected && copyClip(selected), paste };

  useEffect(() => {
    const onKey = (event) => {
      const tag = event.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || event.target?.isContentEditable) return;
      if (event.target?.closest?.('[role="menu"]')) return;
      const meta = event.metaKey || event.ctrlKey;
      if (meta && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) history.redo();
        else history.undo();
      } else if (meta && event.key.toLowerCase() === "y") {
        event.preventDefault();
        history.redo();
      } else if (isImageProject(projectRef.current) && event.key.startsWith("Arrow") && selectedRef.current) {
        event.preventDefault();
        const step = event.shiftKey ? 0.02 : 0.005;
        const found = findClip(projectRef.current, selectedRef.current);
        if (found && !found.track.locked) {
          const dx = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
          const dy = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
          commit((p) => updateClip(p, found.clip.id, { x: found.clip.x + dx, y: found.clip.y + dy }));
        }
      } else if (meta && event.key.toLowerCase() === "c" && selectedRef.current) {
        clipboardRef.current.copy();
      } else if (meta && event.key.toLowerCase() === "v") {
        clipboardRef.current.paste();
      } else if (meta && event.key.toLowerCase() === "d") {
        event.preventDefault();
        duplicate();
      } else if (isImageProject(projectRef.current) && !hasMedia(projectRef.current) && (event.key === "s" || event.key === " ")) {
        // Nothing to play or split in a still.
      } else if (event.key === " ") {
        event.preventDefault();
        setPlaying((value) => !value);
      } else if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        remove();
      } else if (event.key.toLowerCase() === "s" && !meta) {
        split();
      } else if (event.key === "ArrowLeft") {
        seek(timeRef.current - (event.shiftKey ? 1 : STEP));
      } else if (event.key === "ArrowRight") {
        seek(timeRef.current + (event.shiftKey ? 1 : STEP));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commit, duplicate, history, remove, seek, split]);

  // ReflectIQ's assistant can read this design and add its words as a caption.
  useReflectIQStudio({
    studio: "design",
    label: "this design",
    insertLabel: "Add to the design",
    getContext: () => {
      const texts = [];
      projectRef.current.tracks.forEach((track) => track.clips.forEach((clip) => clip.type === "text" && texts.push(clip.text)));
      return `Design "${projectRef.current.name}", ${projectRef.current.ratio} canvas, ${Math.round(projectDuration(projectRef.current))}s. On-screen text: ${texts.join(" | ") || "none"}.`;
    },
    onInsert: (text) => addCaption(text.slice(0, 140)),
  });

  const actions = {
    addMedia,
    importFile,
    removeBg,
    extractObjects,
    magic,
    goToPage: (i) => changePage((p) => goToPage(p, i)),
    addText,
    addCaption,
    addShape,
    addEffect,
    applyTransition,
    addGeneratedImage,
    patch,
    mark,
    duplicate,
    remove,
    setRatio,
    setBackground,
    applyGenerated,
    addSticker,
    setBackgroundFill,
    liveBackgroundGrad,
    reorder,
    toggleLayer,
    removeLayer,
    applyTemplate,
    select,
    resizeCanvas: changeSize,
    setCanvasSize: customSize,
  };

  // The studio's panels, written once: the desktop puts them in side columns, a
  // phone opens the same panel in a sheet above its own bar.
  const leftContent = section ? (
    <StudioPages section={section} onClose={() => setSection(null)} project={project} selected={selected} uploading={uploading} brand={brand} onBrand={updateBrand} actions={actions} onOpenDesign={openDesign} />
  ) : still ? (
    <ImageLeftPanel project={project} selected={selected} uploading={uploading} actions={actions} tab={leftTab} onTab={setLeftTab} />
  ) : (
    <LeftPanel project={project} selected={selected} uploading={uploading} actions={actions} tab={leftTab} onTab={setLeftTab} />
  );

  const rightContent = (
    <RightPanel aiOpen={aiOpen} onCloseAi={() => setAiOpen(false)} magic={magic} selectedId={selectedId} tab={rightTab} onTab={setRightTab} project={project} brand={brand} selected={selected} actions={actions} textRef={textRef} />
  );

  const timeline = (
    <Timeline
      project={project}
      onClose={closeVideo}
      time={time}
      selectedId={selectedId}
      tool={tool}
      onTool={setTool}
      snap={snap}
      onSnap={setSnap}
      recording={recording}
      onSeek={seek}
      onSelect={select}
      onMark={mark}
      onLive={live}
      onCommit={commit}
      onUndo={history.undo}
      onRedo={history.redo}
      canUndo={history.canUndo}
      canRedo={history.canRedo}
      onSplit={split}
      onDelete={remove}
      onBookmark={bookmark}
      onRecord={toggleRecord}
      onTrack={(trackId, changes) => commit((p) => updateTrack(p, trackId, changes))}
      onDropItem={(item, at, track) => {
        if (isImageProject(projectRef.current)) {
          addMedia(item);
          return;
        }
        if (item.type === "audio") {
          const clip = makeClip("audio", { src: item.src, label: item.label, dur: 30, volume: 0.7 });
          place((p) => addClip(p, clip, { kind: "audio", at }));
        } else if (item.type === "video" || item.type === "image") {
          const clip = makeClip(item.type, { src: item.src, thumb: item.thumb, label: item.label, dur: item.type === "video" ? item.dur || 6 : 4, volume: 1 });
          place((p) => addClip(p, clip, { kind: track.kind === "overlay" ? "overlay" : "main", at }));
        }
      }}
    />
  );

  return (
    <AssetActions.Provider value={assetActions}>
      <input ref={replaceRef} type="file" className="hidden" onChange={replaceFile} />
      <ElementMenu menu={menu} onClose={() => setMenu(null)} api={menuApi} />
      <div className="flex h-[100svh] w-full flex-col overflow-hidden bg-[#f1f1f3] text-[#141418] md:h-screen md:flex-row">
        <StudioRail
          className="hidden md:flex"
          active={panels ? section : null}
          onSelect={(id) => {
            setSection((current) => (current === id && panels ? null : id));
            setPanels(true);
          }}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-2 px-2 pb-[calc(64px+env(safe-area-inset-bottom))] pt-2 md:py-2 md:pl-0 md:pr-2 md:pb-2">
          <TopBar
            name={project.name}
            onName={(name) => live((p) => ({ ...p, name }))}
            save={save}
            onRetrySave={retrySave}
            panels={panels}
            onPanels={() => setPanels((value) => !value)}
            onShare={share}
            onExport={runExport}
            busy={busy}
            still={still}
            motion={motion}
            aiOpen={aiOpen}
            onAi={() => {
              setPanels(true);
              setAiOpen((value) => !value);
            }}
          />

          <div className="flex min-h-0 flex-1 gap-2">
            {panels && !isMobile && (
              <div className="w-[236px] shrink-0 lg:w-[300px] xl:w-[330px]">{leftContent}</div>
            )}
            <div className="min-w-0 flex-1">
              <Stage
                project={project}
                time={time}
                playing={playing}
                pool={pool}
                tick={tick}
                selected={selected}
                onSelect={select}
                onEditText={() => {
                  setAiOpen(false);
                  setTimeout(() => textRef.current?.focus(), 80);
                }}
                onMark={mark}
                onLive={live}
                onPlay={() => setPlaying((value) => !value)}
                onFitToggle={toggleFit}
                still={still}
                motion={motion}
                onMenu={setMenu}
                onEditVideo={showTimeline ? null : editAsVideo}
                pageControls={
                  <PageControls
                    project={project}
                    onGo={(i) => changePage((p) => goToPage(p, i))}
                    onAdd={() => changePage(addPage)}
                    onDuplicate={() => changePage(duplicatePage)}
                    onDelete={() => changePage(deletePage)}
                  />
                }
                toolbar={
                  still ? (
                    <StillBar
                      canUndo={history.canUndo}
                      canRedo={history.canRedo}
                      onUndo={history.undo}
                      onRedo={history.redo}
                      selected={selected}
                      onDuplicate={duplicate}
                      onDelete={remove}
                      size={`${project.w} × ${project.h} px`}
                    />
                  ) : null
                }
              />
            </div>
            {panels && !isMobile && (
              <div className="w-[232px] shrink-0 lg:w-[270px] xl:w-[290px]">{rightContent}</div>
            )}
          </div>

          {showTimeline && !isMobile && (
            <div className="shrink-0" style={{ height: "clamp(260px, 42vh, 370px)" }}>{timeline}</div>
          )}
        </div>
      </div>

      {isMobile && (
        <>
          <MobileBar
            open={mobilePanel}
            onOpen={(id) => setMobilePanel((current) => (current === id ? null : id))}
            onAi={() => {
              setRightTab("assistant");
              setAiOpen(true);
              setMobilePanel("inspector");
            }}
            video={showTimeline}
          />
          <Sheet open={mobilePanel === "tools"} onOpenChange={(open) => !open && setMobilePanel(null)}>
            <SheetContent side="bottom" className="h-[82svh] rounded-t-3xl border-[#e8e8eb] bg-[#f1f1f3] p-3 pb-[calc(64px+env(safe-area-inset-bottom))]">
              <SheetTitle className="sr-only">Design tools</SheetTitle>
              <div className="h-full">{leftContent}</div>
            </SheetContent>
          </Sheet>
          <Sheet open={mobilePanel === "inspector"} onOpenChange={(open) => !open && setMobilePanel(null)}>
            <SheetContent side="bottom" className="h-[82svh] rounded-t-3xl border-[#e8e8eb] bg-[#f1f1f3] p-3 pb-[calc(64px+env(safe-area-inset-bottom))]">
              <SheetTitle className="sr-only">Design panel</SheetTitle>
              <div className="h-full">{rightContent}</div>
            </SheetContent>
          </Sheet>
          {showTimeline && (
            <Sheet open={mobilePanel === "timeline"} onOpenChange={(open) => !open && setMobilePanel(null)}>
              <SheetContent side="bottom" className="h-[70svh] rounded-t-3xl border-[#e8e8eb] bg-[#f1f1f3] p-3 pb-[calc(64px+env(safe-area-inset-bottom))]">
                <SheetTitle className="sr-only">Timeline</SheetTitle>
                <div className="h-full">{timeline}</div>
              </SheetContent>
            </Sheet>
          )}
        </>
      )}
    </AssetActions.Provider>
  );
}
