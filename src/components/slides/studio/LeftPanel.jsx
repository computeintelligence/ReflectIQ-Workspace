import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ChevronUp, MessageSquarePlus, Send, Trash2, X } from "lucide-react";
import { ScaledSlide } from "@/components/slides/SlideView";
import { Mini, Tick, field, ghost, solid } from "@/components/slides/studio/ui";
import { htmlToText, replaceInHtml, textSpots, uid, writeSpot } from "@/lib/deck/model";
import { cn } from "@/lib/utils";

const when = (iso) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function Head({ title, onClose }) {
  return <div className="flex h-10 shrink-0 items-center justify-between px-3"><h2 className="text-[13px] font-semibold">{title}</h2><Mini icon={X} label="Close panel" onClick={onClose} /></div>;
}

function Thumbs({ d, ui, width }) {
  const [over, setOver] = useState(null);
  const active = useRef(null);
  const drag = useRef(null);
  useEffect(() => { active.current?.scrollIntoView({ block: "nearest" }); }, [d.index, d.scope]);

  if (d.scope) {
    return d.deck.masters.map((master, m) => (
      <div key={master.id}>
        {[{ item: master, kind: "master" }, ...d.deck.layouts.filter((item) => item.master === master.id).map((item) => ({ item, kind: "layout" }))].map(({ item, kind }) => {
          const on = d.scope.id === item.id;
          const size = kind === "master" ? width : width - 34;
          return (
            <div key={item.id} className="flex gap-2 px-2 py-[7px]" ref={on ? active : null}>
              <span className="w-4 shrink-0 text-right text-[12px]">{kind === "master" ? m + 1 : ""}</span>
              <button type="button" aria-label={kind === "master" ? item.name : `${item.name} layout`} title={item.name} onClick={() => d.setScope({ kind, id: item.id })} onContextMenu={(event) => { event.preventDefault(); d.setScope({ kind, id: item.id }); ui.masterMenu(event); }} className={cn("ml-auto border-[3px] outline-none", on ? "border-[#2b66d4]" : "border-[#d5d5d5] hover:border-[#9bb7ea]")}>
                <ScaledSlide deck={d.deck} slide={item} kind={kind} urls={d.urls} width={size} className="pointer-events-none" />
              </button>
            </div>
          );
        })}
      </div>
    ));
  }

  return d.deck.slides.map((slide, i) => {
    const notes = d.deck.comments.filter((note) => note.slide === slide.id && !note.done).length;
    return (
      <div
        key={slide.id}
        ref={i === d.index ? active : null}
        draggable
        onDragStart={(event) => { drag.current = i; event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", String(i)); }}
        onDragOver={(event) => { if (drag.current === null) return; event.preventDefault(); setOver(i); }}
        onDragEnd={() => { drag.current = null; setOver(null); }}
        onDrop={(event) => { event.preventDefault(); if (drag.current !== null) d.moveSlide(drag.current, i); drag.current = null; setOver(null); }}
        className={cn("flex gap-2 px-2 py-[7px]", over === i && "bg-[#dce7fb]")}
      >
        <span className="w-4 shrink-0 text-right text-[12px]">{i + 1}{slide.transition?.type && slide.transition.type !== "none" && <span title="Has a transition" className="block text-[10px] text-[#2b66d4]">★</span>}{notes > 0 && <span title={`${notes} comments`} className="mt-0.5 block text-[10px] text-[#b57b00]">●</span>}</span>
        <button type="button" aria-label={`Slide ${i + 1}`} aria-current={i === d.index} onClick={() => { d.setIndex(i); ui.setView({ sorter: false }); }} onContextMenu={(event) => { event.preventDefault(); d.setIndex(i); ui.slideMenu(event, i); }} className={cn("border-[3px] outline-none", i === d.index ? "border-[#2b66d4]" : "border-[#d5d5d5] hover:border-[#9bb7ea]", slide.hidden && "opacity-40")}>
          <ScaledSlide deck={d.deck} slide={slide} index={i} urls={d.urls} width={width} className="pointer-events-none" />
        </button>
      </div>
    );
  });
}

export function Sorter({ d, ui }) {
  return <div className="flex min-w-0 flex-1 flex-wrap content-start gap-3 overflow-auto p-5"><Thumbs d={d} ui={ui} width={210} /></div>;
}

const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function FindPanel({ d, ui }) {
  const [find, setFind] = useState("");
  const [swap, setSwap] = useState("");
  const [exact, setExact] = useState(false);
  const [whole, setWhole] = useState(false);
  const [at, setAt] = useState(0);
  const word = escapeRe(find);
  const rule = find ? new RegExp(whole ? `(?<![\\p{L}\\p{N}])${word}(?![\\p{L}\\p{N}])` : word, exact ? "gu" : "giu") : null;
  const hits = rule ? d.deck.slides.flatMap((slide, index) => textSpots(slide).filter((spot) => htmlToText(spot.html).match(rule)).map((spot) => ({ ...spot, index }))) : [];
  const go = (to) => { if (!hits.length) return; const next = (to + hits.length) % hits.length; setAt(next); d.setScope(null); d.setIndex(hits[next].index); d.setSel([hits[next].el.id]); };
  const replace = (list) => {
    if (!list.length) return;
    let count = 0;
    d.commit((deck) => list.reduce((now, hit) => writeSpot(now, hit.key, replaceInHtml(hit.html, (text) => text.replace(rule, () => { count += 1; return swap; }))), deck));
    ui.say(count ? `${count} replaced` : "Those words are split by formatting. Edit them on the slide.");
  };
  return (
    <div className="space-y-2 px-3 pb-3 text-[12.5px]">
      <input autoFocus aria-label="Find" placeholder="Find" value={find} onChange={(event) => { setFind(event.target.value); setAt(0); }} onKeyDown={(event) => { if (event.key === "Enter") go(event.shiftKey ? at - 1 : at + 1); }} className={field} />
      <input aria-label="Replace with" placeholder="Replace with" value={swap} onChange={(event) => setSwap(event.target.value)} className={field} />
      <div className="flex gap-1.5"><button type="button" className={ghost} disabled={!hits.length} onClick={() => replace([hits[Math.min(at, hits.length - 1)]])}>Replace</button><button type="button" className={ghost} disabled={!hits.length} onClick={() => replace(hits)}>Replace all</button></div>
      <Tick label="Case sensitive" checked={exact} onChange={setExact} />
      <Tick label="Whole words only" checked={whole} onChange={setWhole} />
      {find && <div className="flex items-center justify-between border-t border-[#e6e6e6] pt-2"><span role="status">{hits.length ? `${Math.min(at + 1, hits.length)} of ${hits.length} text boxes` : "Nothing found"}</span><span className="flex"><Mini icon={ChevronUp} label="Previous result" disabled={!hits.length} onClick={() => go(at - 1)} /><Mini icon={ChevronDown} label="Next result" disabled={!hits.length} onClick={() => go(at + 1)} /></span></div>}
      {hits.map((hit, i) => <button key={hit.key} type="button" onClick={() => go(i)} className={cn("block w-full truncate rounded px-2 py-1.5 text-left hover:bg-[#ececec]", i === at && "bg-[#dce7fb]")}><b>{hit.index + 1}</b> · {htmlToText(hit.html)}</button>)}
    </div>
  );
}

function Comments({ d, ui }) {
  const [draft, setDraft] = useState("");
  const [reply, setReply] = useState("");
  const [done, setDone] = useState(false);
  const input = useRef(null);
  useEffect(() => { if (ui.panelFocus) input.current?.focus(); }, [ui.panelFocus]);
  const me = d.user?.full_name || d.user?.email || "You";
  const all = d.deck.comments;
  const change = (id, patch) => d.commit((now) => ({ ...now, comments: now.comments.map((note) => (note.id === id ? { ...note, ...patch(note) } : note)) }));
  const add = () => {
    if (!draft.trim()) return;
    const el = d.one;
    const note = { id: uid(), slide: d.slide.id, x: el ? el.x + el.w : 40, y: el ? Math.max(20, el.y) : 40, text: draft.trim().slice(0, 2000), by: me, userId: d.user?.id, at: new Date().toISOString(), replies: [], done: false };
    d.commit((now) => ({ ...now, comments: [...now.comments, note] }));
    setDraft("");
    ui.setNote(note.id);
  };
  const shown = all.filter((note) => done || !note.done);
  return (
    <div className="space-y-2 px-3 pb-3 text-[12.5px]">
      <textarea ref={input} aria-label="New comment" rows={3} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={d.one ? "Comment on the selected object" : `Comment on slide ${d.index + 1}`} className={cn(field, "h-auto py-1.5")} />
      <button type="button" className={cn(solid, "w-full")} disabled={!draft.trim()} onClick={add}><MessageSquarePlus className="h-4 w-4" />Add comment</button>
      <Tick label="Show resolved" checked={done} onChange={setDone} />
      {!shown.length && <p className="py-4 text-center text-[#767676]">No comments yet.</p>}
      {shown.map((note) => {
        const where = d.deck.slides.findIndex((slide) => slide.id === note.slide);
        const open = ui.note === note.id;
        return (
          <div key={note.id} className={cn("rounded-lg border bg-white p-2.5", open ? "border-[#2b66d4]" : "border-[#e0e0e0]", note.done && "opacity-60")}>
            <button type="button" className="block w-full text-left" onClick={() => { ui.setNote(note.id); setReply(""); d.setScope(null); if (where >= 0) d.setIndex(where); }}>
              <span className="flex justify-between gap-2"><b className="truncate">{note.by}</b><span className="shrink-0 text-[11px] text-[#767676]">Slide {where + 1}</span></span>
              <span className="block text-[11px] text-[#767676]">{when(note.at)}</span>
              <span className="mt-1 block whitespace-pre-wrap break-words">{note.text}</span>
            </button>
            {(note.replies || []).map((item) => <p key={item.id} className="mt-1.5 border-l-2 border-[#dcdcdc] pl-2"><b>{item.by}</b> {item.text}</p>)}
            {open && (
              <div className="mt-2 flex gap-1">
                <input aria-label="Reply" value={reply} onChange={(event) => setReply(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && reply.trim()) { change(note.id, (now) => ({ replies: [...(now.replies || []), { id: uid(), by: me, text: reply.trim().slice(0, 1000) }] })); setReply(""); } }} placeholder="Reply, then Enter" className={cn(field, "h-7")} />
                <Mini icon={Check} label={note.done ? "Reopen comment" : "Resolve comment"} active={note.done} onClick={() => change(note.id, (now) => ({ done: !now.done }))} />
                <Mini icon={Trash2} label="Delete comment" onClick={() => d.commit((now) => ({ ...now, comments: now.comments.filter((item) => item.id !== note.id) }))} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Chat({ d }) {
  const [text, setText] = useState("");
  const end = useRef(null);
  const chat = d.deck.chat || [];
  const { clearUnread } = d.room;
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); clearUnread(); }, [chat.length, clearUnread]);
  const send = () => {
    if (!text.trim()) return;
    d.commit((now) => ({ ...now, chat: [...(now.chat || []), { id: uid(), by: d.user?.full_name || d.user?.email || "You", userId: d.user?.id, text: text.trim().slice(0, 1000), at: new Date().toISOString() }].slice(-200) }), "", true);
    setText("");
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col text-[12.5px]">
      <div className="px-3 pb-2"><p className="text-[11px] text-[#666]">{d.room.people.length > 1 ? `${d.room.people.length} people here` : "Only you are here. Share an edit link to invite others."}</p><div className="mt-1 flex flex-wrap gap-1">{d.room.people.map((item) => <span key={item.id} className="rounded-full bg-[#e6edfb] px-2 py-0.5 text-[11px]">{item.name}{item.me ? " (you)" : ""}</span>)}</div></div>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3">{chat.map((item) => <div key={item.id} className={cn("max-w-[90%] rounded-lg px-2.5 py-1.5", item.userId === d.user?.id ? "ml-auto bg-[#dce7fb]" : "border border-[#e0e0e0] bg-white")}><p className="text-[11px] text-[#666]">{item.by} · {when(item.at)}</p><p className="whitespace-pre-wrap break-words">{item.text}</p></div>)}<span ref={end} /></div>
      <div className="flex gap-1 p-3"><input aria-label="Message" value={text} onChange={(event) => setText(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") send(); }} placeholder="Message" className={field} /><button type="button" aria-label="Send message" onClick={send} className={solid}><Send className="h-4 w-4" /></button></div>
    </div>
  );
}

const KEYS = [["F5", "Start the show"], ["Ctrl+M", "New slide"], ["Ctrl+D", "Duplicate"], ["Ctrl+G", "Group"], ["Ctrl+Z / Y", "Undo / redo"], ["Ctrl+F", "Find"], ["Ctrl+S", "Save now"], ["Arrows", "Nudge (Shift: faster)"], ["Tab", "Next object, or indent"], ["Alt+drag", "Move without snapping"]];
function Info({ d }) {
  const words = d.deck.slides.flatMap(textSpots).map((spot) => htmlToText(spot.html)).join(" ").split(/\s+/).filter(Boolean).length;
  return (
    <div className="space-y-3 px-3 pb-3 text-[12.5px]">
      <label className="block">Name<input aria-label="Presentation name" value={d.title} onChange={(event) => d.rename(event.target.value)} className={cn(field, "mt-1")} /></label>
      <dl className="space-y-1">{[["Slides", d.deck.slides.length], ["Words", words], ["Speaking time", `about ${Math.max(1, Math.round(words / 60))} min`], ["Theme", d.deck.theme.name || "Custom"], ["Size", `${d.deck.size.w} × ${d.deck.size.h}`], ["Comments", d.deck.comments.length]].map(([name, value]) => <div key={name} className="flex justify-between"><dt className="text-[#666]">{name}</dt><dd>{value}</dd></div>)}</dl>
      <h3 className="font-semibold">Keyboard shortcuts</h3>
      <dl className="space-y-1">{KEYS.map(([key, does]) => <div key={key} className="flex justify-between gap-2"><dt className="font-medium">{key}</dt><dd className="text-right text-[#666]">{does}</dd></div>)}</dl>
    </div>
  );
}

function Talk({ d }) {
  return <div className="space-y-3 px-3 pb-3 text-[12.5px]">{d.deck.slides.map((slide, i) => <label key={slide.id} className="block"><button type="button" className="font-semibold hover:underline" onClick={() => d.setIndex(i)}>Slide {i + 1}</button><textarea aria-label={`Notes for slide ${i + 1}`} rows={3} value={slide.notes || ""} onChange={(event) => { const notes = event.target.value; d.commit((now) => ({ ...now, slides: now.slides.map((item) => (item.id === slide.id ? { ...item, notes } : item)) }), `notes-${slide.id}`); }} placeholder="What you will say" className={cn(field, "mt-1 h-auto py-1.5")} /></label>)}</div>;
}

export default function LeftPanel({ d, ui }) {
  const { panel } = ui;
  if (!panel) return null;
  const close = () => ui.setPanel(null);
  const body = { search: ["Find and replace", FindPanel], comments: ["Comments", Comments], chat: ["Chat", Chat], talk: ["Speaker notes", Talk], info: ["About this presentation", Info] }[panel];
  const Body = body?.[1];
  return (
    <aside className="flex w-[196px] shrink-0 flex-col border-r border-[#d4d4d4] bg-white xl:w-[258px]" aria-label={body?.[0] || "Slides"}>
      {panel === "slides" ? <div className="min-h-0 flex-1 overflow-y-auto py-1 xl:hidden"><Thumbs d={d} ui={ui} width={142} /></div> : null}
      {panel === "slides" ? <div className="hidden min-h-0 flex-1 overflow-y-auto py-1 xl:block"><Thumbs d={d} ui={ui} width={200} /></div> : null}
      {Body && <><Head title={body[0]} onClose={close} />{panel === "chat" ? <Body d={d} ui={ui} /> : <div className="min-h-0 flex-1 overflow-y-auto"><Body d={d} ui={ui} /></div>}</>}
    </aside>
  );
}
