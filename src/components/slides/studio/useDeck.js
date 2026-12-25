import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { signDeckPictures } from "@/lib/deck-fns";
import useDeckRoom, { applyPatch } from "@/components/slides/studio/useDeckRoom";
import { changeLayout, copyEl, copySlide, htmlToText, layoutOf, newSlide, openDeck, packDeck, sceneOf, slideTitle, uid } from "@/lib/deck/model";
import { colorOf } from "@/lib/deck/themes";
import { cleanHtml } from "@/lib/deck/sanitize";

let clipboard = null;
const PAINT = ["font", "size", "color", "bold", "italic", "underline", "strike", "align", "valign", "lh", "list", "fill", "stroke", "strokeW", "dash", "shadow", "outline", "glow", "caps"];
const COMMANDS = { bold: "bold", italic: "italic", underline: "underline", strike: "strikeThrough", sup: "superscript", sub: "subscript" };
const INLINE = { bold: ["font-weight"], italic: ["font-style"], underline: ["text-decoration", "text-decoration-line"], strike: ["text-decoration", "text-decoration-line"], color: ["color"], font: ["font-family"], size: ["font-size"] };
const UNWRAP = { bold: "b,strong", italic: "i,em", underline: "u", strike: "s,strike" };

const stripInline = (html, prop) => {
  if (!html || !INLINE[prop]) return html;
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.body.querySelectorAll("*").forEach((node) => INLINE[prop].forEach((name) => node.style?.removeProperty(name)));
  if (UNWRAP[prop]) doc.body.querySelectorAll(UNWRAP[prop]).forEach((node) => node.replaceWith(...node.childNodes));
  return doc.body.innerHTML;
};

const wrapLines = (html, tag, css) => {
  const doc = new DOMParser().parseFromString(html || "", "text/html");
  doc.body.querySelectorAll("p").forEach((line) => {
    const only = line.children.length === 1 && line.childNodes.length === 1 ? line.firstChild : null;
    if (tag !== "span" && only?.nodeName === tag.toUpperCase()) {
      only.replaceWith(...only.childNodes);
      return;
    }
    const wrap = doc.createElement(tag);
    if (css) wrap.style.backgroundColor = css;
    wrap.append(...line.childNodes);
    line.append(wrap);
  });
  return doc.body.innerHTML;
};

// Everything the presentation editor knows and can do: the deck, what is
// selected, undo, saving, live co-editing, and each edit the ribbon offers.
export default function useDeck({ file, onSave, shareKey, user }) {
  const [deck, setDeck] = useState(() => openDeck(file.snapshot));
  const [title, setTitle] = useState(file.title || "Untitled presentation");
  const [index, setIndexState] = useState(0);
  const [sel, setSel] = useState([]);
  const [edit, setEdit] = useState(null);
  const [scope, setScopeState] = useState(null);
  const [status, setStatus] = useState("saved");
  const [urls, setUrls] = useState(file.urls || {});
  const [history, setHistory] = useState({ undo: 0, redo: 0 });
  const [painter, setPainter] = useState(null);
  const [hasClip, setHasClip] = useState(Boolean(clipboard));
  const signAll = useServerFn(signDeckPictures);

  const live = useRef(deck);
  const past = useRef([]);
  const future = useRef([]);
  const lastKey = useRef({ key: "", at: 0 });
  const saver = useRef(onSave);
  saver.current = onSave;
  const timers = useRef({});
  const dirty = useRef(false);
  const range = useRef(null);
  const editRef = useRef(null);
  editRef.current = edit;

  const room = useDeckRoom({ deck, live, setDeck, editRef, user, title });
  const roomRef = useRef(room);
  roomRef.current = room;

  /* saving */
  const saveNow = useCallback(async () => {
    clearTimeout(timers.current.save);
    if (!dirty.current) return true;
    dirty.current = false;
    setStatus("saving");
    try {
      const merged = roomRef.current.pending.current.reduce(applyPatch, live.current);
      await saver.current({ snapshot: packDeck(merged) });
      setStatus(dirty.current ? "saving" : "saved");
      return true;
    } catch {
      dirty.current = true;
      setStatus("error");
      timers.current.save = setTimeout(saveNow, 6000);
      return false;
    }
  }, []);

  const queueSave = useCallback(() => {
    dirty.current = true;
    setStatus("saving");
    clearTimeout(timers.current.save);
    timers.current.save = setTimeout(saveNow, 800);
  }, [saveNow]);

  useEffect(() => {
    const warn = (event) => { if (dirty.current) event.preventDefault(); };
    const box = timers.current;
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      clearTimeout(box.save);
      saveNow();
      if (box.title) { clearTimeout(box.title); box.flushTitle?.(); }
    };
  }, [saveNow]);

  const rename = (value) => {
    setTitle(value);
    clearTimeout(timers.current.title);
    timers.current.flushTitle = () => { timers.current.title = 0; Promise.resolve(saver.current({ title: value.trim() || "Untitled presentation" })).catch(() => toast.error("We couldn't save that name.")); };
    timers.current.title = setTimeout(timers.current.flushTitle, 700);
  };

  /* changes and undo */
  const commit = useCallback((change, key = "", quiet = false) => {
    const before = live.current;
    const next = typeof change === "function" ? change(before) : change;
    if (next === before) return;
    if (!quiet) {
      const now = Date.now();
      if (!key || lastKey.current.key !== key || now - lastKey.current.at > 1500) past.current = [...past.current.slice(-79), before];
      lastKey.current = { key, at: now };
      future.current = [];
      setHistory({ undo: past.current.length, redo: 0 });
    }
    live.current = next;
    setDeck(next);
    queueSave();
    roomRef.current.changed();
  }, [queueSave]);

  const travel = (from, to) => {
    const target = from.current.pop();
    if (!target) return;
    const now = live.current;
    to.current.push(now);
    // Sharing, chat and history are not edits, so undo leaves them alone.
    live.current = { ...target, share: now.share, versions: now.versions, chat: now.chat, collabKey: now.collabKey };
    lastKey.current = { key: "", at: 0 };
    setDeck(live.current);
    setEdit(null);
    setIndexState((at) => Math.min(at, target.slides.length - 1));
    setSel([]);
    setHistory({ undo: past.current.length, redo: future.current.length });
    queueSave();
    roomRef.current.changed();
  };
  const undo = () => travel(past, future);
  const redo = () => travel(future, past);

  /* where we are */
  const at = Math.min(index, deck.slides.length - 1);
  const slide = deck.slides[at];
  const kind = scope?.kind || "slide";
  const page = useMemo(() => {
    if (!scope) return slide;
    return (scope.kind === "master" ? deck.masters : deck.layouts).find((item) => item.id === scope.id) || deck.masters[0];
  }, [scope, slide, deck.masters, deck.layouts]);
  const scene = useMemo(() => sceneOf(deck, page, kind), [deck, page, kind]);
  const picked = scene.elements.filter((el) => sel.includes(el.id));
  const one = picked.length === 1 ? picked[0] : null;

  const clear = () => { setSel([]); setEdit(null); };
  const setIndex = (value) => { setIndexState(Math.max(0, Math.min(live.current.slides.length - 1, value))); clear(); };
  const setScope = (value) => { setScopeState(value); clear(); };

  const updatePage = (change, key) => {
    const list = kind === "slide" ? "slides" : kind === "master" ? "masters" : "layouts";
    commit((now) => ({ ...now, [list]: now[list].map((item) => (item.id === page.id ? change(item, now) : item)) }), key);
  };
  const updateSlide = (change, key) => commit((now) => ({ ...now, slides: now.slides.map((item) => (item.id === slide.id ? { ...item, ...(typeof change === "function" ? change(item) : change) } : item)) }), key);
  const mapEls = (ids, change, key) => updatePage((item) => ({ ...item, elements: item.elements.map((el) => (ids.includes(el.id) ? { ...el, ...change(el, scene.elements.find((full) => full.id === el.id) || el) } : el)) }), key);
  const patch = (values, key) => mapEls(sel, () => values, key);

  /* slides */
  const insertSlides = (slides, where = at + 1) => {
    commit((now) => ({ ...now, slides: [...now.slides.slice(0, where), ...slides, ...now.slides.slice(where)] }));
    setScopeState(null);
    setIndexState(where + slides.length - 1);
    clear();
  };
  const addSlide = (layoutId) => {
    const own = layoutOf(deck, slide);
    insertSlides([newSlide(deck, layoutId || (own.id.endsWith(":title") ? "content" : own.id), own.master)]);
  };
  const duplicateSlide = () => insertSlides([copySlide(slide)]);
  const deleteSlide = (id = slide.id) => {
    if (live.current.slides.length === 1) { toast("A presentation needs at least one slide"); return; }
    commit((now) => ({ ...now, slides: now.slides.filter((item) => item.id !== id), comments: now.comments.filter((c) => c.slide !== id) }));
    setIndexState((value) => Math.max(0, Math.min(value, live.current.slides.length - 1)));
    clear();
  };
  const moveSlide = (from, to) => {
    if (to < 0 || to >= deck.slides.length || from === to) return;
    commit((now) => { const slides = [...now.slides]; const [item] = slides.splice(from, 1); slides.splice(to, 0, item); return { ...now, slides }; });
    setIndexState(to);
    clear();
  };
  const setLayout = (id) => { updateSlide((item) => changeLayout(live.current, item, id)); clear(); };

  /* elements */
  const { w: W, h: H } = deck.size;
  const addElements = (items) => {
    const placed = items.map((item) => ({ id: uid(), x: Math.round((W - item.w) / 2), y: Math.round((H - item.h) / 2), ...item }));
    updatePage((now) => ({ ...now, elements: [...now.elements, ...placed] }));
    setEdit(null);
    setSel(placed.map((item) => item.id));
    return placed;
  };
  const remove = () => {
    if (!sel.length) return;
    updatePage((item) => ({
      ...item,
      // Clearing a filled placeholder leaves the empty one, as decks usually do.
      elements: item.elements.flatMap((el) => (!sel.includes(el.id) ? [el] : kind === "slide" && el.ph && (el.html || el.uri || el.url) ? [{ id: el.id, type: el.type, ph: el.ph, html: "" }] : [])),
      ...(item.animations ? { animations: item.animations.filter((a) => !sel.includes(a.el)) } : {}),
    }));
    clear();
  };
  const selectAll = () => setSel(scene.elements.map((el) => el.id));

  const copy = () => {
    if (editRef.current) { document.execCommand("copy"); return true; }
    if (picked.length) clipboard = { type: "els", items: picked.map((el) => ({ ...el, ph: undefined })), n: 0 };
    else if (kind === "slide") clipboard = { type: "slide", item: slide };
    else return false;
    setHasClip(true);
    const words = clipboard.type === "els" ? clipboard.items.map((el) => htmlToText(el.html)).filter(Boolean).join("\n") : slideTitle(slide);
    clipboard.words = words.trim();
    navigator.clipboard?.writeText(words || " ").catch(() => {});
    return true;
  };
  const ownsClip = (text) => Boolean(clipboard) && clipboard.words === text.trim();
  const cut = () => {
    if (editRef.current) { document.execCommand("cut"); return; }
    if (picked.length) { copy(); remove(); } else if (kind === "slide") { copy(); deleteSlide(); }
  };
  const pasteText = (text) => addElements([{ type: "text", w: 520, h: 120, size: 24, html: cleanHtml(text.split("\n").map((line) => `<p>${line.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>`).join("")) }]);
  const paste = async () => {
    if (editRef.current) {
      const text = await navigator.clipboard?.readText().catch(() => "");
      restore();
      if (text) document.execCommand("insertText", false, text);
      else toast("Press Ctrl+V to paste into text");
      return;
    }
    if (clipboard?.type === "els") {
      clipboard.n += 1;
      const groups = {};
      const items = clipboard.items.map((el) => ({ ...copyEl(el, clipboard.n * 18), group: el.group ? (groups[el.group] = groups[el.group] || uid()) : undefined }));
      addElements(items);
      return;
    }
    if (clipboard?.type === "slide" && kind === "slide") { insertSlides([copySlide(clipboard.item)]); return; }
    const text = await navigator.clipboard?.readText().catch(() => "");
    if (text?.trim()) pasteText(text);
    else toast("Nothing to paste yet");
  };
  const duplicate = () => {
    if (!picked.length) { if (kind === "slide") duplicateSlide(); return; }
    const groups = {};
    addElements(picked.map((el) => ({ ...copyEl({ ...el, ph: undefined }, 24), group: el.group ? (groups[el.group] = groups[el.group] || uid()) : undefined })));
  };

  const order = (where) => {
    updatePage((item) => {
      const mine = item.elements.filter((el) => sel.includes(el.id));
      const rest = item.elements.filter((el) => !sel.includes(el.id));
      if (where === "front") return { ...item, elements: [...rest, ...mine] };
      if (where === "back") return { ...item, elements: [...mine, ...rest] };
      const first = item.elements.findIndex((el) => sel.includes(el.id));
      const spot = Math.max(0, Math.min(rest.length, first + (where === "forward" ? 1 : -1)));
      return { ...item, elements: [...rest.slice(0, spot), ...mine, ...rest.slice(spot)] };
    });
  };
  const alignObjects = (where) => {
    if (!picked.length) return;
    const area = picked.length > 1
      ? { x: Math.min(...picked.map((e) => e.x)), y: Math.min(...picked.map((e) => e.y)), r: Math.max(...picked.map((e) => e.x + e.w)), b: Math.max(...picked.map((e) => e.y + e.h)) }
      : { x: 0, y: 0, r: W, b: H };
    if (where === "spreadX" || where === "spreadY") {
      if (picked.length < 3) { toast("Select three or more objects to distribute"); return; }
      const [p, s, end] = where === "spreadX" ? ["x", "w", "r"] : ["y", "h", "b"];
      const sorted = [...picked].sort((a, b) => a[p] - b[p]);
      const gap = (area[end] - area[p] - sorted.reduce((sum, el) => sum + el[s], 0)) / (sorted.length - 1);
      const spots = {};
      let cursor = area[p];
      sorted.forEach((el) => { spots[el.id] = cursor; cursor += el[s] + gap; });
      mapEls(sel, (_, full) => ({ x: full.x, y: full.y, w: full.w, h: full.h, [p]: spots[full.id] }));
      return;
    }
    mapEls(sel, (_, f) => ({
      x: f.x, y: f.y, w: f.w, h: f.h,
      ...{ left: { x: area.x }, center: { x: (area.x + area.r - f.w) / 2 }, right: { x: area.r - f.w }, top: { y: area.y }, middle: { y: (area.y + area.b - f.h) / 2 }, bottom: { y: area.b - f.h } }[where],
    }));
  };
  const group = () => { if (picked.length > 1) patch({ group: uid() }); else toast("Select two or more objects to group"); };
  const ungroup = () => patch({ group: undefined });

  /* text */
  const remember = useCallback(() => {
    const selection = window.getSelection();
    const host = selection?.anchorNode && (selection.anchorNode.nodeType === 1 ? selection.anchorNode : selection.anchorNode.parentElement)?.closest?.("[data-rich]");
    if (host && selection.rangeCount) range.current = { host, range: selection.getRangeAt(0).cloneRange() };
  }, []);
  useEffect(() => {
    document.addEventListener("selectionchange", remember);
    return () => document.removeEventListener("selectionchange", remember);
  }, [remember]);
  function restore() {
    if (!editRef.current || !range.current?.host.isConnected) return null;
    range.current.host.focus({ preventScroll: true });
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range.current.range);
    return range.current;
  }

  const format = (prop, value) => {
    const spot = editRef.current ? restore() : null;
    if (spot && (COMMANDS[prop] || !spot.range.collapsed)) {
      document.execCommand("styleWithCSS", false, true);
      if (COMMANDS[prop]) document.execCommand(COMMANDS[prop]);
      else if (prop === "color") document.execCommand("foreColor", false, colorOf(value, deck.theme));
      else if (prop === "highlight") document.execCommand("hiliteColor", false, value || "transparent");
      else if (prop === "font") document.execCommand("fontName", false, value);
      else if (prop === "size") {
        document.execCommand("styleWithCSS", false, false);
        document.execCommand("fontSize", false, "7");
        spot.host.querySelectorAll('font[size="7"]').forEach((node) => { const span = document.createElement("span"); span.style.fontSize = `${value}px`; span.append(...node.childNodes); node.replaceWith(span); });
      }
      spot.host.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
    if (!sel.length) return;
    if (prop === "sup" || prop === "sub") { mapEls(sel, (el) => (el.html ? { html: wrapLines(el.html, prop) } : {})); return; }
    if (prop === "highlight") { mapEls(sel, (el) => (el.html ? { html: value ? wrapLines(el.html, "span", value) : cleanHtml(el.html.replace(/background-color:[^;"]+;?/g, "")) } : {})); return; }
    if (prop === "link") { patch({ link: value || undefined }); return; }
    const next = ["bold", "italic", "underline", "strike"].includes(prop) ? !picked.every((el) => el[prop]) : value;
    mapEls(sel, (el) => ({ [prop]: next, ...(el.html ? { html: stripInline(el.html, prop) } : {}) }), `fmt-${prop}`);
  };

  const startPainter = () => {
    if (!one) { toast("Select something first, then copy its style"); return; }
    setPainter(Object.fromEntries(PAINT.filter((name) => one[name] !== undefined).map((name) => [name, one[name]])));
  };
  const paint = (id) => {
    const target = scene.elements.find((el) => el.id === id);
    if (!painter || !target) return;
    const { fill, stroke, strokeW, dash, ...words } = painter;
    mapEls([id], () => (["shape", "text"].includes(target.type) ? { ...words, ...(target.type === "shape" ? { fill, stroke, strokeW, dash } : {}) } : target.type === "table" ? words : { shadow: painter.shadow }));
    setPainter(null);
  };

  /* pictures */
  const known = useRef(new Set(Object.keys(file.urls || {})));
  useEffect(() => {
    const need = [...deck.slides, ...deck.layouts, ...deck.masters].flatMap((item) => [item.bg?.uri, ...item.elements.map((el) => el.uri)]).filter((uri) => uri && !known.current.has(uri));
    if (!need.length) return;
    need.forEach((uri) => known.current.add(uri));
    Promise.all(need.map((uri) => backend.integrations.Core.CreateFileSignedUrl({ file_uri: uri, expires_in: 21600 }).then(({ signed_url }) => [uri, signed_url]).catch(() => [uri, ""]))).then(async (pairs) => {
      const found = Object.fromEntries(pairs.filter(([, url]) => url));
      if (pairs.some(([, url]) => !url)) Object.assign(found, await signAll({ data: { fileId: file.id, key: shareKey || "" } }).catch(() => ({})));
      setUrls((now) => ({ ...now, ...found }));
      // A co-editor's picture may arrive before their file is saved.
      need.filter((uri) => !found[uri]).forEach((uri) => setTimeout(() => known.current.delete(uri), 4000));
    });
  }, [deck.slides, deck.layouts, deck.masters, file.id, shareKey, signAll]);

  const upload = async (picture) => {
    if (!picture?.type?.startsWith("image/")) { toast.error("Choose a picture file."); return null; }
    if (picture.size > 15 * 1024 * 1024) { toast.error("That picture is over 15 MB."); return null; }
    const local = URL.createObjectURL(picture);
    const size = await new Promise((resolve) => { const img = new Image(); img.onload = () => resolve([img.naturalWidth || 800, img.naturalHeight || 600]); img.onerror = () => resolve([800, 600]); img.src = local; });
    try {
      const { file_uri } = await backend.integrations.Core.UploadPrivateFile({ file: picture });
      known.current.add(file_uri);
      setUrls((now) => ({ ...now, [file_uri]: local }));
      return { uri: file_uri, w: size[0], h: size[1] };
    } catch {
      toast.error("We couldn't upload that picture.");
      return null;
    }
  };
  const placeImage = (source, size = [1280, 853]) => {
    const spot = one?.type === "image" ? one : scene.elements.find((el) => el.ph === "pic" && !el.uri && !el.url);
    if (spot) { mapEls([spot.id], () => ({ uri: undefined, url: undefined, ...source })); setSel([spot.id]); return; }
    const k = Math.min((W * 0.6) / size[0], (H * 0.6) / size[1], 1);
    addElements([{ type: "image", w: Math.round(size[0] * k), h: Math.round(size[1] * k), ...source }]);
  };
  const addImageFile = async (picture) => {
    const saved = await upload(picture);
    if (saved) placeImage({ uri: saved.uri }, [saved.w, saved.h]);
  };

  /* versions */
  const saveVersion = async (label = "") => {
    try {
      const snapshot = packDeck({ ...live.current, versions: [], share: {}, chat: [] });
      const { file_uri } = await backend.integrations.Core.UploadPrivateFile({ file: new File([JSON.stringify(snapshot)], "presentation-version.json", { type: "application/json" }) });
      commit((now) => ({ ...now, versions: [{ id: uid(), at: new Date().toISOString(), label, by: user?.full_name || user?.email || "You", uri: file_uri, slides: now.slides.length }, ...now.versions].slice(0, 40) }), "", true);
      return true;
    } catch {
      toast.error("We couldn't keep that version.");
      return false;
    }
  };
  const restoreVersion = async (version) => {
    try {
      const { signed_url } = await backend.integrations.Core.CreateFileSignedUrl({ file_uri: version.uri });
      const old = await fetch(signed_url).then((response) => { if (!response.ok) throw new Error("gone"); return response.json(); });
      await saveVersion("Before restoring");
      commit((now) => ({ ...openDeck(old), versions: now.versions, share: now.share, chat: now.chat, collabKey: now.collabKey }));
      setScopeState(null);
      setIndexState(0);
      clear();
      toast.success("Version restored");
    } catch {
      toast.error("We couldn't open that version.");
    }
  };

  return {
    file, user, shareKey, owner: !shareKey, deck, live, commit, undo, redo, history, status, saveNow, title, rename,
    index: at, setIndex, slide, page, kind, scope, setScope, scene, sel, setSel, picked, one, edit, setEdit, clear,
    updatePage, updateSlide, mapEls, patch, insertSlides, addSlide, duplicateSlide, deleteSlide, moveSlide, setLayout,
    addElements, remove, selectAll, copy, cut, paste, ownsClip, pasteText, duplicate, hasClip, order, alignObjects, group, ungroup,
    format, restore, painter, setPainter, startPainter, paint, urls, upload, placeImage, addImageFile, saveVersion, restoreVersion, room,
  };
}
