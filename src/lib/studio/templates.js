import { AUDIO, PHOTOS, SHAPES, TEXT_PRESETS, VIDEOS, effectById } from "@/lib/studio/library";
import { KIND_ORDER, makeClip, newProject, newTrack, ratioById } from "@/lib/studio/project";

// Ready-made designs with real copy and real media. Each one builds a full
// project — video templates lay footage across the timeline with text, effects
// and music; image templates are single finished frames.

const photo = (key) => PHOTOS.find((item) => item.id === `ph-${key}`);
const footage = (key) => VIDEOS.find((item) => item.id === `vd-${key}`);
const music = (id) => AUDIO.find((item) => item.id === `au-${id}`);

const V = (item, start, dur, o = {}) =>
  makeClip("video", { src: item.src, thumb: item.thumb, label: item.label, start, dur, volume: 0, ...o });

const I = (item, start, dur, o = {}) =>
  makeClip("image", { src: item.src, thumb: item.thumb, label: item.label, start, dur, kenburns: true, ...o });

function T(text, presetId, start, dur, o = {}) {
  const preset = TEXT_PRESETS.find((item) => item.id === presetId);
  const { style, ...rest } = o;
  return makeClip("text", {
    text,
    start,
    dur,
    label: text.replace(/\n/g, " ").slice(0, 28),
    x: preset.x ?? 0.08,
    y: preset.y ?? 0.5 - preset.h / 2,
    w: preset.w ?? 0.84,
    h: preset.h,
    style: { ...preset.style, ...style },
    ...rest,
  });
}

function S(shapeId, start, dur, o = {}) {
  const shape = SHAPES.find((item) => item.id === shapeId);
  const w = o.w ?? shape.w;
  const h = o.h ?? shape.h;
  return makeClip("shape", {
    shape: shape.shape,
    fill: shape.fill,
    grad: shape.grad,
    stroke: shape.stroke,
    strokeW: shape.strokeW,
    radius: shape.radius,
    label: shape.label,
    start,
    dur,
    ...o,
    w,
    h,
    x: o.x ?? (1 - w) / 2,
    y: o.y ?? shape.y ?? (1 - h) / 2,
  });
}

const F = (id, start, dur, o = {}) =>
  makeClip("effect", { effect: id, label: effectById(id).label, start, dur, ...o });

const A = (item, start, dur, o = {}) =>
  makeClip("audio", { src: item.src, label: item.label, start, dur, volume: 0.6, ...o });

const fade = (dur = 0.6) => ({ type: "fade", dur });

function build({ name, ratio, bg = "#0b0b0d", lanes }) {
  const project = newProject({ name, ratio, bg });
  const tracks = lanes
    .map(([kind, clips]) => {
      const track = newTrack(kind);
      track.clips = clips;
      return track;
    })
    .sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind));
  project.tracks = tracks;
  KIND_ORDER.forEach((kind) => {
    if (!project.tracks.some((track) => track.kind === kind)) {
      project.tracks.splice(
        project.tracks.findLastIndex((track) => KIND_ORDER.indexOf(track.kind) < KIND_ORDER.indexOf(kind)) + 1,
        0,
        newTrack(kind)
      );
    }
  });
  return project;
}

const dark = (alpha = 0.45) => S("tint", 0, 5, { fill: `rgba(0,0,0,${alpha})`, w: 1, h: 1, x: 0, y: 0 });

export const TEMPLATE_CATEGORIES = ["All", "Video", "Social", "Poster", "YouTube", "Business"];

export const TEMPLATES = [
  {
    id: "sport-highlights",
    name: "Sport Highlights",
    category: "Video",
    kind: "video",
    ratio: "16:9",
    seconds: 12,
    desc: "High-energy season opener with punchy captions and a driving beat.",
    build: () =>
      build({
        name: "Sport Highlights",
        ratio: "16:9",
        lanes: [
          ["effect", [F("punch", 0, 12)]],
          [
            "text",
            [
              T("SEASON OPENER", "display", 0.5, 3.5, { y: 0.3, style: { size: 0.17 }, tin: fade(0.4) }),
              T("JOIN THE RACE · 12 JUN", "eyebrow", 8.5, 3, { y: 0.45, style: { color: "#ffe14d" } }),
            ],
          ],
          [
            "text",
            [
              T("Where champions are made", "subheading", 1, 3, { y: 0.56, style: { anim: "rise" } }),
              T("Push harder. Go further.", "caption", 5, 5.5, { style: { anim: "pop" } }),
            ],
          ],
          [
            "main",
            [
              V(footage("ocean"), 0, 4),
              V(footage("paddle"), 4, 4, { tin: fade(0.6) }),
              V(footage("waves"), 8, 4, { tin: { type: "slide", dur: 0.6 } }),
            ],
          ],
          ["audio", [A(music(1), 0, 12, { tout: fade(1.2) })]],
        ],
      }),
  },
  {
    id: "travel-reel",
    name: "Travel Reel",
    category: "Video",
    kind: "video",
    ratio: "9:16",
    seconds: 10,
    desc: "A sun-soaked vertical reel for your next trip diary.",
    build: () =>
      build({
        name: "Travel Reel",
        ratio: "9:16",
        lanes: [
          ["effect", [F("warm", 0, 10)]],
          ["text", [T("TRAVEL DIARY · DAY 01", "eyebrow", 0.4, 3.2, { y: 0.34 }), T("Salt in the air, sand between toes.", "caption", 4.5, 5)]],
          ["text", [T("Escape to the coast", "heading", 0.6, 3, { y: 0.4, style: { anim: "rise", size: 0.075 } })]],
          [
            "main",
            [
              V(footage("walk"), 0, 4),
              V(footage("shore"), 4, 3, { tin: { type: "zoomin", dur: 0.5 } }),
              V(footage("board"), 7, 3, { tin: { type: "wipe", dur: 0.6 } }),
            ],
          ],
          ["audio", [A(music(10), 0, 10, { tout: fade(1) })]],
        ],
      }),
  },
  {
    id: "product-launch",
    name: "Product Launch",
    category: "Business",
    kind: "video",
    ratio: "16:9",
    seconds: 12,
    desc: "Three-scene product reveal with cinematic bars and bold type.",
    build: () => {
      const scenes = [
        ["watch", "INTRODUCING", "Designed to last", 0],
        ["phones", "SOUND REIMAGINED", "Studio-grade audio", 4],
        ["sneaker", "AVAILABLE NOW", "Step into tomorrow", 8],
      ];
      return build({
        name: "Product Launch",
        ratio: "16:9",
        lanes: [
          ["effect", [F("cinematic", 0, 12)]],
          ["text", scenes.map(([, eyebrow, , at]) => T(eyebrow, "eyebrow", at + 0.4, 3.2, { y: 0.34, tin: fade(0.4) }))],
          ["text", scenes.map(([, , title, at]) => T(title, "heading", at + 0.5, 3.1, { y: 0.4, style: { anim: "rise", size: 0.1 } }))],
          ["main", scenes.map(([key, , , at], index) => I(photo(key), at, 4, index ? { tin: fade(0.7) } : {}))],
          ["overlay", [S("tint", 0, 12, { fill: "rgba(0,0,0,0.38)", w: 1, h: 1, x: 0, y: 0 })]],
          ["audio", [A(music(3), 0, 12, { tout: fade(1.5) })]],
        ],
      });
    },
  },
  {
    id: "podcast-teaser",
    name: "Podcast Teaser",
    category: "Social",
    kind: "video",
    ratio: "1:1",
    seconds: 10,
    desc: "Announce a new episode with a studio backdrop and a lower third.",
    build: () =>
      build({
        name: "Podcast Teaser",
        ratio: "1:1",
        lanes: [
          ["effect", [F("vignette", 0, 10)]],
          ["text", [T("NEW EPISODE", "eyebrow", 0.3, 9.4, { y: 0.28, style: { color: "#ffd60a" } })]],
          ["text", [T("Building in public: lessons from year one", "heading", 0.6, 9, { y: 0.36, h: 0.3, style: { size: 0.075, anim: "rise" } })]],
          ["text", [T("Ep. 24 · with Amara Okafor", "lower", 2, 7.5, { y: 0.78, x: 0.08, w: 0.62 })]],
          ["overlay", [S("scrim", 0, 10, { h: 0.7, y: 0.3 }), S("bar", 0.5, 9, { y: 0.255, x: 0.08, w: 0.14, h: 0.008, fill: "#ffd60a" })]],
          ["main", [I(photo("studio"), 0, 10)]],
          ["audio", [A(music(9), 0, 10, { tout: fade(1) })]],
        ],
      }),
  },
  {
    id: "event-story",
    name: "Event Invite Story",
    category: "Social",
    kind: "video",
    ratio: "9:16",
    seconds: 8,
    desc: "A party invite story that spins into the RSVP.",
    build: () =>
      build({
        name: "Event Invite Story",
        ratio: "9:16",
        lanes: [
          ["effect", [F("leak", 0, 8), F("pulse", 4, 4)]],
          ["text", [T("YOU'RE INVITED", "display", 0.4, 3.4, { y: 0.34, style: { size: 0.1 } }), T("Saturday · 8 PM · Rooftop", "subheading", 4.5, 3.5, { y: 0.38 })]],
          ["text", [T("RSVP", "heading", 5, 3, { y: 0.77, style: { color: "#111111", size: 0.04 } })]],
          ["overlay", [S("pill", 4.8, 3.2, { x: 0.3, w: 0.4, y: 0.77, h: 0.07, fill: "#ffffff" })]],
          ["main", [I(photo("party"), 0, 4), I(photo("lights"), 4, 4, { tin: { type: "spin", dur: 0.7 } })]],
          ["audio", [A(music(2), 0, 8, { tout: fade(1) })]],
        ],
      }),
  },
  {
    id: "webinar-promo",
    name: "Webinar Promo",
    category: "Business",
    kind: "video",
    ratio: "16:9",
    seconds: 10,
    desc: "Promote a live session with speaker, date and a clear call to action.",
    build: () =>
      build({
        name: "Webinar Promo",
        ratio: "16:9",
        lanes: [
          ["effect", [F("cool", 0, 10)]],
          ["text", [T("LIVE WEBINAR", "eyebrow", 0.4, 4.4, { y: 0.3 }), T("THURSDAY · 3 PM WAT", "eyebrow", 5.4, 4.4, { y: 0.34 })]],
          ["text", [T("Scale your business without burning out", "heading", 0.6, 4.2, { y: 0.38, h: 0.3, style: { size: 0.085, anim: "rise" } }), T("Reserve your free seat", "heading", 5.6, 4.2, { y: 0.4, style: { size: 0.085, anim: "pop" } })]],
          ["overlay", [S("scrim", 0, 10, { h: 1, y: 0, grad: ["rgba(0,0,0,0.5)", "rgba(0,0,0,0.6)"] })]],
          ["main", [I(photo("stage"), 0, 5), I(photo("team"), 5, 5, { tin: fade(0.6) })]],
          ["audio", [A(music(8), 0, 10, { tout: fade(1) })]],
        ],
      }),
  },
  {
    id: "quote-card",
    name: "Inspirational Quote",
    category: "Social",
    kind: "image",
    ratio: "1:1",
    seconds: 5,
    desc: "A calm, shareable quote card over misty woods.",
    build: () =>
      build({
        name: "Inspirational Quote",
        ratio: "1:1",
        lanes: [
          ["text", [T("“The best way to predict the future is to create it.”", "quote", 0, 5, { y: 0.28, h: 0.36, style: { size: 0.075 } })]],
          ["text", [T("— PETER DRUCKER", "eyebrow", 0, 5, { y: 0.72 })]],
          ["overlay", [dark(0.42), S("bar", 0, 5, { y: 0.67, w: 0.14, fill: "#ffd60a" })]],
          ["main", [I(photo("forest"), 0, 5, { kenburns: false })]],
        ],
      }),
  },
  {
    id: "flash-sale",
    name: "Flash Sale Story",
    category: "Social",
    kind: "image",
    ratio: "9:16",
    seconds: 5,
    desc: "A scroll-stopping 50% off story with a shop button.",
    build: () =>
      build({
        name: "Flash Sale Story",
        ratio: "9:16",
        lanes: [
          ["text", [T("LIMITED TIME", "eyebrow", 0, 5, { y: 0.26, style: { color: "#ffe14d" } })]],
          ["text", [T("50%\nOFF", "display", 0, 5, { y: 0.3, h: 0.3, style: { size: 0.17, leading: 0.95 } })]],
          ["text", [T("Everything must go. This weekend only.", "subheading", 0, 5, { y: 0.62 })]],
          ["text", [T("SHOP NOW →", "heading", 0, 5, { y: 0.8, h: 0.07, style: { color: "#111111", size: 0.032 } })]],
          ["overlay", [S("scrim", 0, 5, { h: 1, y: 0, grad: ["rgba(0,0,0,0.25)", "rgba(0,0,0,0.75)"] }), S("pill", 0, 5, { x: 0.28, w: 0.44, y: 0.8, h: 0.07, fill: "#ffe14d" })]],
          ["main", [I(photo("sneaker"), 0, 5, { kenburns: false })]],
        ],
      }),
  },
  {
    id: "yt-thumbnail",
    name: "YouTube Thumbnail",
    category: "YouTube",
    kind: "image",
    ratio: "16:9",
    seconds: 5,
    desc: "Big, bold challenge thumbnail built to win the click.",
    build: () =>
      build({
        name: "YouTube Thumbnail",
        ratio: "16:9",
        lanes: [
          ["text", [T("I RAN 10K\nEVERY DAY", "display", 0, 5, { x: 0.04, w: 0.62, y: 0.16, h: 0.56, style: { size: 0.19, align: "left", leading: 0.95 } })]],
          ["text", [T("30 DAYS", "heading", 0, 5, { x: 0.05, y: 0.76, w: 0.28, h: 0.12, style: { size: 0.065, color: "#ffffff" } })]],
          ["overlay", [S("rect", 0, 5, { x: 0.05, y: 0.76, w: 0.28, h: 0.12, fill: "#e11d48", radius: 0.2 }), S("scrim", 0, 5, { h: 1, y: 0, grad: ["rgba(0,0,0,0.0)", "rgba(0,0,0,0.0)"] })]],
          ["effect", [F("punch", 0, 5)]],
          ["main", [I(photo("runner"), 0, 5, { kenburns: false })]],
        ],
      }),
  },
  {
    id: "festival-poster",
    name: "Music Festival Poster",
    category: "Poster",
    kind: "image",
    ratio: "4:5",
    seconds: 5,
    desc: "Neon festival poster with line-up details and a ticket button.",
    build: () =>
      build({
        name: "Music Festival Poster",
        ratio: "4:5",
        lanes: [
          ["effect", [F("vivid", 0, 5)]],
          ["text", [T("SUMMER 2026", "eyebrow", 0, 5, { y: 0.1 })]],
          ["text", [T("NEON\nNIGHTS", "display", 0, 5, { y: 0.17, h: 0.42, style: { size: 0.21, color: "#ffffff", stroke: "#ff2e93", strokeW: 0.008, leading: 0.92 } })]],
          ["text", [T("3 DAYS · 40 ARTISTS · 1 UNFORGETTABLE WEEKEND", "subheading", 0, 5, { y: 0.62, h: 0.1, w: 0.7, x: 0.15, style: { size: 0.026, weight: 700, track: 0.12 } })]],
          ["text", [T("GET TICKETS", "heading", 0, 5, { y: 0.8, h: 0.07, style: { size: 0.028, color: "#111111" } })]],
          ["text", [T("LAGOS · 14–16 AUG", "eyebrow", 0, 5, { y: 0.92, h: 0.04 })]],
          ["overlay", [S("tint", 0, 5, { fill: "rgba(120,20,200,0.5)", w: 1, h: 1, x: 0, y: 0 }), S("pill", 0, 5, { x: 0.3, w: 0.4, y: 0.8, h: 0.07, fill: "#ffffff" })]],
          ["main", [I(photo("lights"), 0, 5, { kenburns: false })]],
        ],
      }),
  },
  {
    id: "hiring-post",
    name: "We're Hiring",
    category: "Business",
    kind: "image",
    ratio: "4:5",
    seconds: 5,
    desc: "A clean LinkedIn announcement to attract your next teammate.",
    build: () =>
      build({
        name: "We're Hiring",
        ratio: "4:5",
        lanes: [
          ["text", [T("WE'RE HIRING", "eyebrow", 0, 5, { y: 0.44, style: { color: "#ffd60a" } })]],
          ["text", [T("Join the team building what's next", "heading", 0, 5, { y: 0.5, h: 0.3, style: { size: 0.07 } })]],
          ["text", [T("Apply today", "lower", 0, 5, { y: 0.84, x: 0.08, w: 0.34, h: 0.07 })]],
          ["overlay", [S("scrim", 0, 5, { h: 1, y: 0, grad: ["rgba(0,0,0,0.1)", "rgba(0,0,0,0.85)"] })]],
          ["main", [I(photo("teamwork"), 0, 5, { kenburns: false })]],
        ],
      }),
  },
  {
    id: "birthday-invite",
    name: "Birthday Invite",
    category: "Poster",
    kind: "image",
    ratio: "4:5",
    seconds: 5,
    desc: "A warm, celebratory invitation with handwritten flair.",
    build: () =>
      build({
        name: "Birthday Invite",
        ratio: "4:5",
        lanes: [
          ["effect", [F("warm", 0, 5)]],
          ["text", [T("you're invited to", "script", 0, 5, { y: 0.14, h: 0.12, style: { size: 0.06 } })]],
          ["text", [T("Zainab's\n30th", "display", 0, 5, { y: 0.26, h: 0.4, style: { size: 0.17, color: "#ffffff", stroke: "#e11d48", strokeW: 0.008 } })]],
          ["text", [T("Saturday, 20 June · 7 PM\nThe Garden House, Lekki", "subheading", 0, 5, { y: 0.7, h: 0.14, style: { size: 0.036 } })]],
          ["overlay", [dark(0.32)]],
          ["main", [I(photo("celebrate"), 0, 5, { kenburns: false })]],
        ],
      }),
  },
  {
    id: "just-listed",
    name: "Just Listed",
    category: "Business",
    kind: "image",
    ratio: "4:5",
    seconds: 5,
    desc: "Real-estate listing post with price, details and a viewing button.",
    build: () =>
      build({
        name: "Just Listed",
        ratio: "4:5",
        lanes: [
          ["text", [T("JUST LISTED", "eyebrow", 0, 5, { y: 0.58, style: { color: "#ffd60a" } })]],
          ["text", [T("Modern Family Villa", "heading", 0, 5, { y: 0.63, h: 0.14, style: { size: 0.075 } })]],
          ["text", [T("4 bed · 3 bath · Pool · Garden", "subheading", 0, 5, { y: 0.76, h: 0.08 })]],
          ["text", [T("Book a viewing", "heading", 0, 5, { y: 0.87, h: 0.07, style: { size: 0.03, color: "#111111" } })]],
          ["overlay", [S("scrim", 0, 5, { h: 0.65, y: 0.35 }), S("pill", 0, 5, { x: 0.3, w: 0.4, y: 0.87, h: 0.07, fill: "#ffffff" })]],
          ["main", [I(photo("villa"), 0, 5, { kenburns: false })]],
        ],
      }),
  },
];

export const templateById = (id) => TEMPLATES.find((item) => item.id === id);

export const CREATE_PRESETS = [
  { id: "video", label: "Video", ratio: "16:9", hint: "1280 × 720" },
  { id: "reel", label: "Reel / Story", ratio: "9:16", hint: "720 × 1280" },
  { id: "post", label: "Social post", ratio: "1:1", hint: "1080 × 1080" },
  { id: "poster", label: "Poster", ratio: "4:5", hint: "864 × 1080" },
  { id: "thumb", label: "Thumbnail", ratio: "16:9", hint: "1280 × 720" },
].map((item) => ({ ...item, size: ratioById(item.ratio) }));
