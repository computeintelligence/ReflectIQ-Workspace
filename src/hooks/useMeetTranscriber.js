import { useCallback, useEffect, useRef, useState } from "react";
import { saveMeetingTranscript, transcribeMeetingChunk } from "@/lib/meet-fns";
import { encodeWav, toBase64 } from "@/lib/audio-wav";
import { transcriptTitle } from "@/lib/meet";

// The meeting's live AI transcriber. It listens to the microphone as raw audio,
// sends one short slice at a time to be read back as words, and writes the
// finished notes into the workspace's storage — once during the call as a safety
// net, and again when the meeting ends.

const SAMPLE_RATE = 16000;
const CHUNK_SECONDS = 8;
const AUTOSAVE_MS = 120000;

export default function useMeetTranscriber({ roomId, stream }) {
  const [language, setLanguage] = useState("en");
  const [lines, setLines] = useState([]);
  const [pending, setPending] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(null);
  const [error, setError] = useState(null);
  const [listening, setListening] = useState(false);

  const languageRef = useRef(language);
  const linesRef = useRef(lines);
  const roomRef = useRef(roomId);
  const startedRef = useRef(new Date());
  const savingRef = useRef(false);
  const savedCountRef = useRef(0);
  const flushRef = useRef(async () => {});

  languageRef.current = language;
  linesRef.current = lines;
  roomRef.current = roomId;

  const save = useCallback(async () => {
    const current = linesRef.current;
    if (!current.length || savingRef.current) return null;
    savingRef.current = true;
    setSaving(true);
    try {
      const result = await saveMeetingTranscript({
        data: {
          roomId: roomRef.current,
          title: transcriptTitle(startedRef.current),
          language: languageRef.current,
          startedAt: startedRef.current.toISOString(),
          endedAt: new Date().toISOString(),
          lines: current.map((line) => ({ at: line.at, text: line.text })),
        },
      });
      savedCountRef.current = current.length;
      setSaved(result);
      setError(null);
      return result;
    } catch (saveError) {
      setError(saveError?.message || "We couldn't save the meeting notes.");
      return null;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }, []);

  // The last words before someone leaves are still notes: read the remaining
  // audio, then save everything in one file.
  const finish = useCallback(async () => {
    await flushRef.current();
    return save();
  }, [save]);

  useEffect(() => {
    const track = stream?.getAudioTracks?.()[0];
    if (!track) return undefined;

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      setError("This browser can't listen in for the notes. Try Chrome, Edge or Safari.");
      return undefined;
    }

    const context = new AudioContextClass({ sampleRate: SAMPLE_RATE });
    const source = context.createMediaStreamSource(new MediaStream([track]));
    const processor = context.createScriptProcessor(4096, 1, 1);
    // A silent sink keeps the processor running without echoing the mic back.
    const sink = context.createGain();
    sink.gain.value = 0;
    source.connect(processor);
    processor.connect(sink);
    sink.connect(context.destination);

    let pieces = [];
    let length = 0;
    let chain = Promise.resolve();

    const send = (chunk) => {
      const at = new Date().toISOString();
      const audio = toBase64(encodeWav(chunk, SAMPLE_RATE));
      chain = chain.then(async () => {
        setPending((count) => count + 1);
        try {
          const result = await transcribeMeetingChunk({ data: { audio, language: languageRef.current } });
          const text = String(result?.text || "").trim();
          if (text) {
            setLines((current) => [...current, { id: `${at}-${current.length}`, at, text }].slice(-600));
          }
          setError(null);
        } catch (chunkError) {
          setError(chunkError?.message || "A part of the call couldn't be transcribed.");
        } finally {
          setPending((count) => Math.max(0, count - 1));
        }
      });
    };

    const flush = (all) => {
      const minimum = SAMPLE_RATE * (all ? 1 : CHUNK_SECONDS);
      if (!length || length < minimum) return;
      const chunk = new Float32Array(length);
      let offset = 0;
      for (const piece of pieces) {
        chunk.set(piece, offset);
        offset += piece.length;
      }
      pieces = [];
      length = 0;
      send(chunk);
    };

    flushRef.current = async () => {
      flush(true);
      await chain.catch(() => {});
    };

    processor.onaudioprocess = (event) => {
      const input = event.inputBuffer.getChannelData(0);
      pieces.push(new Float32Array(input));
      length += input.length;
      flush(false);
    };

    context.resume?.().catch(() => {});
    setListening(true);

    return () => {
      setListening(false);
      processor.onaudioprocess = null;
      source.disconnect();
      processor.disconnect();
      sink.disconnect();
      context.close().catch(() => {});
      flushRef.current = async () => {};
    };
  }, [stream]);

  // Notes are never lost with the tab: they are written while the call is still
  // running, and the file is updated in place.
  useEffect(() => {
    const timer = setInterval(() => {
      if (linesRef.current.length) save();
    }, AUTOSAVE_MS);
    return () => clearInterval(timer);
  }, [save]);

  useEffect(
    () => () => {
      if (linesRef.current.length && savedCountRef.current !== linesRef.current.length) save();
    },
    [save]
  );

  return {
    language,
    setLanguage,
    lines,
    listening,
    pending,
    saving,
    saved,
    error,
    save,
    finish,
  };
}
