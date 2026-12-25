import { useCallback, useEffect, useRef, useState } from "react";

// The camera, the microphone and the screen share for one meeting. Every track
// is a real device track, so a toggle really stops sending what it says it
// stops, and the device menus list what the browser reports.
export default function useMeetMedia() {
  const [stream, setStream] = useState(null);
  const [screen, setScreen] = useState(null);
  const [cameraOn, setCameraOn] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [devices, setDevices] = useState({ cameras: [], mics: [] });
  const [cameraId, setCameraId] = useState("");
  const [micId, setMicId] = useState("");
  const [error, setError] = useState(null);
  const streamRef = useRef(null);

  useEffect(() => {
    let alive = true;
    const media = navigator.mediaDevices;
    if (!media?.getUserMedia) {
      setError("This browser can't reach a camera or microphone.");
      return undefined;
    }

    media
      .getUserMedia({
        video: cameraId ? { deviceId: { exact: cameraId } } : true,
        audio: micId ? { deviceId: { exact: micId } } : true,
      })
      .then(async (next) => {
        if (!alive) {
          next.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = next;
        setStream(next);
        setError(null);
        // Names only appear once permission is granted.
        const listed = await media.enumerateDevices().catch(() => []);
        if (!alive) return;
        setDevices({
          cameras: listed.filter((device) => device.kind === "videoinput"),
          mics: listed.filter((device) => device.kind === "audioinput"),
        });
      })
      .catch((mediaError) => {
        if (!alive) return;
        setError(
          mediaError?.name === "NotAllowedError"
            ? "Camera and microphone access was blocked. Allow it in your browser to be seen and heard."
            : "No camera or microphone was found — you can still join and listen."
        );
      });

    return () => {
      alive = false;
    };
  }, [cameraId, micId]);

  useEffect(
    () => () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    },
    []
  );

  useEffect(() => {
    stream?.getVideoTracks().forEach((track) => {
      track.enabled = cameraOn;
    });
  }, [stream, cameraOn]);

  useEffect(() => {
    stream?.getAudioTracks().forEach((track) => {
      track.enabled = micOn;
    });
  }, [stream, micOn]);

  const shareScreen = useCallback(async () => {
    const media = navigator.mediaDevices;
    if (!media?.getDisplayMedia) {
      setError("This browser can't share a screen.");
      return false;
    }
    try {
      const next = await media.getDisplayMedia({ video: true, audio: false });
      next.getVideoTracks()[0]?.addEventListener("ended", () => setScreen(null));
      setScreen(next);
      return true;
    } catch {
      // Closing the browser's own picker is a choice, not a failure.
      return false;
    }
  }, []);

  const stopShare = useCallback(() => {
    setScreen((current) => {
      current?.getTracks().forEach((track) => track.stop());
      return null;
    });
  }, []);

  return {
    stream,
    screen,
    cameraOn,
    micOn,
    devices,
    cameraId,
    micId,
    setCameraId,
    setMicId,
    toggleCamera: () => setCameraOn((on) => !on),
    toggleMic: () => setMicOn((on) => !on),
    shareScreen,
    stopShare,
    error,
  };
}
