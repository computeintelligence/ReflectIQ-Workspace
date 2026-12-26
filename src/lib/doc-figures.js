// Figures are the drawn blocks of a document: SmartArt, charts and freehand
// drawings. Each keeps the data it was drawn from, so it can be edited again
// after a reload. In the saved Markdown a figure travels as one comment line:
// <!--figure:{"kind":"smartart","data":{…}}-->
import { DEFAULT_CHART, chartSvg } from "@/lib/chartRender";
import { newSmartArt, smartArtSvg } from "@/lib/smart-art";

export const DRAW_W = 960;
export const FIGURE_NAMES = { smartart: "SmartArt", chart: "Chart", drawing: "Drawing" };

export const newFigure = {
  smartart: (layout, lines) => ({ kind: "smartart", data: newSmartArt(layout, lines) }),
  chart: (data) => ({ kind: "chart", data }),
  drawing: () => ({ kind: "drawing", data: { h: 360, strokes: [] } }),
};

const colorOk = (value) => (/^#[0-9a-f]{3,8}$/i.test(value) ? value : "#000000");

// A stroke's points joined through their midpoints, which reads as one smooth line.
export function strokePath(points = []) {
  if (!points.length) return "";
  const [first] = points;
  if (points.length === 1) return `M${first[0]} ${first[1]}h0.1`;
  let d = `M${first[0]} ${first[1]}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const [x, y] = points[i];
    d += `Q${x} ${y} ${(x + points[i + 1][0]) / 2} ${(y + points[i + 1][1]) / 2}`;
  }
  const last = points[points.length - 1];
  return `${d}L${last[0]} ${last[1]}`;
}

export const strokeSvg = (stroke) =>
  `<path d="${strokePath(stroke.p.map(([x, y]) => [Number(x) || 0, Number(y) || 0]))}" fill="none" stroke="${colorOk(stroke.c)}" stroke-width="${Number(stroke.w) || 3}" stroke-opacity="${stroke.o ? 0.4 : 1}" stroke-linecap="round" stroke-linejoin="round"/>`;

function drawingSvg({ h = 360, strokes = [] } = {}) {
  const height = Number(h) || 360;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${DRAW_W}" height="${height}" viewBox="0 0 ${DRAW_W} ${height}" role="img" aria-label="Drawing">${strokes.map(strokeSvg).join("")}</svg>`;
}

export function figureSvg({ kind, data } = {}) {
  if (kind === "chart") return chartSvg({ ...DEFAULT_CHART, ...data });
  if (kind === "drawing") return drawingSvg(data || {});
  return smartArtSvg(data || {});
}

const JUSTIFY = { left: "flex-start", right: "flex-end" };

// The figure as page markup: the drawing at its share of the column.
export function figureHtml(attrs = {}, svg = figureSvg(attrs)) {
  const width = Math.max(10, Math.min(100, Number(attrs.width) || 100));
  return `<div style="display:flex;justify-content:${JUSTIFY[attrs.align] || "center"}"><div style="width:${width}%">${svg.replace("<svg ", '<svg style="display:block;width:100%;height:auto" ')}</div></div>`;
}

export function cleanFigure(value) {
  if (!value || !FIGURE_NAMES[value.kind] || typeof value.data !== "object" || !value.data) return null;
  return { kind: value.kind, data: value.data, width: Number(value.width) || 100, align: ["left", "center", "right"].includes(value.align) ? value.align : "center" };
}

// "-->" inside someone's words must never close the comment early.
const safeJson = (value) => JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/--/g, "-\\u002d");

export const figureMarker = (attrs) => `<!--figure:${safeJson(cleanFigure(attrs) || newFigure.drawing())}-->`;

export function parseFigureMarker(line) {
  const found = /^<!--\s*figure:(\{[\s\S]*\})\s*-->\s*$/.exec(String(line || "").trim());
  if (!found) return null;
  try {
    return cleanFigure(JSON.parse(found[1]));
  } catch {
    return null;
  }
}
