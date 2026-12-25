// Vector shapes and rules: the vocabulary the editor inserts, and the one place
// that turns a shape into markup — so the page, the preview, the print view and
// the export all draw it the same way.
//
// In the document a shape travels as a comment line, which keeps the saved
// Markdown plain text while letting every attribute come back on reload:
// <!--shape:{"kind":"callout","label":"Note","fill":"#f6f4ff"}-->

export const SHAPE_GROUPS = ["Lines", "Shapes", "Polygons", "Block arrows", "Stars & bursts", "Flowchart", "Callouts", "Frames & cards"];

export const SHAPE_KINDS = [
  { id: "line", label: "Straight line", group: "Lines" },
  { id: "dashed-line", label: "Dashed line", group: "Lines" },
  { id: "dotted-line", label: "Dotted line", group: "Lines" },
  { id: "thick-rule", label: "Thick rule", group: "Lines" },
  { id: "arrow", label: "Arrow", group: "Lines" },
  { id: "arrow-left", label: "Arrow left", group: "Lines" },
  { id: "double-arrow", label: "Double arrow", group: "Lines" },
  { id: "divider", label: "Divider", group: "Lines" },
  { id: "rect", label: "Rectangle", group: "Shapes" },
  { id: "rounded", label: "Rounded box", group: "Shapes" },
  { id: "pill", label: "Circle / pill", group: "Shapes" },
  { id: "badge", label: "Badge", group: "Shapes" },
  { id: "note", label: "Sticky note", group: "Shapes" },
  { id: "callout", label: "Callout box", group: "Shapes" },
  { id: "triangle", label: "Triangle", group: "Shapes" },
  { id: "diamond", label: "Diamond", group: "Shapes" },
  { id: "star", label: "Star", group: "Shapes" },
  { id: "hexagon", label: "Hexagon", group: "Shapes" },
  { id: "ellipse", label: "Ellipse", group: "Shapes" },
  { id: "heart", label: "Heart", group: "Shapes" },
  { id: "lightning", label: "Lightning bolt", group: "Shapes" },
  { id: "cross", label: "Plus", group: "Shapes" },
  { id: "banner", label: "Banner", group: "Shapes" },
  { id: "ring", label: "Frame ring", group: "Shapes" },
  { id: "right-triangle", label: "Right triangle", group: "Polygons" },
  { id: "trapezoid", label: "Trapezoid", group: "Polygons" },
  { id: "parallelogram", label: "Parallelogram", group: "Polygons" },
  { id: "pentagon", label: "Pentagon", group: "Polygons" },
  { id: "heptagon", label: "Heptagon", group: "Polygons" },
  { id: "octagon", label: "Octagon", group: "Polygons" },
  { id: "decagon", label: "Decagon", group: "Polygons" },
  { id: "chevron", label: "Chevron", group: "Polygons" },
  { id: "home-plate", label: "Pentagon arrow", group: "Polygons" },
  { id: "block-right", label: "Arrow right", group: "Block arrows" },
  { id: "block-left", label: "Arrow left", group: "Block arrows" },
  { id: "block-up", label: "Arrow up", group: "Block arrows" },
  { id: "block-down", label: "Arrow down", group: "Block arrows" },
  { id: "block-both", label: "Arrow left-right", group: "Block arrows" },
  { id: "notched-arrow", label: "Notched arrow", group: "Block arrows" },
  { id: "star4", label: "4-point star", group: "Stars & bursts" },
  { id: "star5", label: "5-point star", group: "Stars & bursts" },
  { id: "star6", label: "6-point star", group: "Stars & bursts" },
  { id: "star8", label: "8-point star", group: "Stars & bursts" },
  { id: "burst12", label: "Seal / burst", group: "Stars & bursts" },
  { id: "burst24", label: "Starburst", group: "Stars & bursts" },
  { id: "flow-process", label: "Process", group: "Flowchart" },
  { id: "flow-decision", label: "Decision", group: "Flowchart" },
  { id: "flow-terminator", label: "Start / end", group: "Flowchart" },
  { id: "flow-data", label: "Data", group: "Flowchart" },
  { id: "flow-document", label: "Document", group: "Flowchart" },
  { id: "flow-prep", label: "Preparation", group: "Flowchart" },
  { id: "flow-manual", label: "Manual operation", group: "Flowchart" },
  { id: "flow-connector", label: "Connector", group: "Flowchart" },
  { id: "speech", label: "Speech bubble", group: "Callouts" },
  { id: "speech-right", label: "Speech bubble (right)", group: "Callouts" },
  { id: "tag", label: "Tag", group: "Callouts" },
  { id: "label-arrow", label: "Label arrow", group: "Callouts" },
  { id: "wide-frame", label: "Frame", group: "Frames & cards" },
  { id: "thick-frame", label: "Heavy frame", group: "Frames & cards" },
  { id: "shadow-card", label: "Shadow card", group: "Frames & cards" },
];

const BASE = {
  fill: "transparent",
  stroke: "#6d4aff",
  strokeWidth: 2,
  dash: "solid",
  radius: 12,
  align: "center",
  label: "",
  height: 72,
  text: "#1a1a1f",
  clip: "",
  shadow: false,
  // How much of the column the shape takes, in percent; 0 means the full width.
  width: 0,
};

const CLIPS = {
  triangle: "polygon(50% 0, 100% 100%, 0 100%)",
  diamond: "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)",
  star: "polygon(50% 0, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)",
  hexagon: "polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)",
};


// Regular polygons and stars, worked out rather than typed.
const pct = (n) => `${(n * 100).toFixed(2)}%`;
const regular = (sides, rotate = -Math.PI / 2) =>
  `polygon(${Array.from({ length: sides }, (_, i) => {
    const a = rotate + (Math.PI * 2 * i) / sides;
    return `${pct(0.5 + 0.5 * Math.cos(a))} ${pct(0.5 + 0.5 * Math.sin(a))}`;
  }).join(", ")})`;
const starPoly = (points, inner) =>
  `polygon(${Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 === 0 ? 0.5 : 0.5 * inner;
    const a = -Math.PI / 2 + (Math.PI * i) / points;
    return `${pct(0.5 + r * Math.cos(a))} ${pct(0.5 + r * Math.sin(a))}`;
  }).join(", ")})`;
const heartPoly = () =>
  `polygon(${Array.from({ length: 48 }, (_, i) => {
    const t = (Math.PI * 2 * i) / 48;
    const x = 16 * Math.sin(t) ** 3;
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    return `${pct(0.5 + x / 34)} ${pct(0.46 - y / 33)}`;
  }).join(", ")})`;

const MORE_CLIPS = {
  ellipse: "ellipse(50% 50% at 50% 50%)",
  heart: heartPoly(),
  lightning: "polygon(58% 0, 14% 56%, 44% 56%, 32% 100%, 86% 40%, 55% 40%)",
  cross: "polygon(35% 0, 65% 0, 65% 35%, 100% 35%, 100% 65%, 65% 65%, 65% 100%, 35% 100%, 35% 65%, 0 65%, 0 35%, 35% 35%)",
  banner: "polygon(0 0, 100% 0, 92% 50%, 100% 100%, 0 100%, 8% 50%)",
  ring: "polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, 12% 16%, 12% 84%, 88% 84%, 88% 16%, 12% 16%)",
  "right-triangle": "polygon(0 0, 100% 100%, 0 100%)",
  trapezoid: "polygon(20% 0, 80% 0, 100% 100%, 0 100%)",
  parallelogram: "polygon(22% 0, 100% 0, 78% 100%, 0 100%)",
  pentagon: regular(5),
  heptagon: regular(7),
  octagon: regular(8, -Math.PI / 8),
  decagon: regular(10),
  chevron: "polygon(0 0, 70% 0, 100% 50%, 70% 100%, 0 100%, 30% 50%)",
  "home-plate": "polygon(0 0, 74% 0, 100% 50%, 74% 100%, 0 100%)",
  "block-right": "polygon(0 30%, 58% 30%, 58% 0, 100% 50%, 58% 100%, 58% 70%, 0 70%)",
  "block-left": "polygon(100% 30%, 42% 30%, 42% 0, 0 50%, 42% 100%, 42% 70%, 100% 70%)",
  "block-up": "polygon(30% 100%, 30% 42%, 0 42%, 50% 0, 100% 42%, 70% 42%, 70% 100%)",
  "block-down": "polygon(30% 0, 70% 0, 70% 58%, 100% 58%, 50% 100%, 0 58%, 30% 58%)",
  "block-both": "polygon(0 50%, 22% 0, 22% 30%, 78% 30%, 78% 0, 100% 50%, 78% 100%, 78% 70%, 22% 70%, 22% 100%)",
  "notched-arrow": "polygon(0 30%, 52% 30%, 52% 0, 100% 50%, 52% 100%, 52% 70%, 0 70%, 12% 50%)",
  star4: starPoly(4, 0.38),
  star5: starPoly(5, 0.4),
  star6: starPoly(6, 0.55),
  star8: starPoly(8, 0.6),
  burst12: starPoly(12, 0.82),
  burst24: starPoly(24, 0.86),
  "flow-decision": "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)",
  "flow-data": "polygon(18% 0, 100% 0, 82% 100%, 0 100%)",
  "flow-document": "polygon(0 0, 100% 0, 100% 86%, 83% 92%, 66% 96%, 50% 92%, 33% 86%, 16% 84%, 0 90%)",
  "flow-prep": "polygon(16% 0, 84% 0, 100% 50%, 84% 100%, 16% 100%, 0 50%)",
  "flow-manual": "polygon(0 0, 100% 0, 84% 100%, 16% 100%)",
  "flow-connector": "ellipse(50% 50% at 50% 50%)",
  speech: "polygon(0 0, 100% 0, 100% 74%, 38% 74%, 20% 100%, 22% 74%, 0 74%)",
  "speech-right": "polygon(0 0, 100% 0, 100% 74%, 80% 74%, 78% 100%, 62% 74%, 0 74%)",
  tag: "polygon(0 0, 82% 0, 100% 50%, 82% 100%, 0 100%)",
  "label-arrow": "polygon(16% 0, 100% 0, 100% 100%, 16% 100%, 0 50%)",
};

// What each kind starts as, so a pill looks like a pill the moment it lands.
const KIND_DEFAULTS = {
  divider: { stroke: "#d9d5e6", strokeWidth: 1, height: 0 },
  "dashed-line": { dash: "dashed" },
  "dotted-line": { dash: "dotted" },
  "thick-rule": { strokeWidth: 6 },
  rect: { radius: 0, fill: "#f6f4ff", height: 72 },
  rounded: { radius: 16, fill: "#f6f4ff", height: 72 },
  pill: { radius: 999, fill: "#6d4aff", stroke: "#6d4aff", height: 48, text: "#ffffff" },
  badge: { radius: 999, fill: "#6d4aff", stroke: "transparent", strokeWidth: 0, height: 40, text: "#ffffff" },
  note: { radius: 6, fill: "#fef9c3", stroke: "#fde68a", height: 84 },
  callout: { radius: 14, fill: "#f6f4ff", strokeWidth: 3, height: 84 },
  triangle: { fill: "#6d4aff", strokeWidth: 0, height: 72, clip: CLIPS.triangle },
  diamond: { fill: "#6d4aff", strokeWidth: 0, height: 72, clip: CLIPS.diamond },
  star: { fill: "#6d4aff", strokeWidth: 0, height: 72, clip: CLIPS.star },
  hexagon: { fill: "#6d4aff", strokeWidth: 0, height: 72, clip: CLIPS.hexagon },
  "wide-frame": { radius: 4, height: 96 },
  "thick-frame": { radius: 0, strokeWidth: 6, height: 96 },
  "shadow-card": { radius: 18, fill: "#ffffff", stroke: "#e6e2f5", height: 96, shadow: true },
};

const SOLID = { fill: "#6d4aff", strokeWidth: 0, height: 80 };
const SOLID_KINDS = {
  ellipse: { height: 96 }, heart: { fill: "#ec4899", height: 96 }, lightning: { fill: "#f59e0b", height: 96 }, cross: {},
  banner: { fill: "#0ea5e9", height: 64, text: "#ffffff" }, ring: { height: 120, fill: "#6d4aff" },
  "right-triangle": {}, trapezoid: {}, parallelogram: {}, pentagon: { height: 96 }, heptagon: { height: 96 },
  octagon: { height: 96 }, decagon: { height: 96 }, chevron: { height: 64 }, "home-plate": { height: 64 },
  "block-right": { height: 80, fill: "#0ea5e9" }, "block-left": { height: 80, fill: "#0ea5e9" }, "block-up": { height: 110, fill: "#0ea5e9" },
  "block-down": { height: 110, fill: "#0ea5e9" }, "block-both": { height: 80, fill: "#0ea5e9" }, "notched-arrow": { height: 80, fill: "#0ea5e9" },
  star4: { height: 96, fill: "#f59e0b" }, star5: { height: 96, fill: "#f59e0b" }, star6: { height: 96, fill: "#f59e0b" }, star8: { height: 96, fill: "#f59e0b" },
  burst12: { height: 110, fill: "#ef4444", text: "#ffffff" }, burst24: { height: 110, fill: "#ef4444", text: "#ffffff" },
  "flow-decision": { height: 96, fill: "#10b981", text: "#ffffff" }, "flow-data": { height: 72, fill: "#e0e7ff", text: "#1a1a1f" },
  "flow-document": { height: 80, fill: "#e0e7ff", text: "#1a1a1f" }, "flow-prep": { height: 72, fill: "#e0e7ff", text: "#1a1a1f" },
  "flow-manual": { height: 72, fill: "#e0e7ff", text: "#1a1a1f" }, "flow-connector": { height: 64, fill: "#e0e7ff", text: "#1a1a1f" },
  speech: { height: 96, fill: "#6d4aff", text: "#ffffff" }, "speech-right": { height: 96, fill: "#6d4aff", text: "#ffffff" },
  tag: { height: 56, fill: "#10b981", text: "#ffffff" }, "label-arrow": { height: 56, fill: "#6d4aff", text: "#ffffff" },
};
Object.keys(SOLID_KINDS).forEach((id) => {
  CLIPS[id] = MORE_CLIPS[id];
  KIND_DEFAULTS[id] = { ...SOLID, ...SOLID_KINDS[id], clip: MORE_CLIPS[id] };
});
KIND_DEFAULTS["flow-process"] = { radius: 6, fill: "#e0e7ff", stroke: "#6d4aff", height: 64 };
KIND_DEFAULTS["flow-terminator"] = { radius: 999, fill: "#e0e7ff", stroke: "#6d4aff", height: 56 };

const LINE_KINDS = [
  "line",
  "dashed-line",
  "dotted-line",
  "thick-rule",
  "arrow",
  "arrow-left",
  "double-arrow",
  "divider",
];

export const SHAPE_FILLS = [
  "transparent",
  "#f6f4ff",
  "#6d4aff",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#1a1a1f",
  "linear-gradient(135deg,#6d4aff,#ec4899)",
  "linear-gradient(135deg,#0ea5e9,#10b981)",
  "linear-gradient(135deg,#f59e0b,#ef4444)",
  "linear-gradient(135deg,#1e293b,#6d4aff)",
];
export const SHAPE_STROKES = ["#6d4aff", "#1a1a1f", "#0f766e", "#b91c1c", "#d9d5e6"];

const esc = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const dashStyle = (dash) => (dash === "dashed" ? "dashed" : dash === "dotted" ? "dotted" : "solid");

export const isLineShape = (kind) => LINE_KINDS.includes(kind);

export function shapeAttrs(kind = "rect", extra = {}) {
  return { ...BASE, kind, ...(KIND_DEFAULTS[kind] || {}), ...extra };
}

// The shape itself, as markup. Lines are a rule with optional arrowheads; boxes
// are a bordered panel whose label can carry a word or two.
export function shapeHtml(attrs = {}) {
  const a = { ...BASE, ...attrs };
  const width = Math.max(1, Number(a.strokeWidth) || 1);
  const style = dashStyle(a.dash);
  const label = esc(a.label);
  const justify = a.align === "left" ? "flex-start" : a.align === "right" ? "flex-end" : "center";
  const textAlign = a.align === "left" ? "left" : a.align === "right" ? "right" : "center";
  const share = Number(a.width);
  const widthStyle = share > 0 && share < 100 ? `width:${share}%;` : "width:100%;";

  if (isLineShape(a.kind)) {
    const bar = `<span style="flex:1 1 auto;border-top:${width}px ${style} ${esc(a.stroke)}"></span>`;
    const head = (side) =>
      `<span style="width:0;height:0;border-top:${width * 4}px solid transparent;border-bottom:${width * 4}px solid transparent;border-${side}:${width * 6}px solid ${esc(a.stroke)}"></span>`;
    const left = a.kind === "double-arrow" || a.kind === "arrow-left" ? head("right") : "";
    const right = a.kind === "arrow" || a.kind === "double-arrow" ? head("left") : "";
    return `<div style="display:flex;align-items:center;${widthStyle}">${left}${bar}${right}</div>`;
  }

  const radius = Number(a.radius) || 0;
  const clip = a.clip ? `clip-path:${a.clip};` : "";
  const shadow = a.shadow ? "box-shadow:0 12px 26px -16px rgba(15,23,42,0.5);" : "";
  return `<div style="display:flex;align-items:center;${widthStyle}justify-content:${justify};min-height:${
    Number(a.height) || 72
  }px;padding:${a.compact ? "0" : "12px 18px"};box-sizing:border-box;background:${esc(a.fill)};border:${width}px ${style} ${esc(
    a.stroke
  )};border-radius:${radius}px;${clip}${shadow}text-align:${textAlign};color:${esc(
    a.text
  )};font-weight:600;">${label ? `<span>${label}</span>` : ""}</div>`;
}

const MARKER = /^<!--\s*shape:(\{[\s\S]*\})\s*-->\s*$/;

export function parseShapeMarker(line) {
  const found = MARKER.exec(String(line || "").trim());
  if (!found) return null;
  try {
    const parsed = JSON.parse(found[1]);
    if (!parsed || !parsed.kind) return null;
    return shapeAttrs(parsed.kind, parsed);
  } catch {
    return null;
  }
}

export function shapeMarker(attrs = {}) {
  return `<!--shape:${JSON.stringify(shapeAttrs(attrs.kind, attrs))}-->`;
}

// A chapter cut into prose and shapes, for the reader that only understands
// Markdown (preview, print).
export function splitShapes(markdown = "") {
  const parts = [];
  let buffer = [];

  String(markdown)
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .forEach((line) => {
      const attrs = parseShapeMarker(line);
      if (attrs) {
        if (buffer.join("\n").trim()) parts.push({ type: "md", text: buffer.join("\n") });
        buffer = [];
        parts.push({ type: "shape", attrs });
      } else {
        buffer.push(line);
      }
    });

  if (buffer.join("\n").trim()) parts.push({ type: "md", text: buffer.join("\n") });
  return parts;
}