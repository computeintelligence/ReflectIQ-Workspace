import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { uid } from "@/lib/deck/model";

const SHARED = ["size", "theme", "masters", "layouts", "footer", "comments", "chat"];

function diff(before, now) {
  const patch = {};
  SHARED.forEach((name) => { if (before[name] !== now[name]) patch[name] = now[name]; });
  if (before.slides !== now.slides) {
    const old = new Map(before.slides.map((slide) => [slide.id, slide]));
    patch.slides = now.slides.filter((slide) => old.get(slide.id) !== slide);
    patch.order = now.slides.map((slide) => slide.id);
  }
  return Object.keys(patch).length ? patch : null;
}

export function applyPatch(deck, patch) {
  const next = { ...deck };
  SHARED.forEach((name) => { if (patch[name]) next[name] = patch[name]; });
  if (patch.order) {
    const all = new Map([...deck.slides, ...(patch.slides || [])].map((slide) => [slide.id, slide]));
    const slides = patch.order.map((id) => all.get(id)).filter(Boolean);
    if (slides.length) next.slides = slides;
  }
  return next;
}

// Live co-editing. Everyone with the file open joins one channel, named by a
// key only editors receive, and sends the slides they touched. "Fast" shares
// each change as it happens; "Strict" holds changes back until Sync is pressed.
export default function useDeckRoom({ deck, live, setDeck, editRef, user }) {
  const [people, setPeople] = useState([]);
  const [mode, setModeState] = useState("fast");
  const [waiting, setWaiting] = useState(0);
  const [unsent, setUnsent] = useState(false);
  const [unread, setUnread] = useState(0);
  const self = useRef(uid());
  const channel = useRef(null);
  const sent = useRef(deck);
  const pending = useRef([]);
  const timer = useRef(0);
  const modeRef = useRef("fast");
  const key = deck.collabKey;

  useEffect(() => {
    let saved = "fast";
    try { saved = window.localStorage.getItem("reflectiq.coedit") === "strict" ? "strict" : "fast"; } catch { /* the default is fine */ }
    modeRef.current = saved;
    setModeState(saved);
  }, []);

  const merge = useCallback((patch) => {
    const before = live.current;
    let next = applyPatch(before, patch);
    // The box being typed in stays mine until I leave it.
    const mine = editRef.current?.id && before.slides.flatMap((slide) => slide.elements.map((el) => [slide.id, el])).find(([, el]) => el.id === editRef.current.id);
    if (mine) next = { ...next, slides: next.slides.map((slide) => (slide.id === mine[0] ? { ...slide, elements: slide.elements.map((el) => (el.id === mine[1].id ? mine[1] : el)) } : slide)) };
    // What was mine and unsent must still go out, so only their part counts as sent.
    sent.current = applyPatch(sent.current, patch);
    live.current = next;
    setDeck(next);
  }, [live, setDeck, editRef]);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    const patch = diff(sent.current, live.current);
    setUnsent(false);
    if (!patch || !channel.current) return;
    sent.current = live.current;
    channel.current.send({ type: "broadcast", event: "patch", payload: patch });
  }, [live]);

  const changed = useCallback(() => {
    if (modeRef.current === "strict") { setUnsent(true); return; }
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 250);
  }, [flush]);

  const sync = useCallback(() => {
    pending.current.splice(0).forEach(merge);
    setWaiting(0);
    flush();
  }, [flush, merge]);

  const setMode = (next) => {
    modeRef.current = next;
    setModeState(next);
    try { window.localStorage.setItem("reflectiq.coedit", next); } catch { /* kept for this visit only */ }
    if (next === "fast") sync();
  };

  const name = user?.full_name || user?.email || "Someone";
  const userId = user?.id;
  useEffect(() => {
    const joined = supabase.channel(`deck:${key}`, { config: { presence: { key: self.current }, broadcast: { self: false } } });
    channel.current = joined;
    joined
      .on("presence", { event: "sync" }, () => {
        const state = joined.presenceState();
        setPeople(Object.entries(state).map(([id, metas]) => ({ id, name: metas[0]?.name || "Someone", user: metas[0]?.user, me: id === self.current })));
      })
      .on("broadcast", { event: "patch" }, ({ payload }) => {
        if (!payload || typeof payload !== "object") return;
        if (payload.chat) setUnread((count) => count + 1);
        if (modeRef.current === "strict") { pending.current.push(payload); setWaiting(pending.current.length); } else merge(payload);
      })
      .subscribe((state) => { if (state === "SUBSCRIBED") joined.track({ name, user: userId }); });
    return () => {
      flush();
      channel.current = null;
      supabase.removeChannel(joined);
    };
  }, [key, name, userId, merge, flush]);

  return { people, mode, setMode, waiting, unsent, sync, changed, pending, unread, clearUnread: () => setUnread(0) };
}
