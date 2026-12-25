import { resolveDeckTheme } from "@/lib/deck-theme";
import { BLANK_THEME } from "@/lib/deck/themes";

// The presentation itself. A slide holds free elements; a placeholder element
// (title, body…) keeps only what the author changed and inherits the rest from
// its layout, which inherits from the slide master.
export const uid = () => Math.random().toString(36).slice(2, 10);
const clone = (value) => JSON.parse(JSON.stringify(value));

export const SLIDE_SIZES = [
  { id: "wide", name: "Widescreen (16:9)", w: 1280, h: 720 },
  { id: "std", name: "Standard (4:3)", w: 960, h: 720 },
  { id: "1610", name: "On-screen (16:10)", w: 1152, h: 720 },
  { id: "a4", name: "A4 landscape", w: 1018, h: 720 },
  { id: "square", name: "Square (1:1)", w: 900, h: 900 },
  { id: "story", name: "Portrait (9:16)", w: 720, h: 1280 },
];

const BASE = { font: "", size: 28, color: "ink", align: "left", valign: "top", lh: 1.2, list: "none", pad: 8 };

export const PROMPTS = {
  title: "Slide title",
  sub: "Slide subtitle",
  body: "Click to add text",
  body2: "Click to add text",
  cap: "Click to add text",
  cap2: "Click to add text",
  pic: "Click to add a picture",
};

const ph = (kind, x, y, w, h, extra = {}) => ({ id: `ph-${kind}`, type: kind === "pic" ? "image" : "text", ph: kind, x, y, w, h, ...extra });
const footers = () => [ph("date", 88, 666, 288, 40), ph("footer", 424, 666, 432, 40), ph("num", 904, 666, 288, 40)];

const masterElements = () => [
  ph("title", 88, 38, 1104, 138, { size: 58, valign: "middle", head: true }),
  ph("body", 88, 192, 1104, 456, { size: 36, list: "bullet" }),
  ph("date", 88, 666, 288, 40, { size: 16, valign: "middle" }),
  ph("footer", 424, 666, 432, 40, { size: 16, align: "center", valign: "middle" }),
  ph("num", 904, 666, 288, 40, { size: 16, align: "right", valign: "middle" }),
];

const layout = (id, name, elements) => ({ id, name, elements: [...elements, ...footers()] });
const bare = (kind, extra) => ({ id: `ph-${kind}`, type: "text", ph: kind, ...extra });

const layoutSet = () => [
  layout("title", "Title slide", [
    ph("title", 144, 118, 992, 250, { size: 76, align: "center", valign: "bottom" }),
    ph("sub", 144, 380, 992, 170, { size: 32, align: "center", list: "none" }),
  ]),
  layout("content", "Title and content", [bare("title"), bare("body")]),
  layout("section", "Section header", [
    ph("title", 88, 180, 1104, 260, { size: 68, valign: "bottom" }),
    ph("body", 88, 452, 1104, 150, { size: 28, list: "none" }),
  ]),
  layout("two", "Two content", [bare("title"), ph("body", 88, 192, 540, 456, { size: 30 }), ph("body2", 652, 192, 540, 456, { size: 30 })]),
  layout("compare", "Comparison", [
    bare("title"),
    ph("cap", 88, 184, 540, 70, { size: 28, bold: true, list: "none", valign: "bottom", color: "a1" }),
    ph("body", 88, 260, 540, 388, { size: 26 }),
    ph("cap2", 652, 184, 540, 70, { size: 28, bold: true, list: "none", valign: "bottom", color: "a2" }),
    ph("body2", 652, 260, 540, 388, { size: 26 }),
  ]),
  layout("titleOnly", "Title only", [bare("title")]),
  layout("blank", "Blank", []),
  layout("caption", "Content with caption", [
    ph("title", 88, 60, 412, 180, { size: 40, valign: "bottom" }),
    ph("cap", 88, 250, 412, 380, { size: 22, list: "none" }),
    ph("body", 540, 60, 652, 580, { size: 32 }),
  ]),
  layout("picture", "Picture with caption", [
    ph("title", 88, 60, 412, 180, { size: 40, valign: "bottom" }),
    ph("cap", 88, 250, 412, 380, { size: 22, list: "none" }),
    ph("pic", 540, 60, 652, 580),
  ]),
  layout("quote", "Quote", [
    ph("title", 144, 170, 992, 260, { size: 52, align: "center", valign: "middle", italic: true }),
    ph("sub", 144, 450, 992, 80, { size: 26, align: "center", list: "none" }),
  ]),
];

export function newMaster(name = "Office master") {
  const id = uid();
  return {
    master: { id, name, elements: masterElements() },
    layouts: layoutSet().map((item) => ({ ...item, id: `${id}:${item.id}`, master: id })),
  };
}

export const newSlide = (deck, layoutKey = "content", masterId = deck.masters[0].id) => {
  const found =
    deck.layouts.find((item) => item.id === layoutKey) ||
    deck.layouts.find((item) => item.id === `${masterId}:${layoutKey}`) ||
    deck.layouts[0];
  return {
    id: uid(),
    layout: found.id,
    elements: found.elements.filter((el) => el.ph && !isFooter(el.ph)).map((el) => ({ id: uid(), type: el.type, ph: el.ph, html: "" })),
    notes: "",
    animations: [],
    transition: { type: "none", duration: 0.5, onClick: true, auto: false, delay: 10 },
  };
};

export const isFooter = (kind) => kind === "date" || kind === "footer" || kind === "num";

export function newDeck(theme = BLANK_THEME) {
  const { master, layouts } = newMaster();
  const deck = {
    v: 2, size: { w: 1280, h: 720 }, theme: clone(theme), masters: [master], layouts, slides: [],
    footer: { date: false, dateText: "", num: false, footer: false, text: "", skipTitle: true },
    comments: [], chat: [], versions: [], share: {}, coedit: "fast", collabKey: uid() + uid() + uid(), lang: "en-US",
  };
  deck.slides = [newSlide(deck, "title")];
  return deck;
}

/* ---------- text ---------- */

export const escapeHtml = (text) => String(text ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const linesToHtml = (lines) =>
  lines.map((line) => {
    const item = typeof line === "string" ? { text: line, level: 0 } : line;
    return `<p${item.level ? ` data-l="${item.level}"` : ""}>${escapeHtml(item.text) || "<br>"}</p>`;
  }).join("");

export const textToHtml = (text) => linesToHtml(String(text || "").split("\n"));

export function htmlToLines(html) {
  if (!html) return [];
  const doc = new DOMParser().parseFromString(html, "text/html");
  const blocks = [...doc.body.querySelectorAll("p,div")];
  if (!blocks.length) return [{ text: doc.body.textContent || "", level: 0 }];
  return blocks.map((node) => ({ text: node.textContent || "", level: Number(node.getAttribute("data-l")) || 0 }));
}

export const htmlToText = (html) => htmlToLines(html).map((line) => line.text).join("\n").trim();

// Every piece of editable text on a slide, addressable, so search, AI, plugins
// and proofreading all read and write the same places.
export function textSpots(slide) {
  const spots = [];
  slide.elements.forEach((el) => {
    if (el.type === "table") el.rows.forEach((row, r) => row.forEach((html, c) => spots.push({ key: `${slide.id}/${el.id}/${r}/${c}`, el, html })));
    else if (el.html) spots.push({ key: `${slide.id}/${el.id}`, el, html: el.html });
  });
  return spots.filter((spot) => htmlToText(spot.html));
}

export function writeSpot(deck, key, html) {
  const [slideId, elId, r, c] = key.split("/");
  return {
    ...deck,
    slides: deck.slides.map((slide) =>
      slide.id !== slideId ? slide : {
        ...slide,
        elements: slide.elements.map((el) => {
          if (el.id !== elId) return el;
          if (r === undefined) return { ...el, html };
          return { ...el, rows: el.rows.map((row, ri) => row.map((cell, ci) => (ri === Number(r) && ci === Number(c) ? html : cell))) };
        }),
      }
    ),
  };
}

// Changes words inside formatted text without touching the formatting around them.
export function replaceInHtml(html, change) {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const walker = doc.createTreeWalker(doc.body, 4);
  while (walker.nextNode()) walker.currentNode.data = change(walker.currentNode.data);
  return doc.body.innerHTML;
}

export function slideTitle(slide) {
  const el = slide.elements.find((item) => item.ph === "title" && item.html) || slide.elements.find((item) => item.html);
  return el ? htmlToText(el.html).split("\n")[0] : "";
}

/* ---------- inheritance ---------- */

const PARENT = { sub: "body", body2: "body", cap: "body", cap2: "body" };

export const layoutOf = (deck, slide) => deck.layouts.find((item) => item.id === slide.layout) || deck.layouts[0];
export const masterOf = (deck, item) => deck.masters.find((m) => m.id === item?.master) || deck.masters[0];

function inherit(target, source) {
  if (!source) return target;
  const { id: _id, html: _html, ph: _ph, type: _type, ...rest } = source;
  return { ...target, ...rest };
}

export function resolveEl(el, { deck, layout: from, master }) {
  let base = { ...BASE };
  if (el.ph) {
    base = inherit(base, master?.elements.find((item) => item.ph === (PARENT[el.ph] || el.ph)));
    base = inherit(base, from?.elements.find((item) => item.ph === el.ph));
  }
  const full = { ...base, ...el };
  if (!full.font) full.font = full.head ? deck.theme.head : deck.theme.body;
  if (full.x === undefined) Object.assign(full, { x: 88, y: 192, w: 1104, h: 300 });
  return full;
}

// What sits where, for a slide or — while editing the master — a layout or master.
export function sceneOf(deck, page, kind = "slide") {
  const from = kind === "slide" ? layoutOf(deck, page) : null;
  const master = kind === "master" ? null : masterOf(deck, kind === "slide" ? from : page);
  const deco = [...(master?.elements || []), ...(from?.elements || [])].filter((el) => !el.ph).map((el) => resolveEl(el, { deck }));
  const elements = page.elements.map((el) => resolveEl(el, { deck, layout: from, master }));
  const feet = kind === "slide" ? (from?.elements || []).filter((el) => isFooter(el.ph)).map((el) => resolveEl(el, { deck, master })) : [];
  return { deco, elements, feet, bg: page.bg || from?.bg || master?.bg || null };
}

export function changeLayout(deck, slide, layoutId) {
  const next = deck.layouts.find((item) => item.id === layoutId);
  if (!next) return slide;
  const scene = sceneOf(deck, slide);
  const left = slide.elements.filter((el) => el.ph);
  const take = (kind) => {
    const swaps = { body: ["body", "sub", "cap"], sub: ["sub", "body", "cap"], cap: ["cap", "sub"] };
    for (const name of swaps[kind] || [kind]) {
      const at = left.findIndex((el) => el.ph === name);
      if (at !== -1) return left.splice(at, 1)[0];
    }
    return null;
  };
  const placed = next.elements.filter((el) => el.ph && !isFooter(el.ph)).map((el) => {
    const old = take(el.ph);
    return { ...(old || { id: uid(), html: "" }), type: el.type, ph: el.ph, x: undefined, y: undefined, w: undefined, h: undefined };
  }).map((el) => JSON.parse(JSON.stringify(el)));
  // Words with no place in the new layout stay on the slide where they were.
  const kept = left.filter((el) => el.html || el.uri || el.url).map((el) => ({ ...scene.elements.find((item) => item.id === el.id), ph: undefined }));
  return { ...slide, layout: next.id, elements: [...placed, ...kept, ...slide.elements.filter((el) => !el.ph)] };
}

export function resizeDeck(deck, w, h) {
  const sx = w / deck.size.w;
  const sy = h / deck.size.h;
  const s = Math.min(sx, sy);
  const fit = (el) => {
    const next = { ...el };
    if (el.x !== undefined) Object.assign(next, { x: el.x * sx, y: el.y * sy, w: el.w * sx, h: el.h * sy });
    if (el.size) next.size = Math.max(8, Math.round(el.size * s));
    return next;
  };
  const all = (page) => ({ ...page, elements: page.elements.map(fit) });
  return { ...deck, size: { w, h }, slides: deck.slides.map(all), layouts: deck.layouts.map(all), masters: deck.masters.map(all) };
}

export const copyEl = (el, shift = 0) => ({ ...clone(el), id: uid(), morph: el.morph || el.id, ...(el.x === undefined ? {} : { x: el.x + shift, y: el.y + shift }) });

export function copySlide(slide) {
  const ids = {};
  const elements = slide.elements.map((el) => { const next = copyEl(el); ids[el.id] = next.id; return next; });
  return { ...clone(slide), id: uid(), elements, animations: slide.animations.map((a) => ({ ...a, id: uid(), el: ids[a.el] })) };
}

/* ---------- opening ---------- */

const OLD_LAYOUTS = { title: "title", section: "section", bullets: "content", "two-column": "two", comparison: "compare", quote: "quote", image: "picture", media: "picture", blank: "blank" };
const OLD_TRANSITIONS = { fade: "fade", slide: "push", zoom: "zoom", convex: "cube", concave: "box", none: "none" };

// Decks from templates, the assistant and earlier versions held a title and a
// body per slide; each becomes real placeholders on a real layout.
function upgradeSlides(deck, slides, transition) {
  return slides.map((old) => {
    const slide = newSlide(deck, OLD_LAYOUTS[old.layout] || "content");
    const lines = String(old.body || "").split("\n").filter((line) => line.trim());
    const half = Math.ceil(lines.length / 2);
    const paper = old.background && !/^#fff(fff)?$/i.test(old.background) && old.background !== deck.theme.surface ? old.background : null;
    const ink = paper && old.color && old.color !== deck.theme.ink ? old.color : null;
    slide.elements = slide.elements.map((el) => {
      const words = {
        title: old.title ? [old.title] : [],
        sub: lines, cap: old.layout === "comparison" ? ["Option A"] : lines, cap2: ["Option B"],
        body: el.ph === "body" && /two|comparison/.test(old.layout) ? lines.slice(0, half) : lines,
        body2: lines.slice(half),
      }[el.ph];
      const next = { ...el, html: words?.length ? linesToHtml(words) : "" };
      if (el.ph === "pic") Object.assign(next, old.image_uri ? { uri: old.image_uri } : old.image_url ? { url: old.image_url } : {});
      if (ink) next.color = ink;
      return next;
    });
    if (paper) slide.bg = { color: paper };
    slide.notes = old.notes || "";
    slide.transition = { ...slide.transition, type: OLD_TRANSITIONS[transition] || "none" };
    return slide;
  });
}

export function openDeck(snapshot) {
  if (snapshot?.v === 2 && snapshot.slides?.length) {
    const fresh = newDeck();
    return { ...fresh, ...snapshot };
  }
  const old = snapshot?.theme ? resolveDeckTheme(snapshot.theme) : null;
  const font = old?.font === "serif" ? "Georgia" : old?.font === "mono" ? "JetBrains Mono" : "Arial";
  const theme = old
    ? { ...clone(BLANK_THEME), id: "custom", name: old.label || "Custom", surface: old.surface, ink: old.primary, accents: [old.accent, ...BLANK_THEME.accents.slice(1)], head: font, body: font }
    : BLANK_THEME;
  const deck = newDeck(theme);
  if (snapshot?.slides?.length) deck.slides = upgradeSlides(deck, snapshot.slides, snapshot.transition);
  return deck;
}

export const slidesFromTemplate = (deck, built) => upgradeSlides(deck, built.slides, built.transition);

// The stored copy also carries each slide's words plainly, which is what the
// assistant and storage search read.
export const packDeck = (deck) => ({
  ...deck,
  slides: deck.slides.map((slide) => {
    const words = textSpots(slide);
    return {
      ...slide,
      title: slideTitle(slide),
      body: words.filter((spot) => spot.el.ph !== "title").map((spot) => htmlToText(spot.html)).join("\n").slice(0, 4000),
    };
  }),
});
