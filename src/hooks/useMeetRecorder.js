import { useCallback, useEffect, useRef, useState } from "react";

// Recording your own side of the call: MediaRecorder over the camera and
// microphone tracks, handed back as a .webm file when you stop.
export default function useMeetRecorder(stream) {
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);

  const stop = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder?.state === "recording") recorder.stop();
  }, []);

  const start = useCallback(() => {
    if (!stream || recording || typeof MediaRecorder === "undefined") return false;
    const recorder = new MediaRecorder(stream);
    chunksRef.current = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size) chunksRef.current.push(event.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: "video/webm" });
      chunksRef.current = [];
      setRecording(false);
      if (!blob.size) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `reflectiq-meeting-${Date.now()}.webm`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    };
    recorder.start(1000);
    recorderRef.current = recorder;
    setRecording(true);
    return true;
  }, [stream, recording]);

  useEffect(
    () => () => {
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    },
    []
  );

  return { recording, start, stop };
}
