import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/api/supabaseClient";

// Who is in the room, what they're doing and what they say. Presence and
// messages travel over one Supabase realtime channel, so a second tab or a
// colleague who opens the same link really does appear in the list.
export default function useMeetRoom({ roomId, presence }) {
  const [participants, setParticipants] = useState([]);
  const [messages, setMessages] = useState([]);
  const [reactions, setReactions] = useState([]);
  const [connected, setConnected] = useState(false);
  const channelRef = useRef(null);
  const presenceRef = useRef(presence);
  const selfId = useRef(`meet-${Math.random().toString(36).slice(2, 10)}`);

  presenceRef.current = presence;

  useEffect(() => {
    if (!roomId) return undefined;
    let alive = true;
    const channel = supabase.channel(`meet:${roomId}`, {
      config: { presence: { key: selfId.current }, broadcast: { self: false } },
    });
    channelRef.current = channel;

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        const list = Object.entries(state).flatMap(([key, metas]) =>
          metas.map((meta) => ({ id: key, ...meta }))
        );
        if (alive) setParticipants(list);
      })
      .on("broadcast", { event: "chat" }, ({ payload }) => {
        if (alive) setMessages((current) => [...current, payload].slice(-200));
      })
      .on("broadcast", { event: "reaction" }, ({ payload }) => {
        if (alive) setReactions((current) => [...current, payload].slice(-12));
      })
      .subscribe((status) => {
        if (!alive) return;
        setConnected(status === "SUBSCRIBED");
        if (status === "SUBSCRIBED") channel.track(presenceRef.current);
      });

    return () => {
      alive = false;
      channelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [roomId]);

  // Everyone sees the new camera, microphone and hand state as it changes.
  useEffect(() => {
    if (connected) channelRef.current?.track(presence);
  }, [connected, presence.name, presence.cameraOn, presence.micOn, presence.handRaised]);

  const send = useCallback((body) => {
    const text = String(body || "").trim();
    if (!text) return;
    const message = {
      id: `${selfId.current}-${Date.now()}`,
      author: presenceRef.current.name,
      body: text,
      at: new Date().toISOString(),
    };
    setMessages((current) => [...current, { ...message, self: true }].slice(-200));
    channelRef.current?.send({ type: "broadcast", event: "chat", payload: message });
  }, []);

  const react = useCallback((emoji) => {
    const payload = { id: `${selfId.current}-${Date.now()}`, emoji };
    setReactions((current) => [...current, payload].slice(-12));
    channelRef.current?.send({ type: "broadcast", event: "reaction", payload });
  }, []);

  return { participants, messages, reactions, connected, selfId: selfId.current, send, react };
}
