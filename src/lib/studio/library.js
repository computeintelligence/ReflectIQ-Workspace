// What the studio offers on the shelf: stock photos, footage and music, type
// presets, shapes, effects and transitions. Every item is real media or a
// recipe the renderer understands.

const ph = (id, w = 1600) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;
const clip = (file) => `https://cdn.img.ly/assets/demo/v3/ly.img.video/videos/${file}.mp4`;
const clipThumb = (file) => `https://cdn.img.ly/assets/demo/v3/ly.img.video/thumbnails/${file}.jpg`;
const song = (n) => `https://www.soundhelix.com/examples/mp3/SoundHelix-Song-${n}.mp3`;

export const thumbOf = (url, w = 420) => String(url || "").replace("w=1600", `w=${w}`);

const photo = (id, label, tags, key) => ({
  id: `ph-${key}`,
  type: "image",
  label: `${label}.jpg`,
  name: label,
  src: ph(id),
  thumb: ph(id, 420),
  tags,
});

export const PHOTOS = [
  photo("1517836357463-d25dfeac3438", "Gym training", "fitness workout gym sport training", "gym"),
  photo("1552674605-db6ffd4facb5", "Trail runner", "running sport athlete outdoor race", "runner"),
  photo("1571019613454-1cb2f99b2d8b", "Fitness class", "fitness yoga class health sport", "fitclass"),
  photo("1461896836934-ffe607ba8211", "Track and field", "track sport athlete stadium race", "track"),
  photo("1498050108023-c5249f4df085", "Code on laptop", "tech laptop code work startup", "code"),
  photo("1522202176988-66273c2fd55f", "Team meeting", "team business office meeting people", "team"),
  photo("1469474968028-56623f02e42e", "Sunrise valley", "nature sunrise landscape travel", "valley"),
  photo("1476514525535-07fb3b4ae5f1", "Travel lake", "travel adventure lake mountain", "lake"),
  photo("1501785888041-af3ef285b470", "Alpine lake", "nature mountain lake landscape", "alpine"),
  photo("1414235077428-338989a2e8c0", "Fine dining", "food restaurant dinner chef", "dining"),
  photo("1523275335684-37898b6baf30", "Product watch", "product watch luxury shop", "watch"),
  photo("1505740420928-5e560c06d30e", "Headphones", "product music audio headphones tech", "phones"),
  photo("1542291026-7eec264c27ff", "Red sneaker", "product shoes sneaker sale fashion", "sneaker"),
  photo("1511671782779-c97d3d27a1d4", "Music studio", "music studio podcast recording", "studio"),
  photo("1492684223066-81342ee5ff30", "Party lights", "party event celebration night", "party"),
  photo("1530103862676-de8c9debad1d", "Celebration", "birthday celebration party confetti", "celebrate"),
  photo("1556761175-5973dc0f32e7", "Co-working", "team office startup work", "cowork"),
  photo("1560472354-b33ff0c44a43", "Modern home", "home real estate house property", "home"),
  photo("1600585154340-be6161a56a0c", "Villa exterior", "home real estate house property luxury", "villa"),
  photo("1540575467063-178a50c2df87", "Conference stage", "event conference speaker webinar", "stage"),
  photo("1488646953014-85cb44e25828", "City travel", "travel city street trip", "citytrip"),
  photo("1558618666-fcd25c85cd64", "Studio lights", "abstract lights colour creative", "lights"),
  photo("1519681393784-d120267933ba", "Mountain night", "night stars mountain sky", "night"),
  photo("1470071459604-3b5ec3a7fe05", "Foggy forest", "forest fog nature calm quote", "forest"),
  photo("1507525428034-b723cf961d3e", "Quiet shore", "beach shore sea calm travel", "shore"),
  photo("1506905925346-21bda4d32df4", "Summit", "mountain summit climb adventure", "summit"),
  photo("1483058712412-4245e9b90334", "Modern desk", "desk work office laptop", "desk"),
  photo("1519389950473-47ba0277781c", "Team at work", "team tech startup work", "teamwork"),
];

const SURF = "pexels-drone-footage-of-a-surfer-barrelling-a-wave-12715991";
const PADDLE = "pexels-kampus-production-8154913";
const WAVES = "pexels-taryn-elliott-7108793";
const BEACH_WALK = "pexels-taryn-elliott-7108801";
const BOARD = "pexels-taryn-elliott-8713109";
const SHORE = "pexels-taryn-elliott-8713114";
const LAPTOP = "pexels-tony-schnagl-5528015";

const video = (key, file, label, tags) => ({
  id: `vd-${key}`,
  type: "video",
  label: `${label}.mp4`,
  name: label,
  src: clip(file),
  thumb: clipThumb(file),
  tags,
});

export const VIDEOS = [
  video("ocean", SURF, "Ocean drone", "ocean surf sport wave sea beach drone"),
  video("paddle", PADDLE, "Paddle out", "paddle surf sport sea beach water"),
  video("waves", WAVES, "Breaking waves", "waves ocean sea beach water"),
  video("walk", BEACH_WALK, "Beach walk", "beach walk travel summer relax"),
  video("board", BOARD, "Board carry", "surf board sport beach summer"),
  video("shore", SHORE, "Shoreline", "shore beach calm sea travel"),
  video("typing", LAPTOP, "Writing", "laptop work typing office tech"),
];

export const AUDIO = [
  { id: "au-1", type: "audio", label: "Upbeat Drive.mp3", name: "Upbeat Drive", src: song(1), mood: "Energetic" },
  { id: "au-2", type: "audio", label: "Sunny Side.mp3", name: "Sunny Side", src: song(2), mood: "Happy" },
  { id: "au-3", type: "audio", label: "Night Signal.mp3", name: "Night Signal", src: song(3), mood: "Cinematic" },
  { id: "au-8", type: "audio", label: "Slow Horizon.mp3", name: "Slow Horizon", src: song(8), mood: "Calm" },
  { id: "au-9", type: "audio", label: "City Pulse.mp3", name: "City Pulse", src: song(9), mood: "Modern" },
  { id: "au-10", type: "audio", label: "Golden Hour.mp3", name: "Golden Hour", src: song(10), mood: "Warm" },
];

export const FONTS = {
  sans: { label: "Modern sans", css: "Inter, 'Helvetica Neue', Arial, sans-serif" },
  serif: { label: "Editorial serif", css: "Georgia, 'Times New Roman', serif" },
  display: { label: "Poster display", css: "Impact, 'Arial Narrow Bold', 'Haettenschweiler', sans-serif" },
  rounded: { label: "Friendly rounded", css: "'Trebuchet MS', 'Segoe UI', sans-serif" },
  mono: { label: "Typewriter", css: "'Courier New', ui-monospace, monospace" },
  script: { label: "Handwritten", css: "'Brush Script MT', 'Segoe Script', cursive" },
  // Web fonts, loaded on demand by lib/studio/fonts.js.
  montserrat: { label: "Montserrat", css: "'Montserrat', Inter, Arial, sans-serif", web: "Montserrat:wght@400;600;800" },
  poppins: { label: "Poppins", css: "'Poppins', Inter, Arial, sans-serif", web: "Poppins:wght@400;600;800" },
  oswald: { label: "Oswald (condensed)", css: "'Oswald', Impact, sans-serif", web: "Oswald:wght@400;600;700" },
  bebas: { label: "Bebas Neue", css: "'Bebas Neue', Impact, sans-serif", web: "Bebas+Neue" },
  playfair: { label: "Playfair Display", css: "'Playfair Display', Georgia, serif", web: "Playfair+Display:ital,wght@0,400;0,700;0,800;1,400" },
  lora: { label: "Lora (book serif)", css: "'Lora', Georgia, serif", web: "Lora:ital,wght@0,400;0,700;1,400" },
  pacifico: { label: "Pacifico", css: "'Pacifico', 'Brush Script MT', cursive", web: "Pacifico" },
  dancing: { label: "Dancing Script", css: "'Dancing Script', 'Brush Script MT', cursive", web: "Dancing+Script:wght@400;700" },
  lobster: { label: "Lobster", css: "'Lobster', 'Brush Script MT', cursive", web: "Lobster" },
  anton: { label: "Anton (bold poster)", css: "'Anton', Impact, sans-serif", web: "Anton" },
};

// Sizes are fractions of the canvas height so text scales with the canvas.
export const TEXT_PRESETS = [
  {
    id: "heading",
    label: "Add a heading",
    sample: "Your Big Heading",
    h: 0.2,
    style: { font: "sans", size: 0.09, weight: 800, color: "#ffffff", align: "center", shadow: true },
  },
  {
    id: "subheading",
    label: "Add a subheading",
    sample: "A short supporting line",
    h: 0.12,
    style: { font: "sans", size: 0.045, weight: 600, color: "#ffffff", align: "center", shadow: true },
  },
  {
    id: "caption",
    label: "Caption",
    sample: "Come on superman say it stupid line",
    h: 0.1,
    y: 0.82,
    style: { font: "sans", size: 0.04, weight: 500, color: "#ffffff", align: "center", bg: "rgba(20,20,22,0.72)", radius: 0.3 },
  },
  {
    id: "display",
    label: "Poster display",
    sample: "BIG SALE",
    h: 0.24,
    style: { font: "display", size: 0.16, weight: 400, color: "#ffe14d", align: "center", upper: true, stroke: "#111111", strokeW: 0.012 },
  },
  {
    id: "lower",
    label: "Lower third",
    sample: "Amara Okafor · Founder",
    h: 0.09,
    y: 0.78,
    x: 0.06,
    w: 0.6,
    style: { font: "sans", size: 0.04, weight: 700, color: "#111111", align: "left", bg: "#ffffff", radius: 0.12 },
  },
  {
    id: "quote",
    label: "Pull quote",
    sample: "“Make something people love.”",
    h: 0.3,
    style: { font: "serif", size: 0.07, weight: 400, color: "#ffffff", align: "center", italic: true },
  },
  {
    id: "eyebrow",
    label: "Eyebrow label",
    sample: "NEW COLLECTION",
    h: 0.06,
    style: { font: "sans", size: 0.026, weight: 700, color: "#ffffff", align: "center", upper: true, track: 0.3 },
  },
  {
    id: "script",
    label: "Handwritten",
    sample: "with love",
    h: 0.16,
    style: { font: "script", size: 0.1, weight: 400, color: "#ffffff", align: "center", shadow: true },
  },
  {
    id: "body",
    label: "Body text",
    sample: "Add a few lines of supporting copy here.",
    h: 0.14,
    style: { font: "sans", size: 0.03, weight: 400, color: "#ffffff", align: "left", leading: 1.4 },
  },
  {
    id: "mono",
    label: "Typewriter",
    sample: "> episode 01 — the beginning",
    h: 0.08,
    style: { font: "mono", size: 0.035, weight: 700, color: "#7CFFB2", align: "left", bg: "rgba(0,0,0,0.65)", radius: 0.1 },
  },
];

export const SHAPES = [
  { id: "rect", label: "Rectangle", shape: "rect", w: 0.5, h: 0.3, fill: "#6d4aff" },
  { id: "round", label: "Rounded card", shape: "rect", w: 0.5, h: 0.3, fill: "#ffffff", radius: 0.12 },
  { id: "circle", label: "Circle", shape: "ellipse", w: 0.3, h: 0.3, fill: "#ff4d6d", square: true },
  { id: "pill", label: "Button pill", shape: "rect", w: 0.34, h: 0.09, fill: "#111111", radius: 0.5 },
  { id: "bar", label: "Accent bar", shape: "rect", w: 0.3, h: 0.01, fill: "#ffd60a" },
  { id: "scrim", label: "Dark fade", shape: "rect", w: 1, h: 0.6, y: 0.4, grad: ["rgba(0,0,0,0)", "rgba(0,0,0,0.8)"] },
  { id: "tint", label: "Colour wash", shape: "rect", w: 1, h: 1, fill: "rgba(109,74,255,0.35)" },
  { id: "frame", label: "Outline frame", shape: "rect", w: 0.86, h: 0.86, fill: "rgba(0,0,0,0)", stroke: "#ffffff", strokeW: 0.006 },
];

// Extra shapes for still designs; `square` keeps them true to their proportions.
export const STILL_SHAPES = [
  { id: "ring", label: "Ring", shape: "ellipse", w: 0.3, h: 0.3, fill: "rgba(0,0,0,0)", stroke: "#111111", strokeW: 0.008, square: true },
  { id: "triangle", label: "Triangle", shape: "triangle", w: 0.28, h: 0.28, fill: "#ffd60a", square: true },
  { id: "diamond", label: "Diamond", shape: "diamond", w: 0.26, h: 0.26, fill: "#22c55e", square: true },
  { id: "hexagon", label: "Hexagon", shape: "hexagon", w: 0.3, h: 0.3, fill: "#38bdf8", square: true },
  { id: "star", label: "Star", shape: "star", w: 0.3, h: 0.3, fill: "#ffb703", square: true },
  { id: "heart", label: "Heart", shape: "heart", w: 0.28, h: 0.28, fill: "#ef476f", square: true },
  { id: "arrow", label: "Arrow", shape: "arrow", w: 0.3, h: 0.2, fill: "#111111" },
  { id: "bubble", label: "Speech bubble", shape: "bubble", w: 0.4, h: 0.28, fill: "#ffffff", stroke: "#111111", strokeW: 0.005 },
  { id: "cross", label: "Plus", shape: "cross", w: 0.22, h: 0.22, fill: "#ff4d6d", square: true },
  { id: "burst", label: "Sale burst", shape: "burst", w: 0.34, h: 0.34, fill: "#ef233c", square: true },
  { id: "line", label: "Line", shape: "rect", w: 0.5, h: 0.004, fill: "#111111" },
  { id: "dashed", label: "Dashed line", shape: "rect", w: 0.5, h: 0.003, fill: "rgba(0,0,0,0)", stroke: "#111111", strokeW: 0.003, dash: true },
];

// `filter` is a CSS filter string blended in at `intensity`; `overlay` names a
// painted layer the renderer knows how to draw.
export const EFFECTS = [
  { id: "punch", label: "Sport Effects", filter: "contrast(1.22) saturate(1.5)", overlay: "vignette", preview: "linear-gradient(135deg,#e0399f,#7c3aed)" },
  { id: "cinematic", label: "Cinematic", filter: "contrast(1.14) saturate(1.1) brightness(0.96)", overlay: "letterbox", preview: "linear-gradient(135deg,#0f766e,#f59e0b)" },
  { id: "warm", label: "Golden Hour", filter: "sepia(0.35) saturate(1.3) brightness(1.05)", overlay: "warm", preview: "linear-gradient(135deg,#f59e0b,#ef4444)" },
  { id: "cool", label: "Cool Tone", filter: "hue-rotate(14deg) saturate(1.1) brightness(1.02)", overlay: "cool", preview: "linear-gradient(135deg,#38bdf8,#6366f1)" },
  { id: "bw", label: "Black & White", filter: "grayscale(1) contrast(1.15)", preview: "linear-gradient(135deg,#111827,#9ca3af)" },
  { id: "vivid", label: "Vivid", filter: "saturate(1.8) contrast(1.08)", preview: "linear-gradient(135deg,#22c55e,#eab308,#ef4444)" },
  { id: "dream", label: "Dreamy Glow", filter: "brightness(1.08) saturate(1.1)", overlay: "glow", preview: "linear-gradient(135deg,#f9a8d4,#c4b5fd)" },
  { id: "vignette", label: "Vignette", overlay: "vignette", preview: "radial-gradient(circle,#9ca3af,#111827)" },
  { id: "grain", label: "Film Grain", filter: "contrast(1.05)", overlay: "grain", preview: "linear-gradient(135deg,#78716c,#292524)" },
  { id: "pulse", label: "Beat Pulse", overlay: "pulse", preview: "linear-gradient(135deg,#f43f5e,#fb923c)" },
  { id: "leak", label: "Light Leak", overlay: "leak", preview: "linear-gradient(135deg,#fde047,#fb7185)" },
  { id: "blur", label: "Soft Focus", filter: "blur(3px)", preview: "linear-gradient(135deg,#a5b4fc,#e9d5ff)" },
];

export const effectById = (id) => EFFECTS.find((item) => item.id === id) || EFFECTS[0];

export const TRANSITIONS = [
  { id: "fade", label: "Fade" },
  { id: "slide", label: "Slide left" },
  { id: "slideup", label: "Slide up" },
  { id: "zoomin", label: "Zoom in" },
  { id: "zoomout", label: "Zoom out" },
  { id: "wipe", label: "Wipe" },
  { id: "blur", label: "Blur in" },
  { id: "spin", label: "Spin" },
];

export const FILTERS = [
  { id: "none", label: "Original", css: "none" },
  { id: "bw", label: "Mono", css: "grayscale(1) contrast(1.1)" },
  { id: "warm", label: "Warm", css: "sepia(0.3) saturate(1.3)" },
  { id: "cool", label: "Cool", css: "hue-rotate(12deg) saturate(1.1)" },
  { id: "vivid", label: "Vivid", css: "saturate(1.7) contrast(1.08)" },
  { id: "fade", label: "Faded", css: "contrast(0.88) brightness(1.1) saturate(0.85)" },
  { id: "noir", label: "Noir", css: "grayscale(1) contrast(1.35) brightness(0.9)" },
  { id: "sepia", label: "Sepia", css: "sepia(0.85) contrast(1.05)" },
  { id: "dramatic", label: "Dramatic", css: "contrast(1.35) saturate(1.2) brightness(0.92)" },
  { id: "matte", label: "Matte", css: "contrast(0.9) brightness(1.06) saturate(0.8) sepia(0.12)" },
  { id: "pastel", label: "Pastel", css: "brightness(1.12) saturate(0.7) contrast(0.92)" },
  { id: "sunset", label: "Sunset", css: "sepia(0.4) saturate(1.6) hue-rotate(-12deg) brightness(1.03)" },
  { id: "ice", label: "Ice", css: "hue-rotate(185deg) saturate(0.8) brightness(1.08)" },
  { id: "retro", label: "Retro", css: "sepia(0.5) hue-rotate(-18deg) saturate(1.4) contrast(1.1)" },
  { id: "punchy", label: "Punchy", css: "contrast(1.25) saturate(1.45) brightness(1.04)" },
  { id: "dusk", label: "Dusk", css: "hue-rotate(-24deg) saturate(1.2) brightness(0.9) contrast(1.15)" },
];

export const BLENDS = [
  ["normal", "Normal"],
  ["multiply", "Multiply"],
  ["screen", "Screen"],
  ["overlay", "Overlay"],
  ["soft-light", "Soft light"],
  ["hard-light", "Hard light"],
  ["color-dodge", "Colour dodge"],
  ["darken", "Darken"],
  ["lighten", "Lighten"],
  ["difference", "Difference"],
];

// One-click backgrounds for still designs.
export const BACKGROUNDS = [
  { id: "white", label: "White", bg: "#ffffff" },
  { id: "ink", label: "Ink", bg: "#111114" },
  { id: "cream", label: "Cream", bg: "#f6efe3" },
  { id: "sky", label: "Sky", bg: "#dbeafe" },
  { id: "mint", label: "Mint", bg: "#d1fae5" },
  { id: "blush", label: "Blush", bg: "#ffe4e6" },
  { id: "violet", label: "Violet", bg: "#6d4aff" },
  { id: "sun", label: "Sun", bg: "#ffd60a" },
  { id: "g-dusk", label: "Dusk", grad: { deg: 160, colors: ["#6d4aff", "#ff4d6d"] } },
  { id: "g-ocean", label: "Ocean", grad: { deg: 180, colors: ["#38bdf8", "#1e3a8a"] } },
  { id: "g-sunrise", label: "Sunrise", grad: { deg: 135, colors: ["#fde047", "#fb7185"] } },
  { id: "g-forest", label: "Forest", grad: { deg: 200, colors: ["#34d399", "#064e3b"] } },
  { id: "g-candy", label: "Candy", grad: { deg: 120, colors: ["#f9a8d4", "#a5b4fc"] } },
  { id: "g-night", label: "Night", grad: { deg: 180, colors: ["#1e1b4b", "#020617"] } },
  { id: "g-peach", label: "Peach", grad: { deg: 150, colors: ["#fed7aa", "#fda4af"] } },
  { id: "g-steel", label: "Steel", grad: { deg: 180, colors: ["#e2e8f0", "#94a3b8"] } },
];

export const STICKERS = [
  "⭐", "🔥", "💥", "✨", "❤️", "💜", "🎉", "🎁", "🏆", "👍", "👏", "🙌",
  "📣", "📢", "💡", "🚀", "🌟", "🎯", "✅", "❌", "➡️", "⬇️", "📍", "🛒",
  "☀️", "🌴", "🌸", "🍕", "☕", "🎵", "📸", "💼", "🏠", "✈️", "💰", "🆕",
];

export const BRAND_DEFAULT = {
  colors: ["#111111", "#ffffff", "#6d4aff", "#ff4d6d", "#ffd60a", "#22c55e"],
  heading: "display",
  body: "sans",
};

const POOL = [...VIDEOS, ...PHOTOS];

// Picks stock media for a scene from the words used to describe it, falling
// back to a rotation through the shelf so no two scenes pick the same file.
export function pickStock(keywords, used, { prefer = "video" } = {}) {
  const words = String(keywords || "")
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((word) => word.length > 2);
  const candidates = POOL.filter((item) => (prefer === "image" ? item.type === "image" : true));
  const scored = candidates
    .map((item) => ({
      item,
      score:
        words.filter((word) => item.tags.includes(word)).length * 3 +
        (item.type === prefer ? 4 : 0) -
        (used.has(item.id) ? 5 : 0),
    }))
    .sort((a, b) => b.score - a.score);
  const best = scored[0].item;
  used.add(best.id);
  return best;
}
