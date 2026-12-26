import { CHURCH_STILLS, CHURCH_VIDEOS } from "@/lib/design-templates/church";
import { PREMIUM_STILLS } from "@/lib/design-templates/premium";
import { PREMIUM_VIDEOS } from "@/lib/design-templates/premium-videos";
import { EXTRA_STILLS } from "@/lib/design-templates/stills";
import { EXTRA_VIDEOS } from "@/lib/design-templates/videos";
import { AUDIO, PHOTOS, SHAPES, STILL_SHAPES, TEXT_PRESETS, VIDEOS, effectById } from "@/lib/studio/library";
import { IMAGE_SIZES, KIND_ORDER, STILL_SECONDS, makeClip, newProject, newTrack, ratioById, toStill } from "@/lib/studio/project";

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
  const shape = [...SHAPES, ...STILL_SHAPES].find((item) => item.id === shapeId);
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
    dash: shape.dash,
    sq: Boolean(shape.square) && o.h === undefined,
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

export const TEMPLATE_CATEGORIES = ["All", "Social", "Poster", "YouTube", "Business", "Food", "Events", "Fitness", "Education", "Presentation", "Business Card", "Resume", "Certificate", "Invitation", "Logo", "Infographic", "Church", "Video"];

const VIDEO_AND_CLASSIC = [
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

// Stacks the layers bottom-to-top into a still design.
function still({ name, size, bg = "#ffffff", bgGrad, layers }) {
  const project = newProject({ name, ratio: size, bg, mode: "image" });
  const tracks = layers.map((clip, index) => {
    const track = newTrack(clip.type === "text" ? "text" : clip.type === "effect" ? "effect" : "overlay");
    const placed = { ...clip, start: 0, dur: STILL_SECONDS, z: index, kenburns: false };
    // Round shapes stay round whatever the canvas proportions are.
    if (placed.sq) placed.h = (placed.w * project.w) / project.h;
    delete placed.sq;
    track.clips.push(placed);
    return track;
  });
  ["effect", "text", "overlay", "audio"].forEach((kind) => {
    if (!tracks.some((track) => track.kind === kind)) tracks.push(newTrack(kind));
  });
  project.tracks = tracks;
  if (bgGrad) project.bgGrad = bgGrad;
  return project;
}

const BG = (key, o = {}) => I(photo(key), 0, 5, { x: 0, y: 0, w: 1, h: 1, ...o });
const R = (x, y, w, h, fill, o = {}) => S("rect", 0, 5, { x, y, w, h, fill, ...o });
const C = (x, y, d, fill, o = {}) => S("circle", 0, 5, { x, y, w: d, fill, ...o });
const TX = (text, preset, x, y, w, h, style = {}, o = {}) => T(text, preset, 0, 5, { x, y, w, h, style, ...o });
const sizeOf = (id) => IMAGE_SIZES.find((item) => item.id === id);

const STILLS = [
  {
    id: "minimal-quote",
    name: "Minimal Quote",
    category: "Social",
    desc: "A calm serif quote on warm paper — easy to restyle.",
    size: "ig-post",
    build: () =>
      still({
        name: "Minimal Quote",
        size: "ig-post",
        bg: "#f6efe3",
        layers: [
          C(0.72, -0.12, 0.5, "#e9dcc4"),
          TX("“Design is intelligence made visible.”", "quote", 0.1, 0.3, 0.8, 0.34, { font: "playfair", color: "#1d1b17", size: 0.07, shadow: false, italic: false, weight: 700 }),
          R(0.1, 0.7, 0.12, 0.006, "#c2410c"),
          TX("ALINA WHEELER", "eyebrow", 0.1, 0.73, 0.5, 0.05, { color: "#1d1b17", align: "left", shadow: false, font: "montserrat" }),
        ],
      }),
  },
  {
    id: "product-spotlight",
    name: "Product Spotlight",
    category: "Business",
    desc: "Split layout with a hero product shot, price tag and call to action.",
    size: "ig-post",
    build: () =>
      still({
        name: "Product Spotlight",
        size: "ig-post",
        bg: "#101014",
        layers: [
          BG("watch", { x: 0.45, w: 0.55 }),
          R(0, 0, 0.5, 1, "#101014"),
          TX("NEW ARRIVAL", "eyebrow", 0.07, 0.17, 0.4, 0.05, { color: "#ffd60a", align: "left", font: "montserrat" }),
          TX("Timeless\nCraft", "heading", 0.07, 0.24, 0.45, 0.3, { size: 0.09, align: "left", font: "playfair", shadow: false, leading: 1.05 }),
          TX("Hand-finished steel, sapphire glass and a 5-year warranty.", "body", 0.07, 0.56, 0.36, 0.14, { color: "#c9c9d1" }),
          R(0.07, 0.78, 0.26, 0.08, "#ffd60a", { radius: 0.5 }),
          TX("SHOP NOW", "heading", 0.07, 0.78, 0.26, 0.08, { size: 0.026, color: "#111111", font: "montserrat", shadow: false }),
        ],
      }),
  },
  {
    id: "big-announcement",
    name: "Big Announcement",
    category: "Social",
    desc: "Gradient burst that stops the scroll for launches and news.",
    size: "ig-post",
    build: () =>
      still({
        name: "Big Announcement",
        size: "ig-post",
        bgGrad: { deg: 150, colors: ["#6d4aff", "#ff4d6d"] },
        bg: "#6d4aff",
        layers: [
          S("burst", 0, 5, { x: 0.17, y: 0.14, w: 0.66, h: 0.66, fill: "#ffd60a" }),
          TX("WE'RE\nLIVE!", "display", 0.2, 0.28, 0.6, 0.36, { font: "anton", size: 0.15, color: "#111111", stroke: null, leading: 0.95, shadow: false }),
          TX("Our new app is available today", "subheading", 0.1, 0.84, 0.8, 0.06, { font: "poppins", size: 0.034 }),
        ],
      }),
  },
  {
    id: "tip-of-the-day",
    name: "Tip of the Day",
    category: "Education",
    desc: "A numbered tip card for carousels and daily posts.",
    size: "ig-portrait",
    build: () =>
      still({
        name: "Tip of the Day",
        size: "ig-portrait",
        bg: "#101014",
        layers: [
          R(0.07, 0.06, 0.86, 0.88, "#1b1b22", { radius: 0.05 }),
          TX("TIP", "eyebrow", 0.12, 0.12, 0.3, 0.04, { color: "#7CFFB2", align: "left", font: "montserrat" }),
          TX("01", "display", 0.1, 0.17, 0.5, 0.2, { font: "anton", size: 0.16, color: "#7CFFB2", stroke: null, align: "left", shadow: false }),
          TX("Write for one person, not for everyone.", "heading", 0.12, 0.4, 0.76, 0.28, { size: 0.058, align: "left", font: "poppins", shadow: false, leading: 1.2 }),
          TX("Specific beats generic. Picture a single reader and the words get easier — and clearer.", "body", 0.12, 0.7, 0.72, 0.14, { color: "#a9a9b4", size: 0.026 }),
          TX("Swipe for more →", "eyebrow", 0.12, 0.88, 0.5, 0.04, { align: "left", color: "#ffffff", track: 0.1 }),
        ],
      }),
  },
  {
    id: "cafe-story",
    name: "Cafe Menu Story",
    category: "Food",
    desc: "A mouth-watering story for specials, menus and opening hours.",
    size: "ig-story",
    build: () =>
      still({
        name: "Cafe Menu Story",
        size: "ig-story",
        layers: [
          BG("dining"),
          S("scrim", 0, 5, { x: 0, y: 0.3, w: 1, h: 0.7 }),
          TX("TODAY'S SPECIAL", "eyebrow", 0.1, 0.56, 0.8, 0.04, { color: "#ffd60a", font: "montserrat" }),
          TX("Slow-roast\nHerb Chicken", "heading", 0.08, 0.6, 0.84, 0.16, { size: 0.058, font: "playfair", leading: 1.1 }),
          TX("Served with garden greens & lemon butter", "subheading", 0.1, 0.78, 0.8, 0.06, { size: 0.022, font: "poppins", weight: 400 }),
          R(0.3, 0.88, 0.4, 0.05, "#ffffff", { radius: 0.5 }),
          TX("ORDER NOW", "heading", 0.3, 0.88, 0.4, 0.05, { size: 0.017, color: "#111111", font: "montserrat", shadow: false }),
        ],
      }),
  },
  {
    id: "countdown-story",
    name: "Countdown Story",
    category: "Events",
    desc: "Build hype for a launch or party with a bold days-to-go number.",
    size: "ig-story",
    build: () =>
      still({
        name: "Countdown Story",
        size: "ig-story",
        bg: "#0f172a",
        bgGrad: { deg: 180, colors: ["#1e1b4b", "#0f172a"] },
        layers: [
          C(0.1, 0.22, 0.8, "rgba(109,74,255,0.25)"),
          C(0.2, 0.3, 0.6, "rgba(255,77,109,0.25)"),
          TX("ONLY", "eyebrow", 0.1, 0.27, 0.8, 0.03, { track: 0.4, font: "montserrat" }),
          TX("7", "display", 0.1, 0.3, 0.8, 0.3, { font: "anton", size: 0.26, color: "#ffffff", stroke: null, shadow: true }),
          TX("DAYS TO GO", "heading", 0.1, 0.6, 0.8, 0.06, { size: 0.036, font: "oswald", track: 0.2 }),
          R(0.25, 0.8, 0.5, 0.06, "#ffd60a", { radius: 0.5 }),
          TX("SAVE THE DATE", "heading", 0.25, 0.8, 0.5, 0.06, { size: 0.02, color: "#111111", font: "montserrat", shadow: false }),
        ],
      }),
  },
  {
    id: "agency-cover",
    name: "Agency Cover",
    category: "Business",
    desc: "A confident Facebook cover with room for your tagline.",
    size: "fb-cover",
    build: () =>
      still({
        name: "Agency Cover",
        size: "fb-cover",
        bg: "#0b1220",
        bgGrad: { deg: 110, colors: ["#0b1220", "#1d4ed8"] },
        layers: [
          C(0.72, -0.5, 1.1, "rgba(255,255,255,0.06)"),
          C(0.82, 0.3, 0.5, "rgba(255,214,10,0.9)"),
          TX("BRIGHTSIDE STUDIO", "eyebrow", 0.06, 0.2, 0.5, 0.1, { align: "left", color: "#ffd60a", font: "montserrat" }),
          TX("We turn ideas into brands people remember.", "heading", 0.06, 0.32, 0.62, 0.4, { align: "left", size: 0.13, font: "poppins", shadow: false, leading: 1.1 }),
        ],
      }),
  },
  {
    id: "linkedin-banner",
    name: "LinkedIn Banner",
    category: "Business",
    desc: "A sharp personal-brand banner with your role and a short pitch.",
    size: "li-banner",
    build: () =>
      still({
        name: "LinkedIn Banner",
        size: "li-banner",
        bg: "#111114",
        bgGrad: { deg: 100, colors: ["#111114", "#3b2a5a"] },
        layers: [
          C(0.8, -0.8, 1.6, "rgba(109,74,255,0.35)"),
          C(0.9, 0.2, 0.5, "rgba(255,77,109,0.5)"),
          TX("Product designer · Brand strategist", "eyebrow", 0.35, 0.22, 0.6, 0.14, { align: "left", font: "montserrat", size: 0.08, color: "#ffd60a" }),
          TX("Helping startups look as good as they work.", "heading", 0.35, 0.38, 0.6, 0.4, { align: "left", size: 0.17, font: "poppins", shadow: false, leading: 1.1 }),
        ],
      }),
  },
  {
    id: "reaction-thumb",
    name: "Reaction Thumbnail",
    category: "YouTube",
    desc: "High-contrast thumbnail with a huge hook and an arrow.",
    size: "yt-thumb",
    build: () =>
      still({
        name: "Reaction Thumbnail",
        size: "yt-thumb",
        layers: [
          BG("night"),
          R(0, 0, 1, 1, "rgba(0,0,0,0.35)"),
          TX("YOU WON'T\nBELIEVE THIS", "display", 0.04, 0.1, 0.7, 0.62, { font: "anton", size: 0.2, color: "#ffe14d", stroke: "#111111", strokeW: 0.014, align: "left", leading: 0.95 }),
          S("arrow", 0, 5, { x: 0.58, y: 0.72, w: 0.3, h: 0.2, fill: "#ef233c", rot: -12, stroke: "#ffffff", strokeW: 0.01 }),
        ],
      }),
  },
  {
    id: "tutorial-thumb",
    name: "Tutorial Thumbnail",
    category: "YouTube",
    desc: "Clean how-to thumbnail with a corner badge and title block.",
    size: "yt-thumb",
    build: () =>
      still({
        name: "Tutorial Thumbnail",
        size: "yt-thumb",
        layers: [
          BG("code"),
          R(0, 0, 1, 1, "rgba(10,10,20,0.55)"),
          R(0.04, 0.08, 0.2, 0.11, "#7CFFB2", { radius: 0.2 }),
          TX("BEGINNER", "heading", 0.04, 0.08, 0.2, 0.11, { size: 0.05, color: "#111111", font: "montserrat", shadow: false }),
          TX("Learn React\nin 10 minutes", "display", 0.04, 0.26, 0.8, 0.58, { font: "poppins", size: 0.16, weight: 800, color: "#ffffff", stroke: null, align: "left", leading: 1.0 }),
        ],
      }),
  },
  {
    id: "jazz-poster",
    name: "Jazz Night Poster",
    category: "Poster",
    desc: "Moody concert poster with big editorial type.",
    size: "poster",
    build: () =>
      still({
        name: "Jazz Night Poster",
        size: "poster",
        bg: "#0c0a09",
        layers: [
          BG("studio", { y: 0.0, h: 0.62 }),
          S("scrim", 0, 5, { x: 0, y: 0.3, w: 1, h: 0.34, grad: ["rgba(12,10,9,0)", "rgba(12,10,9,1)"] }),
          TX("LIVE AT THE ROOFTOP", "eyebrow", 0.08, 0.6, 0.84, 0.03, { color: "#f59e0b", font: "montserrat" }),
          TX("Jazz\nNight", "display", 0.06, 0.64, 0.88, 0.26, { font: "playfair", size: 0.12, weight: 800, color: "#fef3c7", stroke: null, leading: 0.95, shadow: false, italic: true }),
          TX("Friday 21 August · Doors 7 PM · Free entry", "body", 0.08, 0.92, 0.84, 0.04, { align: "center", color: "#d6d3d1", size: 0.017 }),
        ],
      }),
  },
  {
    id: "workshop-poster",
    name: "Workshop Poster",
    category: "Events",
    desc: "Friendly, colourful poster for classes, talks and meetups.",
    size: "poster",
    build: () =>
      still({
        name: "Workshop Poster",
        size: "poster",
        bg: "#dbeafe",
        layers: [
          C(-0.2, -0.1, 0.7, "#93c5fd"),
          C(0.6, 0.55, 0.6, "#fcd34d"),
          S("star", 0, 5, { x: 0.68, y: 0.08, w: 0.2, h: 0.15, fill: "#f43f5e", rot: 14 }),
          TX("FREE WORKSHOP", "eyebrow", 0.08, 0.2, 0.84, 0.03, { color: "#1e3a8a", font: "montserrat", align: "left" }),
          TX("Learn to\nPitch Your\nStartup", "display", 0.08, 0.25, 0.84, 0.34, { font: "poppins", size: 0.085, weight: 800, color: "#0f172a", stroke: null, align: "left", leading: 1.05, shadow: false }),
          TX("Saturday · 10 AM · Innovation Hub, Yaba", "body", 0.08, 0.64, 0.7, 0.06, { color: "#1e3a8a", size: 0.02 }),
          R(0.08, 0.76, 0.34, 0.06, "#0f172a", { radius: 0.5 }),
          TX("Reserve a seat", "heading", 0.08, 0.76, 0.34, 0.06, { size: 0.02, font: "montserrat", shadow: false }),
        ],
      }),
  },
  {
    id: "sale-flyer",
    name: "Weekend Sale Flyer",
    category: "Business",
    desc: "Print-ready A4 flyer with a loud sale burst and clear details.",
    size: "a4",
    build: () =>
      still({
        name: "Weekend Sale Flyer",
        size: "a4",
        bg: "#ffd60a",
        layers: [
          R(0, 0, 1, 0.12, "#111111"),
          TX("MEGA WEEKEND SALE", "heading", 0.05, 0.015, 0.9, 0.09, { size: 0.03, font: "oswald", track: 0.15, shadow: false }),
          S("burst", 0, 5, { x: 0.12, y: 0.2, w: 0.76, h: 0.5, fill: "#ef233c" }),
          TX("UP TO\n70%\nOFF", "display", 0.2, 0.26, 0.6, 0.38, { font: "anton", size: 0.115, color: "#ffffff", stroke: null, leading: 0.95, shadow: false }),
          TX("Fashion · Home · Electronics", "heading", 0.05, 0.75, 0.9, 0.06, { size: 0.027, font: "poppins", color: "#111111", shadow: false }),
          R(0.25, 0.84, 0.5, 0.07, "#111111", { radius: 0.5 }),
          TX("Saturday & Sunday only", "subheading", 0.25, 0.84, 0.5, 0.07, { size: 0.019, font: "montserrat", shadow: false }),
        ],
      }),
  },
  {
    id: "business-card",
    name: "Business Card",
    category: "Business",
    desc: "A modern card with name, role and contact details.",
    size: "card",
    build: () =>
      still({
        name: "Business Card",
        size: "card",
        bg: "#111114",
        layers: [
          R(0, 0, 0.03, 1, "#ffd60a"),
          C(0.78, -0.45, 0.8, "rgba(255,214,10,0.12)"),
          TX("Amara Okafor", "heading", 0.09, 0.2, 0.7, 0.2, { align: "left", size: 0.15, font: "playfair", shadow: false }),
          TX("FOUNDER & CREATIVE DIRECTOR", "eyebrow", 0.09, 0.42, 0.7, 0.07, { align: "left", color: "#ffd60a", size: 0.045, font: "montserrat" }),
          TX("amara@brightside.co\n+234 801 234 5678\nbrightside.co", "body", 0.09, 0.62, 0.6, 0.28, { size: 0.055, color: "#d4d4d8", leading: 1.5 }),
        ],
      }),
  },
  {
    id: "wedding-invite",
    name: "Wedding Invitation",
    category: "Events",
    desc: "Elegant script and serif type inside a fine gold frame.",
    size: "invite",
    build: () =>
      still({
        name: "Wedding Invitation",
        size: "invite",
        bg: "#fbf7f0",
        layers: [
          S("frame", 0, 5, { x: 0.06, y: 0.045, w: 0.88, h: 0.91, stroke: "#b08d57", strokeW: 0.0025 }),
          TX("together with their families", "eyebrow", 0.1, 0.14, 0.8, 0.03, { color: "#8a6f3e", size: 0.014, font: "lora", shadow: false, upper: false, track: 0.1 }),
          TX("Zainab\n& Tunde", "script", 0.1, 0.22, 0.8, 0.3, { size: 0.09, color: "#3a2f1d", font: "dancing", weight: 700, shadow: false, leading: 1.15 }),
          R(0.45, 0.56, 0.1, 0.002, "#b08d57"),
          TX("request the pleasure of your company\nat their wedding celebration", "body", 0.1, 0.6, 0.8, 0.1, { align: "center", color: "#3a2f1d", font: "lora", size: 0.016 }),
          TX("SATURDAY · 14 NOVEMBER 2026", "eyebrow", 0.1, 0.76, 0.8, 0.03, { color: "#8a6f3e", font: "montserrat", size: 0.012 }),
          TX("The Garden House · Lekki, Lagos", "body", 0.1, 0.81, 0.8, 0.04, { align: "center", color: "#3a2f1d", font: "lora", size: 0.015 }),
        ],
      }),
  },
  {
    id: "recipe-pin",
    name: "Recipe Pin",
    category: "Food",
    desc: "Photo-led Pinterest pin with a title card that invites the save.",
    size: "pin",
    build: () =>
      still({
        name: "Recipe Pin",
        size: "pin",
        bg: "#fff7ed",
        layers: [
          BG("dining", { h: 0.66 }),
          R(0.08, 0.56, 0.84, 0.34, "#ffffff", { radius: 0.06 }),
          TX("EASY WEEKNIGHT DINNER", "eyebrow", 0.12, 0.6, 0.76, 0.03, { color: "#c2410c", font: "montserrat", size: 0.013 }),
          TX("15-Minute Garlic Herb Chicken", "heading", 0.12, 0.64, 0.76, 0.14, { color: "#1c1917", size: 0.036, font: "playfair", shadow: false, leading: 1.1 }),
          TX("Save for later · Serves 4", "body", 0.12, 0.8, 0.76, 0.05, { align: "center", color: "#57534e", size: 0.015 }),
        ],
      }),
  },
  {
    id: "title-slide",
    name: "Presentation Title",
    category: "Business",
    desc: "A bold 16:9 title slide with room for a subtitle and presenter.",
    size: "slide",
    build: () =>
      still({
        name: "Presentation Title",
        size: "slide",
        bg: "#0b1220",
        bgGrad: { deg: 120, colors: ["#0b1220", "#312e81"] },
        layers: [
          C(0.62, -0.3, 1.0, "rgba(129,140,248,0.2)"),
          C(0.78, 0.45, 0.4, "rgba(244,114,182,0.45)"),
          TX("2026 STRATEGY REVIEW", "eyebrow", 0.07, 0.24, 0.5, 0.05, { align: "left", color: "#a5b4fc", font: "montserrat", size: 0.026 }),
          TX("Growing with\npurpose", "heading", 0.07, 0.3, 0.7, 0.38, { align: "left", size: 0.14, font: "poppins", shadow: false, leading: 1.05 }),
          R(0.07, 0.74, 0.08, 0.008, "#f472b6"),
          TX("Presented by Amara Okafor", "body", 0.07, 0.78, 0.5, 0.06, { color: "#cbd5e1", size: 0.032 }),
        ],
      }),
  },
  {
    id: "fitness-challenge",
    name: "Fitness Challenge",
    category: "Fitness",
    desc: "Energetic 30-day challenge promo with a bold call to action.",
    size: "ig-portrait",
    build: () =>
      still({
        name: "Fitness Challenge",
        size: "ig-portrait",
        layers: [
          BG("gym"),
          R(0, 0, 1, 1, "rgba(0,0,0,0.5)"),
          TX("30-DAY", "display", 0.06, 0.1, 0.88, 0.16, { font: "oswald", size: 0.11, weight: 700, color: "#ffffff", stroke: null, align: "left", shadow: false }),
          TX("TRANSFORMATION", "display", 0.06, 0.24, 0.88, 0.16, { font: "anton", size: 0.095, color: "#a3e635", stroke: null, align: "left", shadow: false }),
          TX("Daily workouts · Meal plans · Community support", "body", 0.06, 0.45, 0.6, 0.1, { size: 0.024, color: "#e5e5e5" }),
          R(0.06, 0.84, 0.4, 0.07, "#a3e635", { radius: 0.5 }),
          TX("JOIN FREE", "heading", 0.06, 0.84, 0.4, 0.07, { size: 0.022, color: "#111111", font: "montserrat", shadow: false }),
        ],
      }),
  },
  {
    id: "travel-postcard",
    name: "Travel Postcard",
    category: "Social",
    desc: "A white-framed travel snapshot with a handwritten note.",
    size: "ig-post",
    build: () =>
      still({
        name: "Travel Postcard",
        size: "ig-post",
        bg: "#ffffff",
        layers: [
          BG("lake", { x: 0.06, y: 0.06, w: 0.88, h: 0.76, radius: 0.02 }),
          TX("Greetings from the lake", "script", 0.06, 0.83, 0.88, 0.13, { size: 0.07, color: "#1f2937", font: "pacifico", shadow: false }),
        ],
      }),
  },
  {
    id: "online-class",
    name: "Online Class",
    category: "Education",
    desc: "Pastel promo for tutoring, courses and study groups.",
    size: "ig-post",
    build: () =>
      still({
        name: "Online Class",
        size: "ig-post",
        bg: "#fde68a",
        layers: [
          C(0.55, -0.2, 0.7, "#fbbf24"),
          C(-0.15, 0.62, 0.6, "#fca5a5"),
          S("star", 0, 5, { x: 0.74, y: 0.62, w: 0.18, h: 0.18, fill: "#6d4aff", rot: 12 }),
          TX("ONLINE CLASS", "eyebrow", 0.08, 0.14, 0.5, 0.04, { align: "left", color: "#7c2d12", font: "montserrat" }),
          TX("Master\nMathematics", "heading", 0.08, 0.2, 0.84, 0.36, { align: "left", size: 0.1, font: "poppins", color: "#1c1917", shadow: false, leading: 1.05 }),
          TX("Live sessions · Past papers · 1-on-1 support", "body", 0.08, 0.6, 0.6, 0.08, { color: "#7c2d12", size: 0.025 }),
          R(0.08, 0.78, 0.34, 0.08, "#1c1917", { radius: 0.5 }),
          TX("Enrol today", "heading", 0.08, 0.78, 0.34, 0.08, { size: 0.026, font: "montserrat", shadow: false }),
        ],
      }),
  },
];

const stillTemplate = (item) => {
  const { w, h } = sizeOf(item.size);
  return { ...item, kind: "image", ratio: item.size, dims: `${w} × ${h}`, seconds: STILL_SECONDS };
};

export const TEMPLATES = [
  ...STILLS.map(stillTemplate),
  ...VIDEO_AND_CLASSIC.map((item) =>
    item.kind === "image" ? { ...item, build: () => toStill(item.build()) } : item
  ),
  ...EXTRA_STILLS, ...PREMIUM_STILLS, ...CHURCH_STILLS,
  ...EXTRA_VIDEOS, ...PREMIUM_VIDEOS, ...CHURCH_VIDEOS,
];

export const templateById = (id) => TEMPLATES.find((item) => item.id === id);

export const CREATE_PRESETS = [
  { id: "video", label: "Video", ratio: "16:9", hint: "1280 × 720" },
  { id: "reel", label: "Reel / Story", ratio: "9:16", hint: "720 × 1280" },
  { id: "vsquare", label: "Square video", ratio: "1:1", hint: "1080 × 1080" },
].map((item) => ({ ...item, size: ratioById(item.ratio) }));

export const IMAGE_PRESETS = [
  ["ig-post", "Social post"],
  ["ig-story", "Story"],
  ["poster", "Poster"],
  ["yt-thumb", "Thumbnail"],
  ["a4", "A4 flyer"],
  ["card", "Business card"],
].map(([id, label]) => {
  const size = ratioById(id);
  return { id, label, ratio: id, hint: `${size.w} × ${size.h}`, size };
});
