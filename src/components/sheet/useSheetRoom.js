import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { newId } from "@/lib/sheet/model";
import { applyDiff, diffDoc } from "@/lib/sheet/sync";

const COLOURS = ["#d9480f", "#7048e8", "#0b7285", "#c2255c", "#2b8a3e", "#1864ab", "#a61e4d", "#5f3dc4"];
const colourOf = (id) => COLOURS[[...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % COLOURS.length];
// One realtime message is limited in size, so a large change goes in pieces.
const PIECE = 120000;
const PLACE = "reflectiq.sheet.coedit";

// Live co-editing for a shared workbook. Everyone who holds the file's key joins
// one channel, sends the cells they changed and shows where they are working.
export default function useSheetRoom({ wb, me }) {
  const { doc, now, receive, holding, retry, sel, sheet } = wb;
  const [people, setPeople] = useState([]);
  const [places, setPlaces] = useState({});
  const [mode, setModeState] = useState("fast");
  const [waiting, setWaiting] = useState(0);
  const [unread, setUnread] = useState(0);
  const self = useRef(newId("p"));
  const channel = useRef(null);
  const sent = useRef(doc);
  const queue = useRef([]);
  const pieces = useRef(new Map());
  const timer = useRef(null);
  const strict = useRef(false);
  const alone = people.length < 2;
  const key = doc.collabKey;

  useEffect(() => { try { if (window.localStorage.getItem(PLACE) === "strict") { strict.current = true; setModeState("strict"); } } catch { /* the default is fine */ } }, []);
  useEffect(() => { holding.current = strict.current && !alone; }, [holding, alone, mode]);

  const take = useCallback((patch) => {
    sent.current = applyDiff(sent.current, patch);
    receive(patch);
  }, [receive]);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    if (!channel.current) { sent.current = now.current.doc; return; }
    const patch = diffDoc(sent.current, now.current.doc);
    sent.current = now.current.doc;
    if (!patch) return;
    const text = JSON.stringify(patch);
    const id = newId("n");
    const total = Math.ceil(text.length / PIECE);
    for (let i = 0; i < total; i += 1) channel.current.send({ type: "broadcast", event: "patch", payload: { id, i, total, text: text.slice(i * PIECE, (i + 1) * PIECE) } });
  }, [now]);

  const sync = useCallback(() => {
    queue.current.splice(0).forEach(take);
    setWaiting(0);
    flush();
    retry();
  }, [flush, take, retry]);

  // Whatever changed here goes out a moment later, or waits when "Strict" is on.
  useEffect(() => {
    if (!key || (strict.current && !alone)) return undefined;
    timer.current = setTimeout(flush, 200);
    return () => clearTimeout(timer.current);
  }, [doc, key, alone, flush]);
  useEffect(() => { if (alone && strict.current) sync(); }, [alone]); // eslint-disable-line react-hooks/exhaustive-deps

  const { name, id: userId } = me;
  const place = useRef(null);
  place.current = { id: self.current, sheet: sheet.id, area: sel.areas[sel.areas.length - 1] };
  useEffect(() => {
    if (!key) { setPeople([]); return undefined; }
    const joined = supabase.channel(`sheet:${key}`, { config: { presence: { key: self.current }, broadcast: { self: false } } });
    sent.current = now.current.doc;
    const parts = pieces.current;
    joined
      .on("presence", { event: "sync" }, () => {
        setPeople(Object.entries(joined.presenceState()).map(([id, metas]) => ({ id, name: String(metas[0]?.name || "Someone").slice(0, 60), user: metas[0]?.user, color: colourOf(id), me: id === self.current })));
        joined.send({ type: "broadcast", event: "place", payload: place.current });
      })
      .on("broadcast", { event: "place" }, ({ payload }) => { if (payload?.id && payload.area) setPlaces((old) => ({ ...old, [payload.id]: payload })); })
      .on("broadcast", { event: "patch" }, ({ payload }) => {
        const got = parts.get(payload.id) || [];
        got[payload.i] = payload.text;
        parts.set(payload.id, got);
        if (got.filter((text) => text !== undefined).length < payload.total) return;
        parts.delete(payload.id);
        let patch;
        try { patch = JSON.parse(got.join("")); } catch { return; }
        if (patch.chat) setUnread((count) => count + 1);
        if (holding.current) { queue.current.push(patch); setWaiting(queue.current.length); } else take(patch);
      })
      .subscribe((state) => { if (state === "SUBSCRIBED") { channel.current = joined; joined.track({ name, user: userId }); } });
    return () => { flush(); channel.current = null; supabase.removeChannel(joined); };
  }, [key, name, userId, take, flush, now, holding]);

  // Where I am working, a few times a second at most.
  const spot = JSON.stringify(place.current);
  useEffect(() => {
    if (!key || alone) return undefined;
    const wait = setTimeout(() => channel.current?.send({ type: "broadcast", event: "place", payload: place.current }), 150);
    return () => clearTimeout(wait);
  }, [spot, key, alone]);

  const setMode = (next) => {
    strict.current = next === "strict";
    setModeState(next);
    try { window.localStorage.setItem(PLACE, next); } catch { /* kept for this visit only */ }
    if (next === "fast") { holding.current = false; sync(); }
  };
  return { people, others: people.filter((person) => !person.me).map((person) => ({ ...person, ...places[person.id], id: person.id })), mode, setMode, sync, waiting, held: wb.status === "held", unread, clearUnread: useCallback(() => setUnread(0), []) };
}
