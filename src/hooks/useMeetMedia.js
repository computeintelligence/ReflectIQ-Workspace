import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const NO_DEVICES = { cameras: [], mics: [], speakers: [] };

function videoConstraints(deviceId) {
  return {
    width: { ideal: 1280 },
    height: { ideal: 720 },
    frameRate: { ideal: 30, max: 30 },
    ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
  };
}

function audioConstraints(deviceId, noiseSuppression) {
  return {
    echoCancellation: true,
    autoGainControl: true,
    noiseSuppression,
    ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
  };
}

function problemFor(error, kind) {
  if (error?.name === "NotAllowedError") return `Your ${kind} is blocked. Allow it in your browser settings.`;
  if (error?.name === "NotReadableError") return `Your ${kind} is being used by another app.`;
  return `No ${kind} was found.`;
}

// The camera, the microphone, the speaker and the screen share for one meeting.
// The camera and the microphone are fetched separately when they can't be had
// together, so losing one never costs the other. Devices are only held while
// `active` is true.
export default function useMeetMedia({ active = true } = {}) {
  const [videoTrack, setVideoTrack] = useState(null);
  const [audioTrack, setAudioTrack] = useState(null);
  const [monitor, setMonitor] = useState(null);
  const [screen, setScreen] = useState(null);
  const [cameraOn, setCameraOn] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [devices, setDevices] = useState(NO_DEVICES);
  const [cameraId, setCameraIdState] = useState("");
  const [micId, setMicIdState] = useState("");
  const [speakerId, setSpeakerId] = useState("");
  const [noiseSuppression, setNoiseState] = useState(true);
  const [blurOn, setBlurOn] = useState(false);
  const [problems, setProblems] = useState({ camera: null, mic: null });
  const [starting, setStarting] = useState(true);

  const held = useRef({ video: null, audio: null, monitor: null, screen: null });
  const wanted = useRef({ cameraId: "", micId: "", noiseSuppression: true, cameraOn: true, micOn: true });
  const activeRef = useRef(false);
  const requests = useRef({ video: 0, audio: 0 });
  const acquireRef = useRef(null);

  const refreshDevices = useCallback(async () => {
    const listed = (await navigator.mediaDevices?.enumerateDevices?.().catch(() => [])) || [];
    const of = (kind) => listed.filter((device) => device.kind === kind && device.deviceId);
    const next = { cameras: of("videoinput"), mics: of("audioinput"), speakers: of("audiooutput") };
    if (activeRef.current) setDevices(next);
    return next;
  }, []);

  const adopt = useCallback((kind, track) => {
    const previous = held.current[kind];
    held.current[kind] = track;
    if (track) {
      track.enabled = kind === "video" ? wanted.current.cameraOn : wanted.current.micOn;
      // Unplugged mid-call: fall back to whatever the browser offers next.
      track.addEventListener("ended", () => {
        if (!activeRef.current || held.current[kind] !== track) return;
        wanted.current[kind === "video" ? "cameraId" : "micId"] = "";
        acquireRef.current?.(kind === "video" ? { video: true } : { audio: true });
      });
    }
    if (kind === "video") {
      setVideoTrack(track);
      setCameraIdState(track?.getSettings?.().deviceId || "");
      setBlurOn(Boolean(track?.getSettings?.().backgroundBlur));
    } else {
      held.current.monitor?.stop();
      // A copy that never leaves this device: it drives the level meter and
      // the "You are muted" hint while the real track is off.
      const copy = track ? track.clone() : null;
      if (copy) copy.enabled = true;
      held.current.monitor = copy;
      setMonitor(copy ? new MediaStream([copy]) : null);
      setAudioTrack(track);
      setMicIdState(track?.getSettings?.().deviceId || "");
    }
    previous?.stop();
  }, []);

  const acquire = useCallback(
    async ({ video = false, audio = false }) => {
      const media = navigator.mediaDevices;
      if (!media?.getUserMedia) {
        setProblems({ camera: "This browser can't use a camera.", mic: "This browser can't use a microphone." });
        setStarting(false);
        return;
      }
      const ticket = {
        video: video ? ++requests.current.video : 0,
        audio: audio ? ++requests.current.audio : 0,
      };
      const want = wanted.current;
      const ask = (constraints) => media.getUserMedia(constraints);
      const take = (kind, track, error) => {
        if (!activeRef.current || requests.current[kind] !== ticket[kind]) {
          track?.stop();
          return;
        }
        const name = kind === "video" ? "camera" : "mic";
        if (track) adopt(kind, track);
        else if (held.current[kind]?.readyState !== "live") adopt(kind, null);
        setProblems((current) => ({
          ...current,
          [name]: track ? null : problemFor(error, kind === "video" ? "camera" : "microphone"),
        }));
      };

      const one = async (kind) => {
        const build = (id) =>
          kind === "video" ? { video: videoConstraints(id) } : { audio: audioConstraints(id, want.noiseSuppression) };
        const id = kind === "video" ? want.cameraId : want.micId;
        try {
          const got = await ask(build(id)).catch((error) => {
            if (!id || error?.name === "NotAllowedError") throw error;
            return ask(build(""));
          });
          take(kind, got.getTracks()[0], null);
        } catch (error) {
          take(kind, null, error);
        }
      };

      if (video && audio) {
        try {
          const both = await ask({
            video: videoConstraints(want.cameraId),
            audio: audioConstraints(want.micId, want.noiseSuppression),
          });
          take("video", both.getVideoTracks()[0], null);
          take("audio", both.getAudioTracks()[0], null);
        } catch {
          await one("audio");
          await one("video");
        }
      } else {
        await one(video ? "video" : "audio");
      }
      if (!activeRef.current) return;
      setStarting(false);
      // Device names only appear once permission is granted.
      await refreshDevices();
    },
    [adopt, refreshDevices]
  );
  acquireRef.current = acquire;

  const stopShare = useCallback(() => {
    held.current.screen?.getTracks().forEach((track) => track.stop());
    held.current.screen = null;
    setScreen(null);
  }, []);

  useEffect(() => {
    if (!active) return undefined;
    const holding = held.current;
    activeRef.current = true;
    setStarting(true);
    acquire({ video: true, audio: true });

    const onDeviceChange = async () => {
      const listed = await refreshDevices();
      const gone = (track, list) => {
        const id = track?.getSettings?.().deviceId;
        return Boolean(id && list.length && !list.some((device) => device.deviceId === id));
      };
      if (!activeRef.current) return;
      if (gone(holding.video, listed.cameras) || (!holding.video && listed.cameras.length)) acquire({ video: true });
      if (gone(holding.audio, listed.mics) || (!holding.audio && listed.mics.length)) acquire({ audio: true });
      setSpeakerId((id) => (id && !listed.speakers.some((device) => device.deviceId === id) ? "" : id));
    };
    navigator.mediaDevices?.addEventListener?.("devicechange", onDeviceChange);

    return () => {
      activeRef.current = false;
      navigator.mediaDevices?.removeEventListener?.("devicechange", onDeviceChange);
      for (const kind of ["video", "audio", "monitor"]) {
        holding[kind]?.stop();
        holding[kind] = null;
      }
      holding.screen?.getTracks().forEach((track) => track.stop());
      holding.screen = null;
      setVideoTrack(null);
      setAudioTrack(null);
      setMonitor(null);
      setScreen(null);
    };
  }, [active, acquire, refreshDevices]);

  const setCamera = useCallback((on) => {
    wanted.current.cameraOn = on;
    if (held.current.video) held.current.video.enabled = on;
    setCameraOn(on);
  }, []);

  const setMic = useCallback((on) => {
    wanted.current.micOn = on;
    if (held.current.audio) held.current.audio.enabled = on;
    setMicOn(on);
  }, []);

  const toggleCamera = useCallback(() => {
    const on = !(wanted.current.cameraOn && held.current.video);
    setCamera(on);
    if (on && !held.current.video) acquire({ video: true });
  }, [acquire, setCamera]);

  const toggleMic = useCallback(() => {
    const on = !(wanted.current.micOn && held.current.audio);
    setMic(on);
    if (on && !held.current.audio) acquire({ audio: true });
  }, [acquire, setMic]);

  const setCameraId = useCallback(
    (id) => {
      wanted.current.cameraId = id;
      acquire({ video: true });
    },
    [acquire]
  );

  const setMicId = useCallback(
    (id) => {
      wanted.current.micId = id;
      acquire({ audio: true });
    },
    [acquire]
  );

  const toggleNoiseSuppression = useCallback(() => {
    const on = !wanted.current.noiseSuppression;
    wanted.current.noiseSuppression = on;
    setNoiseState(on);
    acquire({ audio: true });
  }, [acquire]);

  const blurSupported = useMemo(() => {
    const offered = videoTrack?.getCapabilities?.().backgroundBlur;
    return Array.isArray(offered) && offered.includes(true) && offered.includes(false);
  }, [videoTrack]);

  const toggleBlur = useCallback(async () => {
    const track = held.current.video;
    if (!track) return;
    const on = !track.getSettings().backgroundBlur;
    try {
      await track.applyConstraints({ advanced: [{ backgroundBlur: on }] });
      setBlurOn(on);
    } catch {
      // The camera refused; the switch simply stays where it was.
    }
  }, []);

  const shareScreen = useCallback(async () => {
    if (!navigator.mediaDevices?.getDisplayMedia) return { ok: false, reason: "This browser can't share a screen." };
    try {
      const next = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 30 } },
        audio: true,
        systemAudio: "include",
        selfBrowserSurface: "exclude",
      });
      if (!activeRef.current) {
        next.getTracks().forEach((track) => track.stop());
        return { ok: false };
      }
      held.current.screen?.getTracks().forEach((track) => track.stop());
      const picture = next.getVideoTracks()[0];
      if (picture) {
        picture.contentHint = "detail";
        picture.addEventListener("ended", () => {
          if (held.current.screen === next) stopShare();
        });
      }
      held.current.screen = next;
      setScreen(next);
      return { ok: true };
    } catch (error) {
      // Closing the browser's own picker is a choice, not a failure.
      return { ok: false, reason: error?.name === "NotAllowedError" ? null : "Your screen couldn't be shared." };
    }
  }, [stopShare]);

  const stream = useMemo(() => {
    const tracks = [audioTrack, videoTrack].filter(Boolean);
    return tracks.length ? new MediaStream(tracks) : null;
  }, [audioTrack, videoTrack]);
  // On its own so that switching camera never interrupts the notes.
  const micStream = useMemo(() => (audioTrack ? new MediaStream([audioTrack]) : null), [audioTrack]);

  return {
    stream,
    micStream,
    monitor,
    videoTrack,
    audioTrack,
    screen,
    cameraOn: cameraOn && Boolean(videoTrack),
    micOn: micOn && Boolean(audioTrack),
    devices,
    cameraId,
    micId,
    speakerId,
    setCameraId,
    setMicId,
    setSpeakerId,
    setMic,
    toggleCamera,
    toggleMic,
    noiseSuppression,
    toggleNoiseSuppression,
    blurSupported,
    blurOn,
    toggleBlur,
    shareScreen,
    stopShare,
    starting,
    problems,
    error: problems.camera || problems.mic,
  };
}
