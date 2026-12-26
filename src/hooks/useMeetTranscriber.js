import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { saveMeetingTranscript, transcribeMeetingChunk } from "@/lib/meet-fns";
import { encodeWav, toBase64 } from "@/lib/audio-wav";
import { transcriptTitle } from "@/lib/meet";
import { Resampler, SPEECH_RATE, SpeechDetector } from "@/lib/meet-speech";

// The meeting's live AI transcriber. It listens to this device's microphone,
// sends only what somebody actually said, one utterance at a time, and writes
// the finished notes into the workspace's storage: during the call as a safety
// net, and again when the meeting ends.
//
// Every line carries the name of whoever said it: this device's own speech is
// transcribed here, and the other people's lines arrive from the room channel,
// so the notes read as one transcript of the whole call.

const AUTOSAVE_MS = 120000;
const MAX_LINES = 5000;
const MAX_TEXT = 2000;

const clip = (value, length) => String(value || "").slice(0, length);

// Some browsers refuse to read a microphone at any rate but its own.
function openMicrophone(track) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  const media = new MediaStream([track]);
  let context = new AudioContextClass({ sampleRate: SPEECH_RATE });
  try {
    return { context, source: context.createMediaStreamSource(media) };
  } catch {
    context.close().catch(() => {});
    context = new AudioContextClass();
    return { context, source: context.createMediaStreamSource(media) };
  }
}

export default function useMeetTranscriber({ roomId, stream, author, remoteLines, onLine }) {
  const [enabled, setEnabled] = useState(true);
  const [language, setLanguage] = useState("");
  const [spoken, setSpoken] = useState("");
  const [ownLines, setOwnLines] = useState([]);
  const [othersLines, setOthersLines] = useState([]);
  // What the person changed by hand: { [id]: text }, or null for a removed line.
  const [edits, setEdits] = useState({});
  const [pending, setPending] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(null);
  const [error, setError] = useState(null);
  const [listening, setListening] = useState(false);
  const [hearing, setHearing] = useState(false);

  // The room only remembers its latest lines; the notes keep them all.
  useEffect(() => {
    if (!remoteLines?.length) return;
    setOthersLines((current) => {
      const known = new Set(current.map((line) => line.id));
      const fresh = remoteLines.filter((line) => line.id && line.text && !known.has(line.id));
      return fresh.length ? [...current, ...fresh].slice(-MAX_LINES) : current;
    });
  }, [remoteLines]);

  // One transcript, oldest line first, whoever said it.
  const lines = useMemo(
    () =>
      [...ownLines, ...othersLines]
        .filter((line) => edits[line.id] !== null)
        .map((line) => (line.id in edits ? { ...line, text: edits[line.id], edited: true } : line))
        .sort((a, b) => String(a.at).localeCompare(String(b.at)))
        .slice(-MAX_LINES),
    [ownLines, othersLines, edits]
  );

  const latest = useRef({});
  latest.current = { language, spoken, lines, roomId, author, onLine };
  const startedRef = useRef(new Date());
  const savingRef = useRef(null);
  const savedLinesRef = useRef(lines);
  const hintRef = useRef("");
  const queueRef = useRef(Promise.resolve());
  const flushRef = useRef(() => {});

  // The notes as they stand, for saving and for the PDF.
  const snapshot = useCallback(() => {
    const now = latest.current;
    return {
      roomId: now.roomId,
      title: transcriptTitle(startedRef.current),
      language: now.language,
      startedAt: startedRef.current.toISOString(),
      endedAt: new Date().toISOString(),
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      lines: now.lines.map((line) => ({
        at: clip(line.at, 40),
        author: clip(line.author, 80),
        text: clip(line.text, MAX_TEXT),
        original: line.translated ? clip(line.original, MAX_TEXT) : "",
      })),
    };
  }, []);

  const save = useCallback(async () => {
    // A save already on its way may miss the last words: let it land, then write
    // what there is now.
    while (savingRef.current) await savingRef.current;
    const current = latest.current.lines;
    if (!current.length) return null;
    const run = async () => {
      setSaving(true);
      try {
        const result = await saveMeetingTranscript({ data: snapshot() });
        savedLinesRef.current = current;
        setSaved(result);
        setError(null);
        return result;
      } catch (saveError) {
        setError(saveError?.message || "We couldn't save the meeting notes.");
        return null;
      } finally {
        savingRef.current = null;
        setSaving(false);
      }
    };
    savingRef.current = run();
    return savingRef.current;
  }, [snapshot]);

  const transcribe = useCallback(({ samples, voicedMs, ageMs }) => {
    const at = new Date(Date.now() - ageMs).toISOString();
    const { language: notesIn, spoken: speaking } = latest.current;
    setPending((count) => count + 1);

    const read = async () => {
      try {
        const audio = toBase64(encodeWav(samples, SPEECH_RATE));
        const result = await transcribeMeetingChunk({
          data: { audio, language: notesIn, spoken: speaking, hint: hintRef.current, voicedMs },
        });
        if (result?.confident) hintRef.current = result.language;
        setError(null);
        const text = String(result?.text || "").trim();
        if (!text) return;
        const line = {
          id: `${at}-${Math.random().toString(36).slice(2, 7)}`,
          at,
          author: latest.current.author || "Guest",
          text,
          original: result.original || text,
          language: result.language || "",
          translated: Boolean(result.translated),
        };
        // Kept in step at once, so a save straight after this one includes it.
        latest.current.lines = [...latest.current.lines, line];
        setOwnLines((current) => [...current, { ...line, self: true }].slice(-MAX_LINES));
        latest.current.onLine?.(line);
      } catch (chunkError) {
        setError(chunkError?.message || "A part of the call couldn't be transcribed.");
      } finally {
        setPending((count) => Math.max(0, count - 1));
      }
    };
    // One at a time, so the lines and the language hint stay in order.
    queueRef.current = queueRef.current.then(read);
  }, []);

  // The last words before someone leaves are still notes: read the remaining
  // audio, then save everything in one file.
  const finish = useCallback(async () => {
    flushRef.current();
    await queueRef.current;
    return save();
  }, [save]);

  useEffect(() => {
    if (!enabled) return undefined;
    const track = stream?.getAudioTracks?.()[0];
    if (!track) return undefined;

    let microphone = null;
    try {
      microphone = openMicrophone(track);
    } catch {
      microphone = null;
    }
    if (!microphone) {
      setError("This browser can't listen in for the notes. Try Chrome, Edge or Safari.");
      return undefined;
    }

    const { context, source } = microphone;
    const processor = context.createScriptProcessor(4096, 1, 1);
    // A silent sink keeps the processor running without echoing the mic back.
    const sink = context.createGain();
    sink.gain.value = 0;
    source.connect(processor);
    processor.connect(sink);
    sink.connect(context.destination);

    const resampler = new Resampler(context.sampleRate, SPEECH_RATE);
    const detector = new SpeechDetector();
    const flush = () => detector.flush().forEach(transcribe);
    flushRef.current = flush;

    let live = null;
    processor.onaudioprocess = (event) => {
      const open = track.enabled && !track.muted && track.readyState === "live";
      if (open !== live) {
        live = open;
        setListening(open);
        // Muting ends the sentence; nothing after it is looked at.
        if (!open) flush();
      }
      if (open) {
        detector.push(resampler.process(event.inputBuffer.getChannelData(0))).forEach(transcribe);
      }
      setHearing(open && detector.active);
    };
    context.resume?.().catch(() => {});

    return () => {
      flush();
      flushRef.current = () => {};
      setListening(false);
      setHearing(false);
      processor.onaudioprocess = null;
      source.disconnect();
      processor.disconnect();
      sink.disconnect();
      context.close().catch(() => {});
    };
  }, [stream, enabled, transcribe]);

  // Notes are never lost with the tab: they are written while the call is still
  // running, and the file is updated in place.
  useEffect(() => {
    const unsaved = () => latest.current.lines.length && latest.current.lines !== savedLinesRef.current;
    const timer = setInterval(() => unsaved() && save(), AUTOSAVE_MS);
    return () => {
      clearInterval(timer);
      if (unsaved()) save();
    };
  }, [save]);

  // Corrections change this person's own notes, not what others see.
  const editLine = useCallback((id, text) => {
    const next = clip(text, MAX_TEXT).trim();
    setEdits((current) => ({ ...current, [id]: next || null }));
  }, []);
  const removeLine = useCallback((id) => setEdits((current) => ({ ...current, [id]: null })), []);

  return {
    enabled,
    setEnabled,
    language,
    setLanguage,
    spoken,
    setSpoken,
    lines,
    listening,
    hearing,
    pending,
    saving,
    saved,
    error,
    save,
    finish,
    snapshot,
    editLine,
    removeLine,
  };
}
