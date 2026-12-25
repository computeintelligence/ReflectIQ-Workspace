import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { AlertCircle, Check, ChevronDown, Download, FilePlus2, FolderOutput, Globe, History, Image as ImageIcon, Info, Loader2, Maximize, Megaphone, MessageCircleMore, MessageSquareText, Minus, MoveHorizontal, Pilcrow, Play, Plus, RectangleHorizontal, Save, Search, Shapes, SpellCheck2, Star, Table as TableIcon, Type, Users, GalleryVertical, LayoutTemplate } from "lucide-react";
import { toast } from "sonner";
import useDeck from "@/components/slides/studio/useDeck";
import useDeckAi from "@/components/slides/studio/useDeckAi";
import Canvas from "@/components/slides/studio/Canvas";
import LeftPanel, { Sorter } from "@/components/slides/studio/LeftPanel";
import RightPanel, { sideFits } from "@/components/slides/studio/RightPanel";
import Dialogs from "@/components/slides/studio/Dialogs";
import { AiTab, AnimationTab, ClipGroup, CollaborationTab, DesignTab, DrawTab, HomeTab, InsertTab, MasterTab, PluginsTab, TransitionsTab, ViewTab } from "@/components/slides/studio/Ribbon";
import { Big, Item, Mini, MiniMenu, Pop, Sep, field } from "@/components/slides/studio/ui";
import { LANGUAGES, langName } from "@/components/slides/studio/presets";
import { Picture } from "@/components/slides/studio/art";
import Presenter, { TransitionStage } from "@/components/slides/Presenter";
import ProofPanel from "@/components/proof/ProofPanel";
import useProofread from "@/hooks/useProofread";
import useReflectIQStudio from "@/hooks/useReflectIQStudio";
import { useReflectIQ } from "@/components/reflectiq/reflectiq-context";
import { htmlToText, newDeck, newMaster, packDeck, replaceInHtml, slidesFromTemplate, textSpots, uid, writeSpot } from "@/lib/deck/model";
import { playEffect, playStep } from "@/lib/deck/animations";
import { typograf } from "@/lib/deck/typograf";
import { createDoc } from "@/lib/office";
import { cn } from "@/lib/utils";

const TABS = ["File", "Home", "Insert", "Draw", "Design", "Transitions", "Animation", "Collaboration", "View", "Plugins", "AI Tools"];
const PAGES = { Home: HomeTab, Insert: InsertTab, Draw: DrawTab, Design: DesignTab, Transitions: TransitionsTab, Animation: AnimationTab, Collaboration: CollaborationTab, View: ViewTab, Plugins: PluginsTab, "AI Tools": AiTab, "Slide Master": MasterTab };
const LEFT = [["search", Search, "Find and replace"], ["slides", GalleryVertical, "Slides"], ["comments", MessageSquareText, "Comments"], ["chat", MessageCircleMore, "Chat"], ["talk", Megaphone, "Speaker notes"], ["info", Info, "About this presentation"]];
const RIGHT = [["slide", RectangleHorizontal, "Slide settings"], ["shape", Shapes, "Shape settings"], ["image", ImageIcon, "Picture settings"], ["text", Pilcrow, "Paragraph settings"], ["table", TableIcon, "Table settings"], ["art", Type, "Text art settings"]];
const STORE = "reflectiq.slides";
const VIEW = { left: true, right: true, status: true, notes: false, grid: false, guides: false, snap: true, comments: true, spell: true, sorter: false, compact: false };
const PENS = { pen: { color: "#2e8b3d", width: 4 }, pen2: { color: "#d92d20", width: 4 }, marker: { color: "#ffff33", width: 22, marker: true } };
const readPrefs = () => { try { return JSON.parse(window.localStorage.getItem(STORE)) || {}; } catch { return {}; } };

function FileTab({ d, ui }) {
  const [busy, setBusy] = useState(false);
  const create = async () => {
    setBusy(true);
    try { const record = await createDoc("slides", { snapshot: packDeck(newDeck()) }); window.location.assign(`/slides/${record.id}`); } catch { setBusy(false); toast.error("We couldn't create a presentation."); }
  };
  return (
    <>
      <Link to="/slides" className="flex h-[66px] w-[84px] shrink-0 flex-col items-center gap-1 self-center rounded-md pt-1.5 text-center text-[12px] leading-[13px] hover:bg-[#ececec]"><FolderOutput className="h-[21px] w-[21px]" strokeWidth={1.35} />All<br />presentations</Link>
      <Sep />
      <Big icon={FilePlus2} label="New" disabled={busy} onClick={create} />
      <Big icon={LayoutTemplate} label="Templates" onClick={() => ui.open("templates")} />
      <Big icon={Save} label="Save" onClick={() => d.saveNow().then((ok) => ok && ui.say("Saved"))} />
      <Big icon={Download} label="Download|or print" onClick={() => ui.open("download")} />
      <Sep />
      <Big icon={Users} label="Share" onClick={() => ui.open("share")} />
      <Big icon={History} label="Version|History" disabled={!d.owner} onClick={() => ui.open("versions")} />
      <Sep />
      <label className="mx-2 shrink-0 self-center text-[12px] text-[#555]">Name<input aria-label="Presentation name" value={d.title} onChange={(event) => d.rename(event.target.value)} className={cn(field, "mt-1 block w-56")} /></label>
    </>
  );
}

// The presentation editor: ribbon, slides, canvas and side panels around one deck.
export default function DeckStudio({ file, onSave, shareKey, user }) {
  const d = useDeck({ file, onSave, shareKey, user });
  const [tab, setTab] = useState("Home");
  const [peek, setPeek] = useState(false);
  const [panel, setPanelState] = useState(() => (window.innerWidth < 700 ? null : "slides"));
  const [panelFocus, setPanelFocus] = useState(0);
  const [side, setSide] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [view, setViewState] = useState(VIEW);
  const [zoom, setZoomRaw] = useState(0.5);
  const [fit, setFit] = useState("slide");
  const [tool, setTool] = useState("select");
  const [pens, setPens] = useState(PENS);
  const [note, setNote] = useState(null);
  const [anim, setAnim] = useState(null);
  const [menu, setMenu] = useState(null);
  const [show, setShow] = useState(null);
  const [preview, setPreview] = useState(null);
  const [proofOpen, setProofOpen] = useState(false);
  const [prefs, setPrefsState] = useState(() => ({ hidden: [], actions: [], background: { typograf: false }, starred: [], ...readPrefs() }));
  const picker = useRef(null);
  const pickFor = useRef("");
  const center = useRef(null);
  const { setOpen: openChat } = useReflectIQ();
  const { deck } = d;

  const setPrefs = (patch) => setPrefsState((now) => { const next = { ...now, ...patch }; try { window.localStorage.setItem(STORE, JSON.stringify(next)); } catch { /* kept for this visit only */ } return next; });
  const open = useCallback((name, data) => setDialog(name ? { name, data } : null), []);
  const setPanel = (next) => { setPanelState((now) => (now === next ? null : next)); setPanelFocus(0); };
  const ai = useDeckAi({ d, open, setPanel: (next) => { setPanelState(next); } });

  const content = useMemo(() => deck.slides.map((slide, i) => `Slide ${i + 1}: ${textSpots(slide).map((spot) => htmlToText(spot.html)).join("\n")}`).join("\n\n"), [deck.slides]);
  const proof = useProofread({ mode: "slides", title: d.title, content });
  const proofSpot = (issue) => { const text = String(issue.original || "").trim(); const spots = deck.slides.flatMap(textSpots); return text ? spots.find((spot) => htmlToText(spot.html).includes(text) && spot.key.startsWith(`${deck.slides[Number(issue.where) - 1]?.id}/`)) || spots.find((spot) => htmlToText(spot.html).includes(text)) : null; };
  const goTo = (spot) => { if (!spot) return; d.setScope(null); d.setIndex(deck.slides.findIndex((slide) => spot.key.startsWith(slide.id))); d.setSel([spot.el.id]); };
  const fixProof = (issue) => {
    const spot = proofSpot(issue);
    const text = String(issue.original || "").trim();
    let done = false;
    const html = spot && issue.suggestion && replaceInHtml(spot.html, (words) => { if (done || !words.includes(text)) return words; done = true; return words.replace(text, () => issue.suggestion); });
    if (done) d.commit((now) => writeSpot(now, spot.key, html)); else toast("Edit those words on the slide. They are formatted differently or have changed.");
    proof.dismiss(issue.id);
  };

  // On a phone the slide needs the room the side panels would take.
  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 699px)");
    const fold = () => { if (narrow.matches) { setPanelState(null); setSide(null); } };
    narrow.addEventListener("change", fold);
    return () => narrow.removeEventListener("change", fold);
  }, []);

  useReflectIQStudio({
    studio: "slides", label: "this presentation", insertLabel: "Add slides",
    getContext: () => `Presentation "${d.title}", ${deck.slides.length} slides, current slide ${d.index + 1}.\n${content.slice(0, 5000)}`,
    onInsert: (text) => {
      const slides = String(text).split(/\n\s*---\s*\n/).map((block) => block.split("\n").map((line) => line.trim()).filter(Boolean)).filter((lines) => lines.length)
        .map((lines) => ({ layout: lines.length > 1 ? "bullets" : "section", title: lines[0].replace(/^#+\s*|^[-*]\s*/, ""), body: lines.slice(1).map((line) => line.replace(/^[-*]\s*/, "")).join("\n") }));
      if (slides.length) d.insertSlides(slidesFromTemplate(d.live.current, { slides }), d.live.current.slides.length);
    },
  });

  /* tidy punctuation when the author leaves a text box */
  const wasEditing = useRef(null);
  useEffect(() => {
    const before = wasEditing.current;
    wasEditing.current = d.edit;
    if (!prefs.background.typograf || !before || before.id === d.edit?.id) return;
    const spot = d.live.current.slides.flatMap(textSpots).find((item) => item.el.id === before.id);
    const next = spot && replaceInHtml(spot.html, typograf);
    if (spot && next !== spot.html) d.commit((now) => writeSpot(now, spot.key, next));
    // Runs when typing ends, not on every change to the deck.
  }, [d.edit]);

  const setZoom = (value) => { setFit(""); setZoomRaw(Math.max(0.1, Math.min(4, value))); };
  const setView = (patch) => setViewState((now) => ({ ...now, ...patch }));
  const previewTransition = () => setPreview({ run: Date.now(), at: d.index });
  const previewAnimation = (id, one) => {
    const node = (el) => center.current?.querySelector(`[data-canvas] [data-el="${CSS.escape(el)}"]`);
    if (id) { const run = playEffect(node(id), { ...one, delay: 0 }); run?.finished.then(() => setTimeout(() => { run.cancel(); const el = node(id); if (el) el.style.visibility = ""; }, 60)).catch(() => {}); return; }
    const items = (d.slide.animations || []).map((item) => (item.start === "click" ? { ...item, start: "after" } : item));
    const { runs, length } = playStep(items, node);
    setTimeout(() => { runs.forEach((run) => run.cancel()); items.forEach((item) => { const el = node(item.el); if (el) el.style.visibility = ""; }); }, length + 500);
  };

  const ui = {
    tab, setTab, panel, setPanel, panelFocus, side, setSide, dialog, open, view, setView, zoom, setZoom, zoomBy: (by) => setZoom(Math.round((zoom + by) * 100) / 100), fit, setFit,
    tool: d.kind === "slide" ? tool : "select", setTool: (next) => { setTool(next); if (next !== "select") d.clear(); }, pens, setPen: (id, patch) => setPens((now) => ({ ...now, [id]: { ...now[id], ...patch } })),
    note, setNote, anim, setAnim, proof, say: (text) => toast.success(text), ai, runAi: ai.run, chatAi: () => openChat(true), previewTransition, previewAnimation,
    present: (from, notes) => { d.setEdit(null); setShow({ start: from ?? d.index, notes: Boolean(notes) }); },
    comment: () => { setPanelState("comments"); setPanelFocus((n) => n + 1); },
    pickImage: (target = "") => { pickFor.current = target; picker.current.click(); },
    hidden: prefs.hidden, togglePlugin: (id) => setPrefs({ hidden: prefs.hidden.includes(id) ? prefs.hidden.filter((item) => item !== id) : [...prefs.hidden, id] }),
    background: prefs.background, setBackground: (patch) => setPrefs({ background: { ...prefs.background, ...patch } }),
    actions: prefs.actions, addAction: (text) => setPrefs({ actions: [text, ...prefs.actions.filter((item) => item !== text)].slice(0, 8) }),
    selectedText: () => window.getSelection()?.toString().trim() || "",
    insertText: (text) => { if (d.restore()) document.execCommand("insertText", false, text); else toast("Double-click a text box first, then choose again"); },
    setLink: (href) => {
      const spot = d.restore();
      if (spot && !spot.range.collapsed) { document.execCommand(href ? "createLink" : "unlink", false, href || undefined); spot.host.dispatchEvent(new Event("input", { bubbles: true })); } else d.patch({ link: href || undefined });
    },
    openMaster: () => { const layout = deck.layouts.find((item) => item.id === d.slide.layout); setView({ sorter: false }); d.setScope({ kind: "master", id: layout?.master || deck.masters[0].id }); setTab("Slide Master"); setPanelState("slides"); setTool("select"); },
    addMaster: () => { const made = newMaster(`Slide master ${deck.masters.length + 1}`); d.commit((now) => ({ ...now, masters: [...now.masters, made.master], layouts: [...now.layouts, ...made.layouts] })); d.setScope({ kind: "master", id: made.master.id }); },
    addLayout: () => { const master = d.kind === "master" ? d.page.id : d.page.master; const id = `${master}:${uid()}`; const base = deck.layouts.find((item) => item.master === master && item.id.endsWith(":titleOnly")) || deck.layouts[0]; d.commit((now) => ({ ...now, layouts: [...now.layouts, { ...JSON.parse(JSON.stringify(base)), id, master, name: "Custom layout" }] })); d.setScope({ kind: "layout", id }); },
    deleteMasterPage: () => {
      const { page, kind } = d;
      const mine = kind === "master" ? deck.layouts.filter((item) => item.master === page.id).map((item) => item.id) : [page.id];
      if (deck.slides.some((slide) => mine.includes(slide.layout))) { toast("Slides are using this. Change their layout first."); return; }
      if (kind === "master" ? deck.masters.length === 1 : deck.layouts.filter((item) => item.master === page.master).length === 1) { toast("A presentation needs at least one."); return; }
      d.setScope({ kind: "master", id: kind === "master" ? deck.masters.find((item) => item.id !== page.id).id : page.master });
      d.commit((now) => ({ ...now, masters: kind === "master" ? now.masters.filter((item) => item.id !== page.id) : now.masters, layouts: now.layouts.filter((item) => !mine.includes(item.id)) }));
    },
    slideMenu: (event, i) => setMenu({ x: event.clientX, y: event.clientY, items: [["New slide", () => d.addSlide()], ["Duplicate slide", d.duplicateSlide], ["Copy", d.copy], ["Paste", d.paste], ["Move up", () => d.moveSlide(i, i - 1)], ["Move down", () => d.moveSlide(i, i + 1)], [deck.slides[i].hidden ? "Show slide" : "Hide slide", () => d.updateSlide({ hidden: !deck.slides[i].hidden })], ["Show from here", () => ui.present(i)], ["Delete slide", () => d.deleteSlide(deck.slides[i].id)]] }),
    masterMenu: (event) => setMenu({ x: event.clientX, y: event.clientY, items: [["Add layout", () => ui.addLayout()], ["Delete", () => ui.deleteMasterPage()]] }),
  };

  const canvasMenu = (event, el) => {
    const items = el
      ? [["Cut", d.cut], ["Copy", d.copy], ["Paste", d.paste], ["Duplicate", d.duplicate], ["Bring to front", () => d.order("front")], ["Send to back", () => d.order("back")], ["Group", d.group], ["Ungroup", d.ungroup], ["Link…", () => open("link")], ["Comment", ui.comment], ["Settings", () => setSide(["shape", "image", "table"].includes(el.type) ? el.type : el.type === "chart" ? "image" : "text")], ["Delete", d.remove]]
      : [["Paste", d.paste], ["Select all", d.selectAll], ["New slide", () => d.addSlide()], ["Slide settings", () => setSide("slide")], ["Show from here", () => ui.present()]];
    setMenu({ x: event.clientX, y: event.clientY, items });
  };

  /* keyboard and clipboard */
  const keys = useRef(null);
  keys.current = (event) => {
    if (show || dialog || event.defaultPrevented) return;
    const mod = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    if (event.key === "F5") { event.preventDefault(); ui.present(event.shiftKey ? undefined : 0); return; }
    if (mod && key === "s") { event.preventDefault(); d.saveNow().then((ok) => ok && ui.say("Saved")); return; }
    if (mod && key === "f") { event.preventDefault(); setPanelState("search"); return; }
    if (event.target.closest?.("input,textarea,select,[contenteditable=true],[role=dialog],[role=menu]")) return;
    const run = (work) => { event.preventDefault(); work(); };
    if (mod) {
      const act = { z: event.shiftKey ? d.redo : d.undo, y: d.redo, a: d.selectAll, c: d.copy, x: d.cut, d: d.duplicate, g: event.shiftKey ? d.ungroup : d.group, m: () => d.addSlide(), b: () => d.format("bold"), i: () => d.format("italic"), u: () => d.format("underline"), k: () => d.sel.length && open("link"), "=": () => ui.zoomBy(0.1), "+": () => ui.zoomBy(0.1), "-": () => ui.zoomBy(-0.1), 0: () => setFit("slide") }[key];
      if (act && !(key === "c" && ui.selectedText())) run(act);
      return;
    }
    if (event.key === "Escape") { setTool("select"); d.setPainter(null); setMenu(null); d.clear(); return; }
    const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (d.sel.length) {
      if (event.key === "Delete" || event.key === "Backspace") run(d.remove);
      else if (arrow) run(() => { const by = event.shiftKey ? 20 : 2; d.mapEls(d.sel, (_, el) => ({ x: el.x + arrow[0] * by, y: el.y + arrow[1] * by, w: el.w, h: el.h }), "nudge"); });
      else if (event.key === "Enter" && d.one?.type !== "image" && !event.target.closest?.("button,a")) run(() => d.setEdit({ id: d.one?.id, cell: d.one?.type === "table" ? [0, 0] : null }));
      else if (event.key === "Tab" && !event.target.closest?.("button,a")) run(() => { const all = d.scene.elements.map((el) => el.id); d.setSel([all[(all.indexOf(d.sel[0]) + (event.shiftKey ? -1 : 1) + all.length) % all.length]]); });
    } else if (!d.scope && !event.target.closest?.("[role=radiogroup]")) {
      if (arrow || event.key === "PageDown" || event.key === "PageUp") run(() => d.setIndex(d.index + (event.key === "PageUp" || arrow?.[0] < 0 || arrow?.[1] < 0 ? -1 : 1)));
      else if (event.key === "Delete") run(() => d.deleteSlide());
    }
  };
  const pasting = useRef(null);
  pasting.current = (event) => {
    if (show || dialog || event.target.closest?.("input,textarea,[contenteditable=true]")) return;
    event.preventDefault();
    const picture = [...event.clipboardData.files].find((item) => item.type.startsWith("image/"));
    const text = event.clipboardData.getData("text/plain");
    if (picture) d.addImageFile(picture);
    else if (text.trim() && !d.ownsClip(text)) d.pasteText(text);
    else d.paste();
  };
  useEffect(() => {
    const press = (event) => keys.current(event);
    const paste = (event) => pasting.current(event);
    window.addEventListener("keydown", press);
    window.addEventListener("paste", paste);
    return () => { window.removeEventListener("keydown", press); window.removeEventListener("paste", paste); };
  }, []);

  const picked = async (event) => {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;
    if (pickFor.current === "bg") { const saved = await d.upload(chosen); if (saved) d.updatePage((item) => ({ ...item, bg: { uri: saved.uri } })); } else d.addImageFile(chosen);
  };

  const tabs = d.scope ? [...TABS.slice(0, 5), "Slide Master", ...TABS.slice(7)] : TABS;
  const now = tabs.includes(tab) ? tab : "Home";
  const Page = PAGES[now];
  const ribbon = !view.compact || peek;
  const star = prefs.starred.includes(file.id);
  const saveText = { saving: "Saving…", saved: "Saved", error: "Not saved. Retrying…" }[d.status];
  const { room } = d;

  return (
    <div className="deck-studio flex h-dvh flex-col overflow-hidden bg-[#f3f3f3] text-[#262626]" style={{ fontFamily: '"Segoe UI", "Open Sans", Arial, sans-serif' }}>
      <input ref={picker} type="file" accept="image/*" className="hidden" aria-label="Choose a picture" onChange={picked} />

      <header className="flex h-9 shrink-0 items-center gap-2 pl-2 pr-3">
        <div role="tablist" aria-label="Ribbon" className="flex min-w-0 flex-1 items-center overflow-x-auto [scrollbar-width:none]">
          {tabs.map((name) => (
            <button key={name} type="button" role="tab" aria-selected={now === name} onMouseDown={(event) => event.preventDefault()} onClick={() => { setTab(name); setPeek(true); }} onDoubleClick={() => setView({ compact: !view.compact })} className="group h-9 shrink-0 whitespace-nowrap px-[9px] text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2b66d4]">
              <span className={cn("block border-b-[3px] pb-0.5 pt-1.5", now === name ? "border-[#b5533c]" : "border-transparent group-hover:border-[#dcc4bc]")}>{name}</span>
            </button>
          ))}
        </div>
        {room.people.length > 1 && <span className="flex shrink-0 -space-x-1.5" title={room.people.map((item) => item.name).join(", ")}>{room.people.slice(0, 4).map((item) => <span key={item.id} className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#f3f3f3] bg-[#2b66d4] text-[11px] font-semibold text-white">{item.name[0]?.toUpperCase()}</span>)}</span>}
        <button type="button" onClick={() => open("share")} className="flex h-7 shrink-0 items-center gap-1.5 rounded px-2 text-[13px] hover:bg-[#e4e4e4]"><Users className="h-4 w-4" strokeWidth={1.4} />Share</button>
        <Link to="/slides" aria-label="Open file location" title="Open file location" className="flex h-7 w-7 shrink-0 items-center justify-center rounded hover:bg-[#e4e4e4]"><FolderOutput className="h-[17px] w-[17px]" strokeWidth={1.4} /></Link>
        <button type="button" aria-label="Mark as favourite" aria-pressed={star} title="Mark as favourite" onClick={() => setPrefs({ starred: star ? prefs.starred.filter((id) => id !== file.id) : [...prefs.starred, file.id] })} className="hidden h-7 w-7 shrink-0 items-center justify-center rounded hover:bg-[#e4e4e4] sm:flex"><Star className={cn("h-[17px] w-[17px]", star && "fill-[#f3b23c] text-[#c98a10]")} strokeWidth={1.4} /></button>
        <Mini icon={Search} label="Search" onClick={() => setPanelState("search")} />
      </header>

      {ribbon && (
        <div role="tabpanel" aria-label={`${now} tools`} className="mx-1.5 mb-1.5 flex h-[82px] shrink-0 items-stretch overflow-x-auto overflow-y-hidden rounded-lg bg-white px-1 shadow-[0_1px_4px_rgba(0,0,0,0.16)] [scrollbar-width:thin]">
          {now === "File" ? <FileTab d={d} ui={ui} /> : <><ClipGroup d={d} /><Page d={d} ui={ui} /></>}
        </div>
      )}

      <div className="flex min-h-0 flex-1" onPointerDown={() => peek && view.compact && setPeek(false)}>
        <nav aria-label="Left tools" className="flex w-10 shrink-0 flex-col items-center gap-2 py-3">
          {LEFT.map(([id, Icon, label]) => <button key={id} type="button" aria-label={label} title={label} aria-pressed={panel === id && view.left} onClick={() => { if (!view.left) { setView({ left: true }); setPanelState(id); } else setPanel(id); }} className={cn("relative flex h-7 w-7 items-center justify-center rounded outline-none hover:bg-[#e2e2e2] focus-visible:ring-2 focus-visible:ring-[#2b66d4]", panel === id && view.left && "bg-[#cfcfcf]")}><Icon className="h-[17px] w-[17px]" strokeWidth={1.35} />{id === "chat" && room.unread > 0 && panel !== "chat" && <span className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-[#d64545]" />}</button>)}
        </nav>
        {view.left && !view.sorter && <LeftPanel d={d} ui={ui} />}

        <main ref={center} className="relative flex min-w-0 flex-1 flex-col">
          {view.sorter ? <Sorter d={d} ui={ui} /> : <Canvas d={d} ui={ui} zoom={zoom} setZoom={setZoomRaw} fit={fit} onContext={canvasMenu} />}
          {view.notes && d.kind === "slide" && !view.sorter && <textarea aria-label="Speaker notes" value={d.slide.notes || ""} onChange={(event) => d.updateSlide({ notes: event.target.value }, "notes")} placeholder="Click to add notes" className="h-24 shrink-0 resize-none border-t border-[#d4d4d4] bg-white p-3 text-[13px] outline-none" />}
          {preview && <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#f3f3f3]"><TransitionStage key={preview.run} deck={deck} urls={d.urls} from={{ index: Math.max(0, preview.at - 1), run: 0 }} to={{ index: preview.at, run: preview.run }} transition={deck.slides[preview.at]?.transition} width={deck.size.w * zoom} onDone={() => setTimeout(() => setPreview((now) => (now?.run === preview.run ? null : now)), 60)} /></div>}
          <button type="button" aria-label="Ask the AI assistant" title="Ask the AI assistant" onClick={() => openChat(true)} className="absolute bottom-4 right-4 z-20 flex h-11 w-11 items-center justify-center rounded-lg border border-[#d9d9d9] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.18)] hover:bg-[#f5f5f5]"><Picture id="chat" /></button>
        </main>

        {view.right && <RightPanel d={d} ui={ui} />}
        {view.right && (
          <nav aria-label="Right tools" className="hidden w-10 sm:flex shrink-0 flex-col items-center gap-2 py-3">
            {RIGHT.map(([id, Icon, label]) => { const fits = sideFits(id, d.one); return <button key={id} type="button" aria-label={label} title={label} disabled={!fits} aria-pressed={side === id} onClick={() => setSide(side === id ? null : id)} className={cn("flex h-7 w-7 items-center justify-center rounded outline-none hover:bg-[#e2e2e2] focus-visible:ring-2 focus-visible:ring-[#2b66d4] disabled:pointer-events-none disabled:text-[#a8a8a8]", side === id && fits && "bg-[#cfcfcf]")}><Icon className="h-[17px] w-[17px]" strokeWidth={1.35} /></button>; })}
          </nav>
        )}
      </div>

      {view.status && (
        <footer className="flex h-[30px] shrink-0 items-center gap-1 overflow-x-auto overflow-y-hidden border-t border-[#d4d4d4] bg-white px-1 text-[12px] [scrollbar-width:none]">
          <Mini label="Start slide show" onClick={() => ui.present()}><Play className="h-3.5 w-3.5 fill-[#2b66d4] text-[#2b66d4]" /></Mini>
          <MiniMenu label="Slide show options">{(close) => <><Item onClick={() => { close(); ui.present(0); }}>Show from beginning</Item><Item onClick={() => { close(); ui.present(); }}>Show from this slide</Item><Item onClick={() => { close(); ui.present(undefined, true); }}>Presenter view with notes</Item></>}</MiniMenu>
          <span className="shrink-0 border-l border-[#e0e0e0] px-2">{d.scope ? "Slide Master" : `Slide ${d.index + 1} of ${deck.slides.length}`}</span>
          <span className="hidden min-w-0 max-w-[260px] truncate border-l border-[#e0e0e0] px-2 md:block" title={d.title}>{d.title}</span>
          <span role="status" className={cn("flex shrink-0 items-center gap-1 px-1 text-[#666]", d.status === "error" && "text-[#b3261e]")}>{d.status === "saving" ? <Loader2 className="h-3 w-3 animate-spin" /> : d.status === "error" ? <AlertCircle className="h-3 w-3" /> : <Check className="h-3 w-3" />}{saveText}</span>
          <span className="flex-1" />
          <Pop side="top" align="end" trigger={<button type="button" aria-label="Text language" className="flex h-[26px] shrink-0 items-center gap-1 rounded px-1.5 hover:bg-[#ececec]"><span className="hidden lg:inline">{langName(deck.lang)}</span><Globe className="h-4 w-4 lg:hidden" strokeWidth={1.4} /><ChevronDown className="h-2.5 w-2.5" /></button>}>{(close) => LANGUAGES.map(([id, name]) => <Item key={id} active={deck.lang === id} onClick={() => { d.commit((old) => ({ ...old, lang: id })); close(); }}>{name}</Item>)}</Pop>
          <Mini icon={SpellCheck2} label="Spell checking" active={view.spell} onClick={() => setView({ spell: !view.spell })} />
          {proof.enabled && <button type="button" onClick={() => setProofOpen(true)} className="shrink-0 rounded px-1.5 py-0.5 text-[#2b66d4] hover:bg-[#ececec]">{proof.checking ? "Proofreading…" : `${proof.issues.length} ${proof.issues.length === 1 ? "suggestion" : "suggestions"}`}</button>}
          <Mini icon={Maximize} label="Fit to slide" active={fit === "slide"} onClick={() => setFit("slide")} />
          <Mini icon={MoveHorizontal} label="Fit to width" active={fit === "width"} onClick={() => setFit("width")} />
          <Mini icon={Minus} label="Zoom out" onClick={() => ui.zoomBy(-0.1)} />
          <span className="w-[74px] shrink-0 text-center">Zoom {Math.round(zoom * 100)}%</span>
          <Mini icon={Plus} label="Zoom in" onClick={() => ui.zoomBy(0.1)} />
        </footer>
      )}

      {menu && (
        <div className="fixed inset-0 z-50" onPointerDown={() => setMenu(null)} onContextMenu={(event) => { event.preventDefault(); setMenu(null); }}>
          <div role="menu" onPointerDown={(event) => event.stopPropagation()} className="absolute rounded-lg border border-[#dcdcdc] bg-white p-1 shadow-[0_10px_34px_rgba(0,0,0,0.2)]" style={{ left: Math.min(menu.x, window.innerWidth - 200), top: Math.max(8, Math.min(menu.y, window.innerHeight - menu.items.length * 32 - 16)) }}>
            {menu.items.map(([label, act]) => <Item key={label} role="menuitem" onClick={() => { setMenu(null); act(); }}>{label}</Item>)}
          </div>
        </div>
      )}
      <Dialogs d={d} ui={ui} />
      <ProofPanel open={proofOpen} onClose={() => setProofOpen(false)} mode="slides" issues={proof.issues} checking={proof.checking} error={proof.error} onFix={fixProof} onIgnore={(issue) => proof.dismiss(issue.id)} onJump={(issue) => goTo(proofSpot(issue))} />
      {show && <Presenter deck={deck} urls={d.urls} start={show.start} notes={show.notes} title={d.title} onClose={() => setShow(null)} />}
    </div>
  );
}
