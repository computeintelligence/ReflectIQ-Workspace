// The design kit behind the studio: a curated photo and video library, premium
// typography presets, elements, and the template catalogue. Every template is a
// small block recipe that the builders below paint onto the CE.SDK canvas, so a
// template opens with real live imagery and editable text rather than a picture.

const photo = (id, w = 1600) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;
const clip = (file) => `https://cdn.img.ly/assets/demo/v3/ly.img.video/videos/${file}.mp4`;
const clipThumb = (file) => `https://cdn.img.ly/assets/demo/v3/ly.img.video/thumbnails/${file}.jpg`;

const SURF = "pexels-drone-footage-of-a-surfer-barrelling-a-wave-12715991";
const PADDLE = "pexels-kampus-production-8154913";
const WAVES = "pexels-taryn-elliott-7108793";
const BEACH_WALK = "pexels-taryn-elliott-7108801";
const BOARD = "pexels-taryn-elliott-8713109";
const SHORE = "pexels-taryn-elliott-8713114";
const LAPTOP = "pexels-tony-schnagl-5528015";

export const PHOTOS = [
  { id: "mountain-night", label: "Mountain night", url: photo("photo-1519681393784-d120267933ba") },
  { id: "library", label: "Old library", url: photo("photo-1507842217343-583bb7270b66") },
  { id: "shelves", label: "Book shelves", url: photo("photo-1481627834876-b7833e8f5570") },
  { id: "typewriter", label: "Writing desk", url: photo("photo-1456513080510-7bf3a84b82f8") },
  { id: "desk", label: "Modern desk", url: photo("photo-1483058712412-4245e9b90334") },
  { id: "flatlay", label: "Book flatlay", url: photo("photo-1512820790803-83ca734da794") },
  { id: "reading", label: "Reading nook", url: photo("photo-1544716278-ca5e3f4abd8c") },
  { id: "books", label: "Stacked books", url: photo("photo-1495446815901-a7297e633e8d") },
  { id: "notebook", label: "Notebook", url: photo("photo-1499750310107-5fef28a66643") },
  { id: "forest", label: "Foggy forest", url: photo("photo-1470071459604-3b5ec3a7fe05") },
  { id: "pines", label: "Pine forest", url: photo("photo-1441974231531-c6227db76b6e") },
  { id: "summit", label: "Summit", url: photo("photo-1506905925346-21bda4d32df4") },
  { id: "shore", label: "Quiet shore", url: photo("photo-1507525428034-b723cf961d3e") },
  { id: "meadow", label: "Meadow", url: photo("photo-1502082553048-f009c37129b9") },
  { id: "golden", label: "Golden field", url: photo("photo-1470252649378-9c29740c9fa8") },
  { id: "cat", label: "Curious cat", url: photo("photo-1518791841217-8f162f1e1131") },
  { id: "portrait", label: "Portrait", url: photo("photo-1517841905240-472988babdf9") },
  { id: "city", label: "City dusk", url: photo("photo-1519389950473-47ba0277781c") },
];

export const VIDEOS = [
  { id: "ocean", label: "Ocean drone", url: clip(SURF), thumb: clipThumb(SURF) },
  { id: "paddle", label: "Paddle out", url: clip(PADDLE), thumb: clipThumb(PADDLE) },
  { id: "waves", label: "Breaking waves", url: clip(WAVES), thumb: clipThumb(WAVES) },
  { id: "walk", label: "Beach walk", url: clip(BEACH_WALK), thumb: clipThumb(BEACH_WALK) },
  { id: "board", label: "Board carry", url: clip(BOARD), thumb: clipThumb(BOARD) },
  { id: "shore", label: "Shoreline", url: clip(SHORE), thumb: clipThumb(SHORE) },
  { id: "typing", label: "Writing", url: clip(LAPTOP), thumb: clipThumb(LAPTOP) },
];

export const TEXT_PRESETS = [
  { id: "display", label: "Display title", sample: "Bold Statement", size: 0.1, tracking: -0.02, leading: 0.98, align: "Center" },
  { id: "eyebrow", label: "Eyebrow", sample: "CHAPTER ONE", size: 0.024, tracking: 0.18, align: "Center" },
  { id: "subhead", label: "Subheading", sample: "A story about starting again", size: 0.038, leading: 1.35, align: "Center" },
  { id: "quote", label: "Pull quote", sample: "“Every book begins as a quiet argument with yourself.”", size: 0.05, leading: 1.25, align: "Left" },
  { id: "body", label: "Body copy", sample: "Add the words that carry your story.", size: 0.028, leading: 1.5, align: "Left" },
  { id: "author", label: "Author line", sample: "BY AMARA OKAFOR", size: 0.022, tracking: 0.14, align: "Center" },
];

export const ELEMENTS = [
  { id: "bar", label: "Accent bar", shape: "rect", color: "#c9a227", w: 0.28, h: 0.006 },
  { id: "block", label: "Colour block", shape: "rect", color: "#101828", w: 0.6, h: 0.18 },
  { id: "circle", label: "Circle", shape: "ellipse", color: "#6d4aff", w: 0.24, h: 0.24 },
  { id: "pill", label: "Pill", shape: "rect", color: "#ffffff", w: 0.4, h: 0.07 },
  { id: "frame", label: "Frame", shape: "rect", color: "#0f172a", w: 0.78, h: 0.6 },
];

export const TEMPLATE_CATEGORIES = ["All", "Book cover", "Poster", "Social", "Video"];

// Each template is a recipe: the media behind it, a scrim to keep the words
// readable, then the words themselves in page-relative coordinates.
export const TEMPLATES = [
  {
    id: "midnight-novel",
    label: "The Last Light",
    category: "Book cover",
    media: { kind: "image", url: photo("photo-1519681393784-d120267933ba") },
    blocks: [
      { type: "scrim", color: "#050914", alpha: 0.42, x: 0, y: 0, w: 1, h: 1 },
      { type: "text", text: "The Last\nLight", size: 0.13, color: "#ffffff", y: 0.3, leading: 0.94, tracking: -0.02 },
      { type: "rule", color: "#c9a227", x: 0.4, y: 0.585, w: 0.2, h: 0.004 },
      { type: "text", text: "A NOVEL", size: 0.022, color: "#e8dcc0", y: 0.62, tracking: 0.24 },
      { type: "text", text: "ELEANOR VANCE", size: 0.024, color: "#ffffff", y: 0.88, tracking: 0.14 },
    ],
  },
  {
    id: "literary-classic",
    label: "Literary Classic",
    category: "Book cover",
    media: { kind: "image", url: photo("photo-1507842217343-583bb7270b66") },
    blocks: [
      { type: "scrim", color: "#f6efe1", alpha: 0.72, x: 0, y: 0, w: 1, h: 1 },
      { type: "text", text: "The Long\nAfternoon", size: 0.1, color: "#2b2118", y: 0.24, leading: 1, tracking: 0.01 },
      { type: "rule", color: "#8a6a3b", x: 0.32, y: 0.53, w: 0.36, h: 0.003 },
      { type: "text", text: "SELECTED ESSAYS · 2026", size: 0.019, color: "#5a4632", y: 0.57, tracking: 0.18 },
      { type: "text", text: "MARGARET ELLIS", size: 0.022, color: "#2b2118", y: 0.9, tracking: 0.16 },
    ],
  },
  {
    id: "memoir",
    label: "Still Becoming",
    category: "Book cover",
    media: { kind: "image", url: photo("photo-1456513080510-7bf3a84b82f8") },
    blocks: [
      { type: "scrim", color: "#12100c", alpha: 0.34, x: 0, y: 0, w: 1, h: 1 },
      { type: "text", text: "STILL", size: 0.055, color: "#f3e6cf", y: 0.14, tracking: 0.3 },
      { type: "text", text: "Becoming", size: 0.14, color: "#ffffff", y: 0.2, leading: 0.95, tracking: -0.02 },
      { type: "text", text: "a memoir of small beginnings", size: 0.026, color: "#efe3cf", y: 0.6, leading: 1.4 },
      { type: "text", text: "AMARA OKAFOR", size: 0.021, color: "#ffffff", y: 0.9, tracking: 0.18 },
    ],
  },
  {
    id: "thriller",
    label: "The Quiet Room",
    category: "Book cover",
    media: { kind: "image", url: photo("photo-1470071459604-3b5ec3a7fe05") },
    blocks: [
      { type: "scrim", color: "#0a0f0d", alpha: 0.5, x: 0, y: 0, w: 1, h: 1 },
      { type: "text", text: "THE\nQUIET ROOM", size: 0.115, color: "#f4f1ea", y: 0.36, leading: 0.96, tracking: 0.04 },
      { type: "rule", color: "#b91c1c", x: 0.42, y: 0.6, w: 0.16, h: 0.005 },
      { type: "text", text: "She was never alone in there.", size: 0.024, color: "#d8d2c6", y: 0.64, leading: 1.4 },
      { type: "text", text: "J. HALVORSEN", size: 0.021, color: "#ffffff", y: 0.9, tracking: 0.2 },
    ],
  },
  {
    id: "business-bold",
    label: "The Signal",
    category: "Book cover",
    media: { kind: "image", url: photo("photo-1483058712412-4245e9b90334") },
    blocks: [
      { type: "scrim", color: "#0b1220", alpha: 0.6, x: 0, y: 0, w: 1, h: 1 },
      { type: "block", color: "#6d4aff", alpha: 1, x: 0, y: 0, w: 1, h: 0.012 },
      { type: "text", text: "THE SIGNAL", size: 0.125, color: "#ffffff", y: 0.16, tracking: -0.01, align: "Left", x: 0.08, w: 0.84 },
      { type: "text", text: "How the best teams cut through noise", size: 0.03, color: "#c7c9f5", y: 0.36, leading: 1.35, align: "Left", x: 0.08, w: 0.72 },
      { type: "text", text: "DR. LENA PARK", size: 0.021, color: "#ffffff", y: 0.88, tracking: 0.18, align: "Left", x: 0.08, w: 0.6 },
    ],
  },
  {
    id: "poetry",
    label: "Salt & Air",
    category: "Book cover",
    media: { kind: "image", url: photo("photo-1507525428034-b723cf961d3e") },
    blocks: [
      { type: "scrim", color: "#ffffff", alpha: 0.22, x: 0, y: 0, w: 1, h: 1 },
      { type: "text", text: "salt & air", size: 0.115, color: "#0f3d4a", y: 0.42, leading: 1, tracking: 0.02 },
      { type: "text", text: "POEMS", size: 0.02, color: "#12505f", y: 0.56, tracking: 0.3 },
      { type: "rule", color: "#12505f", x: 0.44, y: 0.6, w: 0.12, h: 0.003 },
      { type: "text", text: "NIA ROBERTS", size: 0.021, color: "#0f3d4a", y: 0.88, tracking: 0.18 },
    ],
  },
  {
    id: "childrens",
    label: "The Curious Cat",
    category: "Book cover",
    media: { kind: "image", url: photo("photo-1518791841217-8f162f1e1131") },
    blocks: [
      { type: "scrim", color: "#ffffff", alpha: 0.18, x: 0, y: 0.62, w: 1, h: 0.38 },
      { type: "text", text: "The Curious Cat", size: 0.1, color: "#1b1b3a", y: 0.68, leading: 1, tracking: -0.01 },
      { type: "text", text: "and the very tall tree", size: 0.028, color: "#3d3d6b", y: 0.82, leading: 1.3 },
      { type: "text", text: "PICTURES BY R. MOLEFE", size: 0.018, color: "#3d3d6b", y: 0.93, tracking: 0.14 },
    ],
  },
  {
    id: "launch-poster",
    label: "Launch Poster",
    category: "Poster",
    media: { kind: "image", url: photo("photo-1506905925346-21bda4d32df4") },
    blocks: [
      { type: "scrim", color: "#06121f", alpha: 0.46, x: 0, y: 0, w: 1, h: 1 },
      { type: "text", text: "BOOK LAUNCH", size: 0.022, color: "#8fd6ff", y: 0.1, tracking: 0.32 },
      { type: "text", text: "One Night\nOnly", size: 0.14, color: "#ffffff", y: 0.18, leading: 0.94 },
      { type: "rule", color: "#8fd6ff", x: 0.36, y: 0.5, w: 0.28, h: 0.004 },
      { type: "text", text: "THURSDAY 24 · 18:00\nThe Reading Room, Lagos", size: 0.03, color: "#e6f4ff", y: 0.56, leading: 1.5 },
      { type: "text", text: "RSVP · hello@example.com", size: 0.022, color: "#8fd6ff", y: 0.88, tracking: 0.1 },
    ],
  },
  {
    id: "event-flyer",
    label: "Author Event",
    category: "Poster",
    media: { kind: "image", url: photo("photo-1481627834876-b7833e8f5570") },
    blocks: [
      { type: "scrim", color: "#1a1208", alpha: 0.6, x: 0, y: 0, w: 1, h: 1 },
      { type: "text", text: "IN CONVERSATION", size: 0.02, color: "#e8c98a", y: 0.12, tracking: 0.3 },
      { type: "text", text: "Writers\non Writing", size: 0.11, color: "#ffffff", y: 0.2, leading: 0.98 },
      { type: "text", text: "A panel with three novelists on craft, doubt and the\nsecond draft.", size: 0.026, color: "#f0e4cd", y: 0.6, leading: 1.5 },
      { type: "rule", color: "#e8c98a", x: 0.1, y: 0.78, w: 0.3, h: 0.003 },
      { type: "text", text: "SAT 12 DEC · 17:00 · STUDIO 4", size: 0.021, color: "#ffffff", y: 0.84, tracking: 0.12 },
    ],
  },
  {
    id: "quote-poster",
    label: "Quote Poster",
    category: "Social",
    media: { kind: "image", url: photo("photo-1441974231531-c6227db76b6e") },
    blocks: [
      { type: "scrim", color: "#0d1a12", alpha: 0.44, x: 0, y: 0, w: 1, h: 1 },
      { type: "text", text: "“A reader lives a thousand lives before he dies.”", size: 0.062, color: "#ffffff", y: 0.34, leading: 1.28, w: 0.8, x: 0.1 },
      { type: "text", text: "GEORGE R. R. MARTIN", size: 0.02, color: "#cfe8d6", y: 0.68, tracking: 0.24 },
    ],
  },
  {
    id: "insta-announce",
    label: "New Release",
    category: "Social",
    media: { kind: "image", url: photo("photo-1512820790803-83ca734da794") },
    blocks: [
      { type: "scrim", color: "#ffffff", alpha: 0.1, x: 0, y: 0.6, w: 1, h: 0.4 },
      { type: "text", text: "OUT NOW", size: 0.024, color: "#6d4aff", y: 0.1, tracking: 0.3 },
      { type: "text", text: "The Second\nDraft", size: 0.12, color: "#101828", y: 0.66, leading: 0.96, tracking: -0.02 },
      { type: "text", text: "available in every store", size: 0.024, color: "#475467", y: 0.9, leading: 1.3 },
    ],
  },
  {
    id: "motion-teaser",
    label: "Motion Teaser",
    category: "Video",
    media: { kind: "video", url: clip(SURF), thumb: clipThumb(SURF) },
    blocks: [
      { type: "scrim", color: "#04121b", alpha: 0.4, x: 0, y: 0, w: 1, h: 1 },
      { type: "text", text: "COMING SOON", size: 0.02, color: "#a9e4ff", y: 0.14, tracking: 0.34 },
      { type: "text", text: "Deep\nWater", size: 0.14, color: "#ffffff", y: 0.6, leading: 0.94 },
      { type: "text", text: "a novel · spring 2027", size: 0.024, color: "#d7f1ff", y: 0.9, tracking: 0.1 },
    ],
  },
  {
    id: "video-cover",
    label: "Live Cover",
    category: "Video",
    media: { kind: "video", url: clip(LAPTOP), thumb: clipThumb(LAPTOP) },
    blocks: [
      { type: "scrim", color: "#0a0a12", alpha: 0.52, x: 0, y: 0, w: 1, h: 1 },
      { type: "text", text: "THE WRITING\nHOURS", size: 0.1, color: "#ffffff", y: 0.2, leading: 0.98, tracking: 0.02 },
      { type: "rule", color: "#c9a227", x: 0.4, y: 0.52, w: 0.2, h: 0.004 },
      { type: "text", text: "essays on making things", size: 0.024, color: "#e9e3d4", y: 0.57, leading: 1.4 },
      { type: "text", text: "T. ADEYEMI", size: 0.021, color: "#ffffff", y: 0.9, tracking: 0.18 },
    ],
  },
];

// --- builders -------------------------------------------------------------

const rgba = (hex, a = 1) => {
  const clean = String(hex || "#ffffff").replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const n = parseInt(full || "ffffff", 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255, a };
};

export function pageOf(engine) {
  return engine.block.findByType("page")[0];
}

function place(engine, block, page, { x, y, w, h }) {
  const W = engine.block.getWidth(page);
  const H = engine.block.getHeight(page);
  engine.block.setWidthMode(block, "Absolute");
  engine.block.setHeightMode(block, "Absolute");
  engine.block.setWidth(block, Math.max(1, Math.round(W * w)));
  engine.block.setHeight(block, Math.max(1, Math.round(H * h)));
  engine.block.appendChild(page, block);
  engine.block.setPositionX(block, Math.round(W * x));
  engine.block.setPositionY(block, Math.round(H * y));
}

function addShape(engine, page, { x, y, w, h, color, alpha = 1, shape = "rect" }) {
  const block = engine.block.create("graphic");
  engine.block.setShape(block, engine.block.createShape(shape));
  const fill = engine.block.createFill("color");
  engine.block.setColor(fill, rgba(color, alpha));
  engine.block.setFill(block, fill);
  place(engine, block, page, { x, y, w, h });
  return block;
}

function addMedia(engine, page, { x, y, w, h, url, kind = "image" }) {
  const block = engine.block.create("graphic");
  engine.block.setShape(block, engine.block.createShape("rect"));
  const fill = engine.block.createFill(kind === "video" ? "video" : "image");
  engine.block.setString(fill, kind === "video" ? "fill/video/fileURI" : "fill/image/imageFileURI", url);
  engine.block.setFill(block, fill);
  place(engine, block, page, { x, y, w, h });
  return block;
}

function addText(engine, page, spec) {
  const block = engine.block.create("text");
  engine.block.replaceText(block, String(spec.text || ""));
  const W = engine.block.getWidth(page);
  const H = engine.block.getHeight(page);
  const width = Math.round(W * (spec.w ?? 0.84));
  engine.block.setFloat(block, "text/fontSize", Math.max(8, Math.round(W * (spec.size ?? 0.05))));
  engine.block.setTextColor(block, rgba(spec.color || "#ffffff"));
  try {
    engine.block.setFloat(block, "text/letterSpacing", spec.tracking ?? 0);
    engine.block.setFloat(block, "text/lineHeight", spec.leading ?? 1.1);
    engine.block.setTextHorizontalAlignment(block, spec.align || "Center");
  } catch {
    // Older engines keep their own text defaults.
  }
  engine.block.setWidthMode(block, "Absolute");
  engine.block.setWidth(block, width);
  engine.block.setHeightMode(block, "Auto");
  engine.block.appendChild(page, block);
  engine.block.setPositionX(block, Math.round(spec.x != null ? W * spec.x : (W - width) / 2));
  engine.block.setPositionY(block, Math.round(H * (spec.y ?? 0.4)));
  return block;
}

// Paints one template over the current page: new imagery, new words, same page
// size. Everything it creates stays fully editable in the canvas.
export function applyTemplate(engine, template) {
  const page = pageOf(engine);
  if (!page) return false;
  engine.block.getChildren(page).forEach((id) => engine.block.destroy(id));

  const media = template.media || {};
  if (media.kind === "video") {
    addMedia(engine, page, { x: 0, y: 0, w: 1, h: 1, url: media.url, kind: "video" });
  } else if (media.url) {
    const fill = engine.block.createFill("image");
    engine.block.setString(fill, "fill/image/imageFileURI", media.url);
    engine.block.setFill(page, fill);
  }

  (template.blocks || []).forEach((block) => {
    if (block.type === "text") addText(engine, page, block);
    else if (block.type === "photo") addMedia(engine, page, block);
    else addShape(engine, page, block);
  });

  engine.scene.zoomToBlock(page);
  return true;
}

export function addPhoto(engine, url) {
  const page = pageOf(engine);
  if (!page) return false;
  const block = addMedia(engine, page, { x: 0.18, y: 0.24, w: 0.64, h: 0.52, url });
  try {
    engine.block.select(block);
  } catch {
    // selection is a convenience only
  }
  return true;
}

export function addVideo(engine, url) {
  const page = pageOf(engine);
  if (!page) return false;
  const block = addMedia(engine, page, { x: 0.18, y: 0.24, w: 0.64, h: 0.52, url, kind: "video" });
  try {
    engine.block.select(block);
  } catch {
    // selection is a convenience only
  }
  return true;
}

export function addTextPreset(engine, preset) {
  const page = pageOf(engine);
  if (!page) return false;
  const block = addText(engine, page, {
    text: preset.sample,
    size: preset.size,
    tracking: preset.tracking,
    leading: preset.leading,
    align: preset.align,
    color: "#101828",
    y: 0.42,
    x: 0.08,
    w: 0.84,
  });
  try {
    engine.block.select(block);
  } catch {
    // selection is a convenience only
  }
  return true;
}

// ReflectIQ's words arrive as a white text block the author can restyle.
export function addFreeText(engine, text) {
  const page = pageOf(engine);
  const words = String(text || "").trim();
  if (!page || !words) return false;
  addText(engine, page, {
    text: words.slice(0, 400),
    size: 0.05,
    color: "#ffffff",
    y: 0.1,
    x: 0.08,
    w: 0.6,
    align: "Left",
    leading: 1.3,
  });
  return true;
}

export function addElement(engine, element) {
  const page = pageOf(engine);
  if (!page) return false;
  const block = addShape(engine, page, {
    x: (1 - element.w) / 2,
    y: 0.45,
    w: element.w,
    h: element.h,
    color: element.color,
    shape: element.shape,
  });
  try {
    engine.block.select(block);
  } catch {
    // selection is a convenience only
  }
  return true;
}