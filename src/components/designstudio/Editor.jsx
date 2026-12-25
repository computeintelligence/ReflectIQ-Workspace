import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import LeftPanel from "@/components/designstudio/LeftPanel";
import RightPanel from "@/components/designstudio/RightPanel";
import Stage from "@/components/designstudio/Stage";
import StudioRail from "@/components/designstudio/StudioRail";
import Timeline from "@/components/designstudio/Timeline";
import TopBar from "@/components/designstudio/TopBar";
import useHistory from "@/components/designstudio/useHistory";
import { useBrand } from "@/lib/studio/brand";
import { downloadBlob, exportFrame, exportVideo, fileSlug } from "@/lib/studio/export";
import { TEXT_PRESETS, effectById } from "@/lib/studio/library";
import { MediaPool, probeDuration } from "@/lib/studio/media";
import {
  addClip,
  deleteClip,
  duplicateClip,
  findClip,
  makeClip,
  projectDuration,
  resizeCanvas,
  splitClip,
  uid,
  updateClip,
  updateTrack,
} from "@/lib/studio/project";
import { saveDesign } from "@/lib/studio/storage";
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
  const [brand] = useBrand();

  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [leftTab, setLeftTab] = useState("media");
  const [rightTab, setRightTab] = useState("video");
  const [tool, setTool] = useState("select");
  const [snap, setSnap] = useState(true);
  const [panels, setPanels] = useState(() => (typeof window === "undefined" ? true : window.innerWidth >= 960));
  const [tick, setTick] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [save, setSave] = useState({ state: "saved", at: row.updated_date ? new Date(row.updated_date) : new Date() });

  const projectRef = useRef(project);
  const timeRef = useRef(0);
  const exportingRef = useRef(false);
  const textRef = useRef(null);
  const recorder = useRef(null);
  projectRef.current = project;
  timeRef.current = time;

  const pool = useMemo(() => new MediaPool(() => setTick((value) => value + 1)), []);
  useEffect(() => () => pool.dispose(), [pool]);

  const duration = projectDuration(project);
  const found = findClip(project, selectedId);
  const selected = found ? { ...found.clip, locked: found.track.locked } : null;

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

  // — Autosave.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return undefined;
    }
    setSave((current) => ({ ...current, state: "dirty" }));
    const timer = setTimeout(async () => {
      setSave((current) => ({ ...current, state: "saving" }));
      try {
        await saveDesign(row.id, project, Boolean(row.design?.owned));
        setSave({ state: "saved", at: new Date() });
      } catch {
        setSave((current) => ({ ...current, state: "error" }));
      }
    }, 1400);
    return () => clearTimeout(timer);
  }, [project, row.id, row.design?.owned]);

  // — Selection and seeking.
  const select = useCallback((id, options = {}) => {
    setSelectedId(id);
    if (id && options.openEditor) setRightTab("edit");
  }, []);

  const seek = useCallback((value) => {
    const next = Math.max(0, Math.min(value, projectDuration(projectRef.current)));
    timeRef.current = next;
    setTime(next);
  }, []);

  // Applies a pure project change and returns the id it created, if any.
  const place = useCallback(
    (build) => {
      const result = build(projectRef.current);
      commit(result.project || result);
      return result.id;
    },
    [commit]
  );

  // — Adding things.
  const addMedia = useCallback(
    async (item) => {
      if (item.type === "audio") {
        const length = (await probeDuration(item.src, "audio")) || 30;
        const dur = Math.min(length, Math.max(8, projectDuration(projectRef.current)));
        place((p) =>
          addClip(p, makeClip("audio", { src: item.src, label: item.label, dur, srcDur: length, volume: 0.7 }), { kind: "audio", at: timeRef.current })
        );
        toast.success("Music added");
        return;
      }
      if (item.type === "video") {
        const length = (await probeDuration(item.src, "video")) || 6;
        const clip = makeClip("video", { src: item.src, thumb: item.thumb, label: item.label, dur: Math.min(length, 30), srcDur: length, volume: 1 });
        const id = place((p) => addClip(p, clip, { kind: "main", append: true }));
        seek(findClip(projectRef.current, id)?.clip.start ?? timeRef.current);
        return;
      }
      const clip = makeClip("image", { src: item.src, thumb: item.thumb || item.src, label: item.label, dur: 4, kenburns: false });
      place((p) => addClip(p, clip, { kind: "main", append: true }));
    },
    [place, seek]
  );

  const importFile = useCallback(
    async (file) => {
      const type = file.type.startsWith("video") ? "video" : file.type.startsWith("audio") ? "audio" : file.type.startsWith("image") ? "image" : null;
      if (!type) {
        toast.error("Import a picture, a video or an audio file.");
        return;
      }
      if (file.size > 200 * 1024 * 1024) {
        toast.error("That file is over 200 MB. Try a smaller one.");
        return;
      }
      setUploading(true);
      try {
        const { file_url } = await backend.integrations.Core.UploadPublicFile({ file });
        const item = { id: uid("up"), type, label: file.name, src: file_url, thumb: type === "image" ? file_url : undefined };
        if (type === "video") {
          item.dur = await probeDuration(file_url, "video");
          item.thumb = await videoPoster(file);
        }
        commit((p) => ({ ...p, uploads: [item, ...(p.uploads || [])] }));
        await addMedia(item);
        toast.success(`${file.name} imported`);
      } catch (error) {
        toast.error(error?.message || "We couldn't upload that file.");
      } finally {
        setUploading(false);
      }
    },
    [addMedia, commit]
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
      const id = place((p) => addClip(p, clip, { kind: "text", at: timeRef.current }));
      select(id, { openEditor: true });
      setTimeout(() => textRef.current?.focus(), 80);
    },
    [place, select]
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
        label: shape.label,
        dur: 4,
        w: shape.w,
        h,
        x: (1 - shape.w) / 2,
        y: shape.y ?? (1 - h) / 2,
      });
      const id = place((p) => addClip(p, clip, { kind: "overlay", at: timeRef.current }));
      select(id, { openEditor: true });
    },
    [place, select]
  );

  const addEffect = useCallback(
    (effect) => {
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
    const id = place((p) => duplicateClip(p, selectedId));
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
  const setBackground = useCallback((color, isCommit) => (isCommit ? commit : live)((p) => ({ ...p, bg: color })), [commit, live]);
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
          const type = kind === "jpg" ? "image/jpeg" : "image/png";
          const blob = await exportFrame(projectRef.current, timeRef.current, pool, type);
          downloadBlob(blob, `${name}.${kind}`);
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
  useEffect(() => {
    const onKey = (event) => {
      const tag = event.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || event.target?.isContentEditable) return;
      const meta = event.metaKey || event.ctrlKey;
      if (meta && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) history.redo();
        else history.undo();
      } else if (meta && event.key.toLowerCase() === "y") {
        event.preventDefault();
        history.redo();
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
  }, [history, remove, seek, split]);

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
  };

  return (
    <>
      <div className="flex h-screen items-center justify-center bg-[#f1f1f3] p-8 text-center text-[14px] text-[#6f6f78] md:hidden">
        The design studio needs a wider screen. Open it on a laptop or tablet in landscape.
      </div>
      <div className="hidden h-screen w-full overflow-hidden bg-[#f1f1f3] text-[#141418] md:flex">
        <StudioRail active="projects" />
        <div className="flex min-w-0 flex-1 flex-col gap-2 py-2 pr-2">
          <TopBar
            name={project.name}
            onName={(name) => live((p) => ({ ...p, name }))}
            save={save}
            panels={panels}
            onPanels={() => setPanels((value) => !value)}
            onShare={share}
            onExport={runExport}
            busy={busy}
          />

          <div className="flex min-h-0 flex-1 gap-2">
            {panels && (
              <div className="w-[236px] shrink-0 lg:w-[300px] xl:w-[330px]">
                <LeftPanel project={project} selected={selected} uploading={uploading} actions={actions} tab={leftTab} onTab={setLeftTab} />
              </div>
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
                  setRightTab("edit");
                  setTimeout(() => textRef.current?.focus(), 80);
                }}
                onMark={mark}
                onLive={live}
                onPlay={() => setPlaying((value) => !value)}
                onFitToggle={toggleFit}
              />
            </div>
            {panels && (
              <div className="w-[232px] shrink-0 lg:w-[270px] xl:w-[290px]">
                <RightPanel tab={rightTab} onTab={setRightTab} project={project} brand={brand} selected={selected} actions={actions} textRef={textRef} />
              </div>
            )}
          </div>

          <div className="shrink-0" style={{ height: "clamp(260px, 42vh, 370px)" }}>
            <Timeline
              project={project}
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
                if (item.type === "audio") {
                  const clip = makeClip("audio", { src: item.src, label: item.label, dur: 30, volume: 0.7 });
                  place((p) => addClip(p, clip, { kind: "audio", at }));
                } else if (item.type === "video" || item.type === "image") {
                  const clip = makeClip(item.type, { src: item.src, thumb: item.thumb, label: item.label, dur: item.type === "video" ? item.dur || 6 : 4, volume: 1 });
                  place((p) => addClip(p, clip, { kind: track.kind === "overlay" ? "overlay" : "main", at }));
                }
              }}
            />
          </div>
        </div>
      </div>
    </>
  );
}
