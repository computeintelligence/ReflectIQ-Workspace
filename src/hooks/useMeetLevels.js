import { useEffect, useRef, useState } from "react";

const TICK_MS = 120;
const LOUD = 0.018;
const HOLD_MS = 600;
const SWITCH_MS = 1500;

function readLevel(analyser, buffer) {
  analyser.getFloatTimeDomainData(buffer);
  let energy = 0;
  for (let index = 0; index < buffer.length; index += 1) energy += buffer[index] * buffer[index];
  return Math.sqrt(energy / buffer.length);
}

function openContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  const context = new AudioContextClass();
  const wake = () => context.resume().catch(() => {});
  wake();
  window.addEventListener("pointerdown", wake);
  return {
    context,
    close: () => {
      window.removeEventListener("pointerdown", wake);
      context.close().catch(() => {});
    },
  };
}

// Who is talking. `streams` maps a participant id to a stream; the answer only
// changes when someone starts or stops, so the room doesn't redraw every tick.
export default function useMeetLevels({ streams, selfId, selfMuted, enabled }) {
  const [speaking, setSpeaking] = useState("");
  const [activeId, setActiveId] = useState(null);
  const streamsRef = useRef(streams);
  const mutedRef = useRef(selfMuted);
  streamsRef.current = streams;
  mutedRef.current = selfMuted;

  useEffect(() => {
    if (!enabled) return undefined;
    const audio = openContext();
    if (!audio) return undefined;
    const nodes = new Map();
    const buffer = new Float32Array(1024);
    let current = null;
    let switchedAt = 0;

    const timer = setInterval(() => {
      const now = Date.now();
      const wanted = streamsRef.current;
      for (const [id, node] of nodes) {
        if (wanted[id]?.getAudioTracks()[0] === node.track) continue;
        node.source.disconnect();
        nodes.delete(id);
      }
      for (const [id, stream] of Object.entries(wanted)) {
        const track = stream?.getAudioTracks()[0];
        if (!track || nodes.has(id)) continue;
        const source = audio.context.createMediaStreamSource(new MediaStream([track]));
        const analyser = audio.context.createAnalyser();
        analyser.fftSize = 1024;
        source.connect(analyser);
        nodes.set(id, { track, source, analyser, loudAt: 0, level: 0 });
      }

      const talking = [];
      let loudest = null;
      for (const [id, node] of nodes) {
        node.level = node.level * 0.6 + readLevel(node.analyser, buffer) * 0.4;
        if (node.level > LOUD) node.loudAt = now;
        if (now - node.loudAt > HOLD_MS) continue;
        talking.push(id);
        if (id !== selfId && (!loudest || node.level > nodes.get(loudest).level)) loudest = id;
      }
      if (loudest && loudest !== current && (!talking.includes(current) || now - switchedAt > SWITCH_MS)) {
        current = loudest;
        switchedAt = now;
        setActiveId(loudest);
      }
      setSpeaking(talking.sort().join(","));
    }, TICK_MS);

    return () => {
      clearInterval(timer);
      nodes.forEach((node) => node.source.disconnect());
      audio.close();
      setSpeaking("");
      setActiveId(null);
    };
  }, [enabled, selfId]);

  const ids = speaking ? speaking.split(",") : [];
  const selfTalking = ids.includes(selfId);
  return {
    speaking: new Set(selfMuted ? ids.filter((id) => id !== selfId) : ids),
    activeId,
    talkingWhileMuted: selfMuted && selfTalking,
  };
}

// A single stream's level from 0 to 1, written straight to an element's width.
export function useLevelMeter(stream, on) {
  const barRef = useRef(null);
  useEffect(() => {
    const bar = barRef.current;
    const track = stream?.getAudioTracks()[0];
    if (!on || !track) {
      if (bar) bar.style.width = "0%";
      return undefined;
    }
    const audio = openContext();
    if (!audio) return undefined;
    const source = audio.context.createMediaStreamSource(new MediaStream([track]));
    const analyser = audio.context.createAnalyser();
    analyser.fftSize = 1024;
    source.connect(analyser);
    const buffer = new Float32Array(1024);
    const timer = setInterval(() => {
      if (barRef.current) barRef.current.style.width = `${Math.min(100, readLevel(analyser, buffer) * 500)}%`;
    }, 60);
    return () => {
      clearInterval(timer);
      source.disconnect();
      audio.close();
    };
  }, [stream, on]);
  return barRef;
}
