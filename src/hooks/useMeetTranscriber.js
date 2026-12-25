import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { saveMeetingTranscript, transcribeMeetingChunk } from "@/lib/meet-fns";
import { encodeWav, toBase64 } from "@/lib/audio-wav";
import { transcriptTitle } from "@/lib/meet";

// The meeting's live AI transcriber. It listens to the microphone as raw audio,
// sends one short slice at a time to be read back as words in the notes
// language, and writes the finished notes into the workspace's storage — once
// during the call as a safety net, and again when the meeting ends.
//
// Every line carries the name of whoever said it: this device's own speech is
// transcribed here, and the other people's lines arrive from the room channel,
// so the notes read as one transcript of the whole call.

const SAMPLE_RATE = 16000;
// A slice is closed at the first pause after two seconds of speech, so the notes
// follow the call closely and a word is never cut in half; six seconds without a
// pause sends what has been said anyway.
const MIN_CHUNK = SAMPLE_RATE * 2;
const MAX_CHUNK = SAMPLE_RATE * 6;
const SILENCE_RMS = 0.012;
const SILENCE_BUFFERS = 2;
const AUTOSAVE_MS = 120000;

export default function useMeetTranscriber({ roomId, stream, author, remoteLines = [], onLine }) {
  const [enabled, setEnabled] = useState(true);
  const [language, setLanguage] = useState("en");
  const [ownLines, setOwnLines] = useState([]);
  const [pending, setPending] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(null);
  const [error, setError] = useState(null);
  const [listening, setListening] = useState(false);

  // One transcript, oldest line first, whoever said it.
  const lines = useMemo(() => {
    const all = [...ownLines, ...remoteLines];
    return all.sort((a, b) => String(a.at).localeCompare(String(b.at))).slice(-600);
  }, [ownLines, remoteLines]);

  const languageRef = useRef(language);
  const linesRef = useRef(lines);
  const roomRef = useRef(roomId);
  const authorRef = useRef(author);
  const onLineRef = useRef(onLine);
  const startedRef = useRef(new Date());
  const savingRef = useRef(false);
  const savedCountRef = useRef(0);
  const flushRef = useRef(async () => {});

  languageRef.current = language;
  linesRef.current = lines;
  roomRef.current = roomId;
  authorRef.current = author;
  onLineRef.current = onLine;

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
          lines: current.map((line) => ({ at: line.at, author: line.author || "", text: line.text })),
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
    if (!enabled) return undefined;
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
    let quietBuffers = 0;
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
            const line = {
              id: `${at}-${Math.random().toString(36).slice(2, 7)}`,
              at,
              author: authorRef.current || "Guest",
              self: true,
              text,
              language: result?.language || "",
              translated: Boolean(result?.translated),
            };
            setOwnLines((current) => [...current, line].slice(-600));
            onLineRef.current?.({
              id: line.id,
              at: line.at,
              author: line.author,
              text: line.text,
              language: line.language,
              translated: line.translated,
            });
          }
          setError(null);
        } catch (chunkError) {
          setError(chunkError?.message || "A part of the call couldn't be transcribed.");
        } finally {
          setPending((count) => Math.max(0, count - 1));
        }
      });
    };

    const flush = () => {
      if (!length) return;
      const chunk = new Float32Array(length);
      let offset = 0;
      for (const piece of pieces) {
        chunk.set(piece, offset);
        offset += piece.length;
      }
      pieces = [];
      length = 0;
      quietBuffers = 0;
      send(chunk);
    };

    flushRef.current = async () => {
      flush();
      await chain.catch(() => {});
    };

    processor.onaudioprocess = (event) => {
      const input = event.inputBuffer.getChannelData(0);
      const piece = new Float32Array(input);
      pieces.push(piece);
      length += piece.length;

      let energy = 0;
      for (let index = 0; index < piece.length; index += 1) energy += piece[index] * piece[index];
      quietBuffers = Math.sqrt(energy / piece.length) < SILENCE_RMS ? quietBuffers + 1 : 0;

      if (length >= MAX_CHUNK || (length >= MIN_CHUNK && quietBuffers >= SILENCE_BUFFERS)) flush();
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
  }, [stream, enabled]);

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
    enabled,
    setEnabled,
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
