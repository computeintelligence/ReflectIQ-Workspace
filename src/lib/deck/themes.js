import { PHOTOS } from "@/lib/design-kit";

// The looks a presentation can wear. A theme is ink, paper, six accents, two
// typefaces and a piece of artwork drawn as SVG, so it stays sharp at any size
// and is recoloured the moment the accents change.
export const FONTS = [
  "Arial", "Inter", "Poppins", "Montserrat", "Outfit", "Roboto", "Open Sans", "Nunito", "Work Sans", "Source Sans 3",
  "Georgia", "Playfair Display", "Merriweather", "Lora", "Libre Baskerville", "Crimson Text", "DM Serif Display",
  "Roboto Slab", "Times New Roman", "Verdana", "Trebuchet MS", "Impact", "Courier New", "JetBrains Mono",
];

export const fontStack = (name) =>
  /Georgia|Playfair|Merriweather|Lora|Baskerville|Crimson|Serif|Slab|Times/.test(name || "")
    ? `"${name}", Georgia, serif`
    : /Courier|Mono/.test(name || "")
      ? `"${name}", Consolas, monospace`
      : `"${name || "Arial"}", Arial, sans-serif`;

export const COLOR_SCHEMES = [
  { id: "office", name: "Office", accents: ["#4472c4", "#ed7d31", "#a5a5a5", "#ffc000", "#5b9bd5", "#70ad47"] },
  { id: "violet", name: "ReflectIQ", accents: ["#6d4aff", "#ec4899", "#0ea5e9", "#f59e0b", "#10b981", "#ef4444"] },
  { id: "ocean", name: "Ocean", accents: ["#0369a1", "#0ea5e9", "#14b8a6", "#6366f1", "#22d3ee", "#0f766e"] },
  { id: "sunset", name: "Sunset", accents: ["#ea580c", "#dc2626", "#f59e0b", "#db2777", "#9333ea", "#eab308"] },
  { id: "forest", name: "Forest", accents: ["#166534", "#65a30d", "#a16207", "#0f766e", "#84cc16", "#713f12"] },
  { id: "berry", name: "Berry", accents: ["#9d174d", "#c026d3", "#7c3aed", "#e11d48", "#f472b6", "#4c1d95"] },
  { id: "slate", name: "Slate", accents: ["#1f2937", "#4b5563", "#9ca3af", "#374151", "#6b7280", "#d1d5db"] },
  { id: "earth", name: "Earth", accents: ["#92400e", "#b45309", "#d6a45c", "#78716c", "#57534e", "#a8a29e"] },
  { id: "candy", name: "Candy", accents: ["#fb7185", "#38bdf8", "#facc15", "#34d399", "#a78bfa", "#fb923c"] },
  { id: "royal", name: "Royal", accents: ["#1e3a8a", "#b8860b", "#1d4ed8", "#7f1d1d", "#64748b", "#ca8a04"] },
];

const many = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("");
const grad = (id, from, to, angle = [0, 0, 1, 1]) =>
  `<linearGradient id="${id}" x1="${angle[0]}" y1="${angle[1]}" x2="${angle[2]}" y2="${angle[3]}"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
const full = (fill) => `<rect width="1280" height="720" fill="${fill}"/>`;
// A repeatable scatter, so the artwork never shifts between two renders.
const rnd = (i, k = 1) => {
  const v = Math.sin(i * 127.1 * k + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

const ART = {
  mosaic: (t) => many(22, (i) => `<rect x="${i * 60}" width="60" height="30" fill="${t.a[i % 6]}"/><rect x="${i * 60}" y="30" width="60" height="22" fill="${t.a[(i * 5 + 2) % 6]}" opacity="${0.25 + rnd(i) * 0.6}"/>`),
  parchment: (t) => `<defs><radialGradient id="g"><stop offset=".3" stop-color="${t.s}"/><stop offset="1" stop-color="${t.a[0]}" stop-opacity=".45"/></radialGradient></defs>${full("url(#g)")}<path d="M88 176H900" stroke="${t.a[0]}" stroke-width="3"/>`,
  sidebar: (t) => `<rect x="1020" width="260" height="720" fill="${t.a[0]}" opacity=".45"/><circle cx="520" cy="300" r="420" fill="#fff" opacity=".55"/>`,
  stripes: (t) => many(32, (i) => `<rect x="${i * 40}" width="${12 + rnd(i) * 28}" height="720" fill="${t.a[i % 3]}" opacity="${0.08 + rnd(i, 2) * 0.28}"/>`),
  waves: (t) => `<path d="M0 560C300 660 760 640 1280 330V720H0Z" fill="${t.a[0]}"/><path d="M0 610C360 700 820 660 1280 430V720H0Z" fill="#fff" opacity=".25"/><path d="M0 660C360 720 820 700 1280 540V720H0Z" fill="#fff" opacity=".28"/>`,
  dots: (t) => many(300, (i) => `<circle cx="${(i % 25) * 53 + 10}" cy="${Math.floor(i / 25) * 62 + 14}" r="${2 + (Math.floor(i / 25) / 12) * 12}" fill="${t.a[1]}" opacity=".28"/>`),
  corner: (t) => `<path d="M0 0H150L0 470Z" fill="${t.a[0]}"/><path d="M1280 720H420L1280 610Z" fill="${t.a[0]}"/><path d="M1280 720H700L1280 560Z" fill="${t.a[1]}" opacity=".5"/>`,
  petals: (t) => many(14, (i) => `<ellipse cx="${rnd(i) * 1280}" cy="${440 + rnd(i, 2) * 300}" rx="${90 + rnd(i, 3) * 130}" ry="${50 + rnd(i, 4) * 60}" transform="rotate(${rnd(i, 5) * 60 - 30} ${rnd(i) * 1280} 600)" fill="${t.a[i % 3]}" opacity=".16"/>`),
  frost: (t) => `<defs>${grad("g", t.s, t.a[0])}</defs><rect width="1280" height="720" fill="url(#g)" opacity=".35"/>${many(9, (i) => `<path d="M${rnd(i) * 1280} 0L${rnd(i, 2) * 1280} 720L${rnd(i, 3) * 1280} 720Z" fill="#fff" opacity=".28"/>`)}`,
  hex: (t) => many(26, (i) => { const x = rnd(i) * 1280; const y = rnd(i, 2) * 720; const r = 26 + rnd(i, 3) * 58; return `<polygon points="${[0, 1, 2, 3, 4, 5].map((k) => `${x + r * Math.cos((k * Math.PI) / 3)},${y + r * Math.sin((k * Math.PI) / 3)}`).join(" ")}" fill="none" stroke="${t.a[i % 4]}" stroke-width="2" opacity="${0.25 + rnd(i, 4) * 0.5}"/>`; }),
  chalk: (t) => many(40, (i) => `<path d="M${rnd(i) * 1280} ${rnd(i, 2) * 720}q40 -30 80 0t80 0" fill="none" stroke="${t.a[1]}" stroke-width="2" opacity=".18"/>`),
  cubes: (t) => many(9, (i) => { const x = 850 + rnd(i) * 360; const y = 390 + rnd(i, 2) * 250; const c = t.a[i % 6]; return `<g transform="translate(${x} ${y})"><path d="M0 0l60 -32l60 32l-60 32z" fill="${c}"/><path d="M0 0v66l60 32v-66z" fill="${c}" opacity=".75"/><path d="M120 0v66l-60 32v-66z" fill="${c}" opacity=".5"/></g>`; }),
  galaxy: (t) => `<defs><radialGradient id="g" cx=".7" cy=".3"><stop offset="0" stop-color="${t.a[0]}"/><stop offset=".45" stop-color="${t.a[1]}" stop-opacity=".55"/><stop offset="1" stop-color="${t.s}"/></radialGradient></defs>${full("url(#g)")}${many(130, (i) => `<circle cx="${rnd(i) * 1280}" cy="${rnd(i, 2) * 720}" r="${rnd(i, 3) * 2.6}" fill="#fff" opacity="${0.3 + rnd(i, 4) * 0.7}"/>`)}`,
  bubbles: (t) => many(28, (i) => `<circle cx="${rnd(i) * 1280}" cy="${rnd(i, 2) * 720}" r="${14 + rnd(i, 3) * 70}" fill="${t.a[i % 3]}" opacity="${0.1 + rnd(i, 4) * 0.16}"/>`),
  dusk: (t) => `<defs>${grad("g", t.a[0], t.s, [0, 1, 0, 0])}</defs>${full("url(#g)")}<circle cx="1010" cy="380" r="110" fill="${t.a[1]}" opacity=".85"/><path d="M0 610L220 470L420 600L690 450L930 620L1110 520L1280 610V720H0Z" fill="${t.i}" opacity=".75"/>`,
  clouds: (t) => `<circle cx="1040" cy="150" r="90" fill="${t.a[1]}" opacity=".8"/>${many(7, (i) => `<g transform="translate(${i * 200 - 40} ${590 + rnd(i) * 60}) scale(${1 + rnd(i, 2)})" fill="${i % 2 ? t.a[0] : "#fff"}" opacity=".85"><circle r="60"/><circle cx="60" cy="-18" r="70"/><circle cx="126" r="56"/></g>`)}`,
  circuit: (t) => many(22, (i) => { const y = 20 + i * 33; const x = rnd(i) * 900; return `<path d="M0 ${y}H${x}l30 -24H${x + 240}" fill="none" stroke="${t.a[1]}" stroke-width="2" opacity=".35"/><circle cx="${x + 246}" cy="${y - 24}" r="6" fill="${t.a[2]}" opacity=".6"/>`; }),
  frame: (t) => `<rect x="26" y="26" width="1228" height="668" fill="none" stroke="${t.a[0]}" stroke-width="3"/><rect x="38" y="38" width="1204" height="644" fill="none" stroke="${t.a[1]}" stroke-width="1"/>`,
  prism: (t) => `<defs>${grad("g", t.a[0], t.a[2])}${grad("h", t.a[1], t.a[3])}</defs><path d="M820 120L1080 40L1220 210L960 300Z" fill="url(#g)"/><path d="M960 300L1220 210V500L960 600Z" fill="url(#h)"/><path d="M820 120L960 300V600L820 420Z" fill="${t.a[4]}"/>`,
  rays: (t) => many(18, (i) => `<path d="M1280 0L${-400 + i * 120} 720H${-340 + i * 120}Z" fill="${t.a[i % 4]}" opacity=".16"/>`),
  splash: (t) => many(20, (i) => `<circle cx="${i % 2 ? 1080 + rnd(i) * 220 : rnd(i) * 160}" cy="${rnd(i, 2) * 720}" r="${20 + rnd(i, 3) * 90}" fill="${t.a[i % 3]}"/>`),
  blush: (t) => `<defs>${grad("g", t.a[0], t.a[1])}</defs>${full("url(#g)")}<path d="M0 720V470L520 0H760L160 720Z" fill="#fff" opacity=".08"/><path d="M520 720L1280 190V460L900 720Z" fill="#fff" opacity=".08"/>`,
  deep: (t) => `<defs>${grad("g", t.a[0], t.s)}</defs>${full(t.s)}<path d="M1280 0C860 60 980 330 640 380S330 600 0 560V720H1280Z" fill="url(#g)" opacity=".75"/><path d="M1280 160C980 220 1060 430 800 500S520 690 300 720H1280Z" fill="${t.a[1]}" opacity=".4"/>`,
  slant: (t) => `<path d="M0 0H330L90 720H0Z" fill="${t.a[0]}"/><path d="M345 0H365L125 720H105Z" fill="${t.a[1]}"/><path d="M1280 720H1080L1280 420Z" fill="${t.a[0]}" opacity=".6"/>`,
  confetti: (t) => many(80, (i) => `<rect x="${rnd(i) * 1280}" y="${rnd(i, 2) * 720}" width="${6 + rnd(i, 3) * 16}" height="8" rx="3" transform="rotate(${rnd(i, 4) * 180} ${rnd(i) * 1280} ${rnd(i, 2) * 720})" fill="${t.a[i % 6]}" opacity=".85"/>`),
  band: (t) => `<rect width="1280" height="14" fill="${t.a[0]}"/><rect y="706" width="1280" height="14" fill="${t.a[1]}"/>`,
  grid: (t) => `${many(33, (i) => `<path d="M${i * 40} 0V720" stroke="${t.a[0]}" opacity=".13"/>`)}${many(19, (i) => `<path d="M0 ${i * 40}H1280" stroke="${t.a[0]}" opacity=".13"/>`)}`,
  brush: (t) => `<path d="M-20 540C220 420 420 660 700 560S1100 470 1300 580V740H-20Z" fill="${t.a[1]}" opacity=".85"/><path d="M700 -20C760 120 980 60 1300 170V-20Z" fill="${t.a[0]}"/>`,
};

const photoArt = (id, wash) => ({ photo: PHOTOS.find((p) => p.id === id)?.url, wash });

const T = (id, name, art, surface, ink, accents, head = "Arial", body = head, extra = {}) => ({ id, name, art, surface, ink, accents, head, body, ...extra });
const O = COLOR_SCHEMES[0].accents;

export const THEMES = [
  T("mosaic", "Mosaic", "mosaic", "#ffffff", "#1a237e", ["#1d4ed8", "#dc2626", "#facc15", "#16a34a", "#f97316", "#7c3aed"], "Georgia"),
  T("parchment", "Parchment", "parchment", "#f6ecd2", "#6b4a1b", ["#b08d4c", "#8a5a2b", "#c8a25a", "#6f7d4a", "#a0522d", "#d2b48c"], "Georgia"),
  T("harbour", "Harbour", "sidebar", "#dbe5ef", "#1e2f4a", ["#6f8db3", "#ed7d31", "#a5a5a5", "#4b6f9c", "#5b9bd5", "#70ad47"], "Playfair Display", "Open Sans"),
  T("meadow", "Meadow", "stripes", "#a9d25b", "#1f3d0c", ["#4d7c0f", "#84cc16", "#365314", "#a16207", "#0f766e", "#eab308"], "Trebuchet MS"),
  T("linen", "Linen", "stripes", "#fbe9d2", "#5b3414", ["#d8a46b", "#c2703d", "#eab676", "#8c5a3c", "#b45309", "#a8a29e"], "Georgia"),
  T("crest", "Crest", "waves", "#ffffff", "#111827", ["#3f78b9", "#70a1d7", "#a5a5a5", "#ffc000", "#5b9bd5", "#70ad47"]),
  T("festival", "Festival", "rays", "#fff3d6", "#4a1d08", ["#ea580c", "#65a30d", "#dc2626", "#f59e0b", "#0f766e", "#9333ea"], "Georgia"),
  T("signal", "Signal", "dots", "#1f6fb5", "#ffffff", ["#bfe0ff", "#7cc4ff", "#ffd166", "#9be7c4", "#ff9f80", "#c9b6ff"], "Georgia"),
  T("corner", "Corner", "corner", "#ffffff", "#111827", ["#3f78b9", "#7ab0e0", "#ed7d31", "#a5a5a5", "#ffc000", "#70ad47"]),
  T("pebble", "Pebble", "petals", "#ffffff", "#4b5563", ["#9ca3af", "#d1d5db", "#6b7280", "#ed7d31", "#5b9bd5", "#70ad47"], "Lora"),
  T("glacier", "Glacier", "frost", "#e6eef7", "#23374f", ["#7ea4cf", "#a9c4de", "#4b6f9c", "#64748b", "#14b8a6", "#c084fc"], "Lora"),
  T("bridge", "Bridge", photoArt("mountain-night", "rgba(18,14,28,.62)"), "#15111f", "#ffffff", ["#f0a35e", "#e5737f", "#8fb8de", "#c9b6e4", "#ffd166", "#7bd389"]),
  T("chalkboard", "Chalkboard", "chalk", "#1f6b4f", "#ffffff", ["#ffe08a", "#bfeecf", "#ffb4a2", "#a5d8ff", "#e9d5ff", "#fcd34d"], "Lora"),
  T("frosted", "Frosted", "frame", "#e2f0f6", "#2f4b63", ["#7f9cb8", "#a8c5da", "#4b6f9c", "#0ea5e9", "#6d83b9", "#94a3b8"], "Crimson Text"),
  T("bloom", "Bloom", "petals", "#fdf7fb", "#43324a", ["#c026d3", "#db2777", "#8b5cf6", "#f59e0b", "#0ea5e9", "#10b981"]),
  T("molecule", "Molecule", "hex", "#1b0f3b", "#ffffff", ["#a78bfa", "#ec4899", "#38bdf8", "#f0abfc", "#facc15", "#34d399"]),
  T("blocks", "Blocks", "cubes", "#ffffff", "#312e55", ["#7c3aed", "#ec4899", "#22c55e", "#38bdf8", "#f59e0b", "#6366f1"]),
  T("cosmos", "Cosmos", "galaxy", "#070a2b", "#ffffff", ["#7c5cff", "#2563eb", "#22d3ee", "#f472b6", "#fbbf24", "#34d399"]),
  T("lilac", "Lilac", "bubbles", "#efeafc", "#4b3f9c", ["#8b7be0", "#b9a9f5", "#6d4aff", "#ec4899", "#38bdf8", "#f59e0b"], "Lora"),
  T("dusk", "Dusk", "dusk", "#f7b267", "#3b1323", ["#f4845f", "#fff1c1", "#7a3b5d", "#c44536", "#2a9d8f", "#e9c46a"], "Montserrat"),
  T("daydream", "Daydream", "clouds", "#c7d2fe", "#1f2454", ["#818cf8", "#fb7185", "#38bdf8", "#facc15", "#34d399", "#f472b6"], "Nunito"),
  T("circuit", "Circuit", "circuit", "#0b4a7e", "#ffffff", ["#7dd3fc", "#38bdf8", "#a7f3d0", "#fde68a", "#fca5a5", "#c4b5fd"], "Lora"),
  T("atelier", "Atelier", "frame", "#c9ab7d", "#2d2013", ["#5c4423", "#8a6b3f", "#f3e2c3", "#6f4e37", "#a16207", "#7c6f64"], "Crimson Text"),
  T("prism", "Prism", "prism", "#122a63", "#ffffff", ["#34d399", "#3b82f6", "#0ea5e9", "#8b5cf6", "#14b8a6", "#f59e0b"], "Montserrat"),
  T("sunbeam", "Sunbeam", "rays", "#eef6ff", "#2563a8", ["#fbbf24", "#93c5fd", "#fde68a", "#a7f3d0", "#f9a8d4", "#60a5fa"], "Lora"),
  T("splash", "Splash", "splash", "#ffffff", "#111111", ["#ec4899", "#111111", "#f9a8d4", "#db2777", "#8b5cf6", "#f59e0b"], "Poppins"),
  T("blush", "Blush", "blush", "#a83c5a", "#ffffff", ["#9f3f63", "#d17a7f", "#ffd6c9", "#f6bd60", "#84a59d", "#f7ede2"], "Montserrat"),
  T("abyss", "Abyss", "deep", "#04303d", "#ffffff", ["#0f7c8a", "#0ea5a5", "#7ee7dc", "#f4d35e", "#ee964b", "#84d2f6"], "Outfit"),
  T("studio", "Studio", "slant", "#ffffff", "#17132b", ["#8b7bd8", "#111827", "#ec4899", "#38bdf8", "#f59e0b", "#10b981"], "Outfit"),
  T("confetti", "Confetti", "confetti", "#17191f", "#ffffff", ["#fb7185", "#38bdf8", "#facc15", "#34d399", "#a78bfa", "#fb923c"], "Poppins"),
  T("boardroom", "Boardroom", photoArt("city", "rgba(9,18,34,.7)"), "#0b1424", "#ffffff", ["#5fb0f5", "#ffc857", "#8bd3a8", "#f28b82", "#c5b4f7", "#9fb3c8"]),
  T("graphite", "Graphite", "band", "#2b3442", "#f3f5f8", ["#ff9f68", "#8fa3bf", "#ffd479", "#7fd1ae", "#f28b9b", "#a9b8ff"], "Georgia", "Open Sans"),
  T("brush", "Brush", "brush", "#f7f4ef", "#1c1917", ["#1c1917", "#dc4a3d", "#d6a45c", "#3f6212", "#0f766e", "#7c2d12"], "DM Serif Display", "Work Sans"),
  T("rosewater", "Rosewater", "bubbles", "#ffe6ec", "#b0305c", ["#f472b6", "#fb7185", "#fbcfe8", "#a78bfa", "#38bdf8", "#f59e0b"], "Lora"),
  T("summit", "Summit", photoArt("summit", "rgba(30,24,18,.42)"), "#3f3a33", "#fffaf0", ["#f0c987", "#d98f5b", "#a7c4a0", "#8fb8de", "#e8dcc4", "#c97b63"], "Lora"),
  T("blueprint", "Blueprint", "grid", "#fbfcff", "#172554", ["#1d4ed8", "#0ea5e9", "#6366f1", "#f59e0b", "#10b981", "#ef4444"], "Work Sans"),
  T("blank", "Office", "", "#ffffff", "#000000", O),
];

export const BLANK_THEME = THEMES[THEMES.length - 1];

export function themeBackground(theme) {
  const art = theme.art;
  if (art?.photo) return `linear-gradient(${art.wash}, ${art.wash}), url("${art.photo}")`;
  const draw = ART[art];
  if (!draw) return "none";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720" preserveAspectRatio="none">${draw({ a: theme.accents, s: theme.surface, i: theme.ink })}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, "%27").replace(/\(/g, "%28").replace(/\)/g, "%29")}")`;
}

// "a1"…"a6", "ink" and "paper" follow the theme; anything else is a real colour.
export function colorOf(value, theme) {
  if (!value || value === "none") return "transparent";
  if (value === "ink") return theme.ink;
  if (value === "paper") return theme.surface;
  const accent = /^a([1-6])$/.exec(value);
  if (accent) return theme.accents[accent[1] - 1];
  return /^(#[0-9a-f]{3,8}|rgba?\([\d.,\s%]+\)|transparent)$/i.test(value) ? value : "transparent";
}
