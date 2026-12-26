import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/api/supabaseClient";

export const CHAT_LIMIT = 2000;

// Supabase closes the channel of anyone who updates their presence more than a
// few times in thirty seconds. Presence therefore only says who is here, within
// a budget that keeps room for leaving and coming back, while each change of
// microphone, camera or hand is broadcast the moment it happens.
const PRESENCE_WINDOW_MS = 31000;
const PRESENCE_BUDGET = { change: 2, leave: 3, join: 4 };
const RESUBSCRIBE_MS = 3000;

// Who is in the room, what they're doing and what they say. Presence, chat,
// reactions, call signalling and the live transcript travel over one Supabase
// realtime channel.
//
// `presence` is null until this person joins: the green room can see who is in
// the call, but announces nothing, and ignores everything said inside.
export default function useMeetRoom({ roomId, presence, onMuted }) {
  const [present, setPresent] = useState([]);
  const [latest, setLatest] = useState({});
  const [attempt, setAttempt] = useState(0);
  const [reactions, setReactions] = useState([]);
  const [speech, setSpeech] = useState([]);
  const [chat, setChat] = useState([]);
  const [connected, setConnected] = useState(false);
  const channelRef = useRef(null);
  const presenceRef = useRef(presence);
  const mutedRef = useRef(onMuted);
  const presenceCalls = useRef([]);
  const trackedOn = useRef(null);
  const signalListeners = useRef(new Set());
  const [selfId] = useState(() => `meet-${Math.random().toString(36).slice(2, 10)}`);

  presenceRef.current = presence;
  mutedRef.current = onMuted;

  useEffect(() => {
    if (!roomId) return undefined;
    let alive = true;
    let retry = null;
    presenceCalls.current = [];
    const channel = supabase.channel(`meet:${roomId}`, {
      config: { presence: { key: selfId }, broadcast: { self: false } },
    });
    channelRef.current = channel;

    const inCall = (handler) => (message) => {
      if (alive && presenceRef.current && message?.payload) handler(message.payload);
    };

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        // A state change can briefly list one person twice; the last is newest.
        const list = Object.entries(state)
          .filter(([, metas]) => metas.length)
          .map(([key, metas]) => ({ ...metas[metas.length - 1], id: key }));
        if (alive) setPresent(list);
      })
      // Presence may be a few seconds old, so a newcomer is told how things are.
      .on("presence", { event: "join" }, ({ key, currentPresences }) => {
        if (!alive || key === selfId || currentPresences?.length || !presenceRef.current) return;
        channel.send({ type: "broadcast", event: "state", payload: { ...presenceRef.current, id: selfId } });
      })
      .on("presence", { event: "leave" }, ({ key, currentPresences }) => {
        if (!alive || currentPresences?.length) return;
        setLatest(({ [key]: _left, ...rest }) => rest);
      })
      .on("broadcast", { event: "state" }, ({ payload }) => {
        if (alive && payload?.id) setLatest((current) => ({ ...current, [payload.id]: payload }));
      })
      .on("broadcast", { event: "reaction" }, inCall((payload) => {
        setReactions((current) => [...current, payload].slice(-20));
      }))
      .on("broadcast", { event: "chat" }, inCall((payload) => {
        const message = {
          id: String(payload.id),
          name: String(payload.name || "Guest").slice(0, 120),
          text: String(payload.text || "").slice(0, CHAT_LIMIT),
          at: new Date().toISOString(),
          self: false,
        };
        if (message.text) setChat((current) => [...current, message].slice(-500));
      }))
      .on("broadcast", { event: "mute" }, inCall((payload) => {
        if (payload.to === selfId) mutedRef.current?.(String(payload.by || "Someone").slice(0, 120));
      }))
      .on("broadcast", { event: "signal" }, inCall((payload) => {
        if (payload.to === selfId && payload.from) signalListeners.current.forEach((listener) => listener(payload));
      }))
      // Each person's device transcribes its own microphone and shares the line,
      // so everyone sees one transcript with a name against every sentence.
      .on("broadcast", { event: "transcript" }, inCall((payload) => {
        setSpeech((current) => [...current, { ...payload, self: false }].slice(-600));
      }))
      .subscribe((status) => {
        if (!alive) return;
        setConnected(status === "SUBSCRIBED");
        // Closed by the server: the client library won't come back by itself.
        if (status === "CLOSED") retry = setTimeout(() => setAttempt((count) => count + 1), RESUBSCRIBE_MS);
      });

    return () => {
      alive = false;
      clearTimeout(retry);
      setConnected(false);
      channelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [roomId, selfId, attempt]);

  // Tell everyone now, and bring presence up to date when the budget allows.
  const presenceKey = presence ? JSON.stringify(presence) : "";
  useEffect(() => {
    const channel = channelRef.current;
    if (!connected || !channel) return undefined;
    const here = Boolean(presenceKey);
    const tracked = trackedOn.current === channel;
    if (!here && !tracked) return undefined;
    const state = here ? JSON.parse(presenceKey) : { gone: true };
    channel.send({ type: "broadcast", event: "state", payload: { ...state, id: selfId } });

    const budget = PRESENCE_BUDGET[!here ? "leave" : tracked ? "change" : "join"];
    let timer = null;
    const update = () => {
      const now = Date.now();
      const recent = presenceCalls.current.filter((at) => now - at < PRESENCE_WINDOW_MS);
      presenceCalls.current = recent;
      if (recent.length >= budget) {
        timer = setTimeout(update, recent[recent.length - budget] + PRESENCE_WINDOW_MS - now + 50);
        return;
      }
      recent.push(now);
      trackedOn.current = here ? channel : null;
      if (here) channel.track(state);
      else channel.untrack();
    };
    update();
    return () => clearTimeout(timer);
  }, [connected, presenceKey, selfId]);

  const participants = useMemo(
    () => present.map((person) => ({ ...person, ...latest[person.id] })).filter((person) => !person.gone),
    [present, latest]
  );

  const send = useCallback((event, payload) => {
    if (presenceRef.current) channelRef.current?.send({ type: "broadcast", event, payload });
  }, []);

  const shareLine = useCallback((line) => send("transcript", line), [send]);

  const sendSignal = useCallback((to, message) => send("signal", { ...message, to, from: selfId }), [send, selfId]);

  const onSignal = useCallback((listener) => {
    const listeners = signalListeners.current;
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, []);

  const react = useCallback(
    (emoji) => {
      const id = `${selfId}-${Date.now()}`;
      setReactions((current) => [...current, { id, emoji, name: "You" }].slice(-20));
      send("reaction", { id, emoji, name: presenceRef.current?.name || "Guest" });
    },
    [send, selfId]
  );

  const clearReaction = useCallback((id) => {
    setReactions((current) => current.filter((reaction) => reaction.id !== id));
  }, []);

  const sendChat = useCallback(
    (value) => {
      const text = String(value || "").trim().slice(0, CHAT_LIMIT);
      if (!text) return;
      const id = `${selfId}-${Date.now()}`;
      const name = presenceRef.current?.name || "Guest";
      setChat((current) => [...current, { id, name, text, at: new Date().toISOString(), self: true }].slice(-500));
      send("chat", { id, name, text });
    },
    [send, selfId]
  );

  const mutePerson = useCallback(
    (to) => send("mute", { to, by: presenceRef.current?.name || "Someone" }),
    [send]
  );

  return {
    participants,
    reactions,
    speech,
    chat,
    connected,
    selfId,
    react,
    clearReaction,
    sendChat,
    mutePerson,
    shareLine,
    sendSignal,
    onSignal,
  };
}
