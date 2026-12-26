// Timed templates built from shapes and type only: each scene brings its own
// backdrop, and entrances and text animations do the motion.

import { dot, grad, rect, shape, text, video } from "@/lib/design-templates/helpers";

const white = "#ffffff";
const big = (content, y, h, size, style = {}, extra = {}) =>
  text(content, 0.07, y, 0.86, h, size, { font: "anton", weight: 400, color: white, anim: "rise", ...style }, extra);
const line = (content, y, h, size, style = {}, extra = {}) => text(content, 0.08, y, 0.84, h, size, { color: white, ...style }, { at: 0.4, ...extra });
const zoom = { type: "zoomin", dur: 0.6 };
const wipe = { type: "wipe", dur: 0.7 };

export const EXTRA_VIDEOS = [
  video({
    id: "v-sale-reel",
    name: "Mega Sale Reel",
    desc: "Three punchy vertical scenes: hook, discount, shop now.",
    ratio: "9:16",
    scenes: [
      { dur: 3, bg: ["#ff3d71", "#7c1d6f"], layers: () => [shape("burst", 0.15, 0.27, 0.7, 0.4, "#ffd60a", { tin: zoom }), big("BIG\nSALE", 0.36, 0.22, 0.085, { color: "#111114", anim: "pop" })] },
      { dur: 3, bg: ["#111114", "#2b2b35"], enter: "slide", layers: () => [rect(0, 0.3, 1, 0.34, "#ffd60a", { tin: wipe }), big("50% OFF", 0.4, 0.14, 0.1, { color: "#111114" }), line("Everything, this weekend", 0.72, 0.06, 0.026)] },
      { dur: 3, bg: ["#7c3aed", "#1e1b4b"], enter: "slideup", layers: () => [big("SHOP NOW", 0.34, 0.12, 0.075), rect(0.2, 0.56, 0.6, 0.08, white, { radius: 0.5, at: 0.6, tin: zoom }), line("yourstore.example", 0.573, 0.055, 0.024, { color: "#111114" }, { at: 0.8 })] },
    ],
  }),
  video({
    id: "v-podcast-intro",
    name: "Channel Intro",
    desc: "A short animated opener with ring reveal and title.",
    ratio: "16:9",
    scenes: [
      { dur: 2.5, bg: ["#020617", "#1e1b4b"], layers: () => [dot(0.35, 0.23, 0.3, "rgba(0,0,0,0)", { stroke: "#22d3ee", strokeW: 0.012, tin: { type: "spin", dur: 0.9 } }), big("▶", 0.38, 0.24, 0.18, { color: "#22d3ee", anim: "pop" }, { at: 0.5 })] },
      { dur: 3.5, bg: ["#0f172a", "#312e81"], layers: () => [big("MAKER STORIES", 0.3, 0.24, 0.16), rect(0.35, 0.6, 0.3, 0.012, "#f472b6", { at: 0.5, tin: wipe }), line("A show about people who build", 0.66, 0.1, 0.048, { weight: 400 }, { at: 0.8 })] },
    ],
  }),
  video({
    id: "v-product-promo",
    name: "App Promo",
    desc: "Landscape promo with three feature beats and a call to action.",
    ratio: "16:9",
    scenes: [
      { dur: 3, bg: ["#4f46e5", "#0ea5e9"], layers: () => [dot(0.68, -0.15, 0.45, "rgba(255,255,255,0.14)", { tin: zoom }), big("MEET FLOWLY", 0.28, 0.24, 0.17), line("Your week, organised in minutes", 0.6, 0.1, 0.05, { weight: 400 })] },
      {
        dur: 4,
        bg: ["#0f172a", "#1e293b"],
        enter: "slide",
        layers: () => [
          line("Plan. Track. Ship.", 0.14, 0.14, 0.085, { weight: 800 }, { at: 0 }),
          ...["#22d3ee", "#a3e635", "#f472b6"].flatMap((c, i) => [
            rect(0.09 + i * 0.29, 0.42, 0.24, 0.36, c, { radius: 0.1, at: 0.4 + i * 0.5, tin: { type: "slideup", dur: 0.5 } }),
            text(["Boards", "Timers", "Reports"][i], 0.09 + i * 0.29, 0.54, 0.24, 0.12, 0.055, { color: "#0f172a", weight: 800 }, { at: 0.6 + i * 0.5 }),
          ]),
        ],
      },
      { dur: 3, bg: ["#7c3aed", "#db2777"], enter: "zoomin", layers: () => [big("TRY IT FREE", 0.32, 0.24, 0.16, { anim: "pop" }), line("flowly.example", 0.64, 0.1, 0.05)] },
    ],
  }),
  video({
    id: "v-tips-slideshow",
    name: "3 Tips Slideshow",
    desc: "Square slideshow: cover plus three timed tip cards.",
    ratio: "1:1",
    scenes: [
      { dur: 3, bg: ["#fde68a", "#fca5a5"], layers: () => [big("3 TIPS\nTO FOCUS", 0.27, 0.34, 0.12, { color: "#1c1917", leading: 1.1 }), line("Swipe through your day", 0.7, 0.07, 0.035, { color: "#7c2d12" })] },
      ...[
        ["01", "Silence your phone for 25 minutes.", ["#1e3a8a", "#312e81"]],
        ["02", "Write tomorrow's top task tonight.", ["#065f46", "#064e3b"]],
        ["03", "Stand up and breathe between blocks.", ["#9f1239", "#4c0519"]],
      ].map(([number, tip, bg]) => ({
        dur: 3,
        bg,
        enter: "slide",
        layers: () => [dot(0.35, 0.12, 0.3, "rgba(255,255,255,0.16)", { tin: zoom }), big(number, 0.19, 0.16, 0.11), line(tip, 0.52, 0.28, 0.07, { weight: 800, anim: "rise" })],
      })),
    ],
  }),
  video({
    id: "v-event-countdown",
    name: "Event Countdown",
    desc: "3 – 2 – 1 countdown that lands on your event details.",
    ratio: "9:16",
    scenes: [
      ...[
        ["3", "#f59e0b"],
        ["2", "#ef4444"],
        ["1", "#8b5cf6"],
      ].map(([number, colour]) => ({
        dur: 1.2,
        bg: ["#0b0b12", "#17172a"],
        layers: () => [dot(0.15, 0.3, 0.7, colour, { tin: { type: "zoomout", dur: 0.4 } }), big(number, 0.38, 0.24, 0.2, { anim: "pop" })],
      })),
      { dur: 4, bg: ["#4c1d95", "#be185d"], enter: "zoomin", layers: () => [big("SUMMER\nFEST", 0.25, 0.28, 0.11, { leading: 1.05 }), line("Saturday 22 August", 0.6, 0.06, 0.032), line("City Park · Gates 4 PM", 0.68, 0.06, 0.026, { weight: 400 }, { at: 0.9 })] },
    ],
  }),
  video({
    id: "v-quote-story",
    name: "Animated Quote Story",
    desc: "A typewriter quote over drifting soft shapes.",
    ratio: "9:16",
    effect: "grain",
    scenes: [
      {
        dur: 8,
        bg: ["#f5efe6", "#e7d8c4"],
        layers: () => [
          dot(-0.2, 0.08, 0.7, "#e9b89f", { tin: { type: "slide", dur: 1.2 } }),
          dot(0.55, 0.68, 0.7, "#b7c4a8", { tin: { type: "slideup", dur: 1.2 } }),
          text("Small steps taken daily become the road.", 0.1, 0.34, 0.8, 0.3, 0.046, { font: "playfair", weight: 700, color: "#3b2f27", anim: "type", leading: 1.35 }, { at: 0.5 }),
          line("— YOUR NAME", 0.7, 0.05, 0.02, { color: "#7c5c47", track: 0.25 }, { at: 5 }),
        ],
      },
    ],
  }),
  video({
    id: "v-lower-intro",
    name: "Speaker Intro",
    desc: "Introduce a guest with a wiping name plate.",
    ratio: "16:9",
    effect: "vignette",
    scenes: [
      {
        dur: 6,
        bg: ["#134e4a", "#0f172a"],
        layers: () => [
          dot(0.62, 0.12, 0.3, "#2dd4bf", { tin: zoom }),
          rect(0.06, 0.62, 0.5, 0.14, white, { at: 0.6, tin: wipe }),
          rect(0.06, 0.76, 0.36, 0.085, "#2dd4bf", { at: 1, tin: wipe }),
          text("Dr. Nadia Bello", 0.08, 0.635, 0.46, 0.11, 0.07, { color: "#0f172a", weight: 800, align: "left" }, { at: 1.1 }),
          text("Climate researcher", 0.08, 0.77, 0.32, 0.065, 0.035, { color: "#0f172a", align: "left" }, { at: 1.4 }),
        ],
      },
    ],
  }),
  video({
    id: "v-year-recap",
    name: "Year in Review",
    desc: "Slideshow of big numbers for a year-end recap.",
    ratio: "16:9",
    scenes: [
      { dur: 3, bg: ["#111827", "#1f2937"], layers: () => [big("OUR YEAR", 0.3, 0.26, 0.2), line("2026 in four numbers", 0.64, 0.1, 0.05, { color: "#fbbf24" })] },
      ...[
        ["120", "projects shipped", ["#1d4ed8", "#1e3a8a"]],
        ["34", "new teammates", ["#047857", "#064e3b"]],
        ["9", "countries reached", ["#b45309", "#7c2d12"]],
      ].map(([value, label, bg]) => ({
        dur: 2.5,
        bg,
        enter: "wipe",
        layers: () => [big(value, 0.2, 0.42, 0.36, { anim: "pop" }), line(label, 0.68, 0.12, 0.065)],
      })),
      { dur: 3, bg: ["#7c3aed", "#db2777"], enter: "zoomin", layers: () => [grad(0.3, 0.68, 0.4, 0.012, ["#fde047", "#ffffff"], 90, { tin: wipe }), big("THANK YOU", 0.34, 0.26, 0.17)] },
    ],
  }),
];
