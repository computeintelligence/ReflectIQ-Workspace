// Vector shapes and rules: the vocabulary the editor inserts, and the one place
// that turns a shape into markup — so the page, the preview, the print view and
// the export all draw it the same way.
//
// In the manuscript a shape travels as a comment line, which keeps the saved
// Markdown plain text while letting every attribute come back on reload:
// <!--shape:{"kind":"callout","label":"Note","fill":"#f6f4ff"}-->

export const SHAPE_GROUPS = ["Lines", "Shapes", "Frames & cards"];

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

export const SHAPE_FILLS = ["transparent", "#f6f4ff", "#fdf2f8", "#ecfeff", "#fff7ed", "#f1f5f9"];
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
  }px;padding:12px 18px;background:${esc(a.fill)};border:${width}px ${style} ${esc(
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