// Where every row and column sits, and how wide text is.
import { codeOf, general } from "./format.js";
import { colOf, hasValue, rowOf } from "./model.js";
import { parseRef, refOf } from "./refs.js";

export const HEAD_W = 46;
export const HEAD_H = 22;
export const FONT = "Calibri, Carlito, 'Segoe UI', Arial, Helvetica, sans-serif";
export const SIZE = 11;
export const PT = 4 / 3;
export const sizeOf = (s) => (Number(s?.size) || SIZE) * PT;

let pen;
const widths = new Map();
export function textWidth(text, s, px = sizeOf(s)) {
  const font = `${s?.i ? "italic " : ""}${s?.b ? "700 " : ""}${px.toFixed(1)}px ${s?.font ? `"${s.font}", ` : ""}${FONT}`;
  const key = `${font}|${text}`;
  let width = widths.get(key);
  if (width === undefined) {
    pen ||= document.createElement("canvas").getContext("2d");
    pen.font = font;
    width = pen.measureText(text).width;
    if (widths.size > 30000) widths.clear();
    widths.set(key, width);
  }
  return width;
}
export function wrapCount(text, room, s) {
  let lines = 0;
  String(text).split("\n").forEach((part) => {
    lines += 1;
    let used = 0;
    part.split(/(?<=\s)/).forEach((word) => {
      const w = textWidth(word, s);
      if (used && used + w > room) { lines += 1; used = 0; }
      if (w > room) { lines += Math.ceil(w / room) - 1; used = w % room; } else used += w;
    });
  });
  return lines;
}

// Rows with wrapped or large text grow to fit, unless someone set their height.
export function autoHeights(sheet, calc, index) {
  const out = {};
  Object.entries(sheet.cells).forEach(([key, cell]) => {
    const { s } = cell;
    if (!s || (!s.wrap && !(s.size > 12) && !s.rot) || !hasValue(cell)) return;
    const at = parseRef(key);
    if (!at || sheet.rowH?.[at.row]) return;
    const merged = sheet.merges.find((area) => area.r1 === at.row && area.c1 === at.col);
    if (merged && merged.r2 > merged.r1) return;
    let room = 0;
    for (let c = at.col; c <= (merged?.c2 ?? at.col); c += 1) room += sheet.colW?.[c] || colOf(sheet);
    const px = sizeOf(s);
    const text = calc.text(index, at.row, at.col);
    const high = s.rot ? Math.abs(Math.sin((s.rot * Math.PI) / 180)) * textWidth(text, s) + px + 8 : (s.wrap ? wrapCount(text, room - 8, s) : 1) * px * 1.25 + 7;
    if (high > rowOf(sheet) && high > (out[at.row] || 0)) out[at.row] = Math.min(600, Math.ceil(high));
  });
  return out;
}

export function layout(sheet, heights, zoom) {
  const y = new Float64Array(sheet.rows + 1);
  const x = new Float64Array(sheet.cols + 1);
  const { rowH = {}, hiddenRows = {}, filtered = {}, colW = {}, hiddenCols = {} } = sheet;
  const row = Math.round(rowOf(sheet) * zoom);
  const col = Math.round(colOf(sheet) * zoom);
  for (let i = 0; i < sheet.rows; i += 1) y[i + 1] = y[i] + (hiddenRows[i] || filtered[i] ? 0 : rowH[i] || heights[i] ? Math.max(4, Math.round((rowH[i] || heights[i]) * zoom)) : row);
  for (let i = 0; i < sheet.cols; i += 1) x[i + 1] = x[i] + (hiddenCols[i] ? 0 : colW[i] ? Math.max(4, Math.round(colW[i] * zoom)) : col);
  return { x, y, zoom };
}
// The line under a position, never a hidden one.
export function lineAt(edges, pos) {
  let [low, high] = [0, edges.length - 2];
  if (pos <= 0) { while (low < high && edges[low + 1] === edges[low]) low += 1; return low; }
  if (pos >= edges[edges.length - 1]) { while (high > 0 && edges[high + 1] === edges[high]) high -= 1; return high; }
  while (low < high) { const mid = (low + high + 1) >> 1; if (edges[mid] <= pos) low = mid; else high = mid - 1; }
  return low;
}
export const boxOf = ({ x, y }, area) => ({ left: x[area.c1], top: y[area.r1], width: x[Math.min(area.c2 + 1, x.length - 1)] - x[area.c1], height: y[Math.min(area.r2 + 1, y.length - 1)] - y[area.r1] });

// A number that doesn't fit loses decimals first, and shows ### when that isn't enough.
export function fitNumber(value, format, text, room, s, region) {
  if (textWidth(text, s) <= room) return text;
  if (codeOf(format, region) === "General" && !Number.isInteger(value)) {
    for (let places = 8; places >= 0; places -= 1) { const less = general(Number(value.toFixed(places))); if (textWidth(less, s) <= room) return less; }
  }
  return "#".repeat(Math.max(1, Math.floor(room / textWidth("#", s))));
}
export function fitColumn(sheet, calc, index, c) {
  let wide = 0;
  const { rows } = calc.extent(index);
  for (let r = 0; r < Math.min(rows, 5000); r += 1) {
    const cell = sheet.cells[refOf(r, c)];
    if (sheet.merges.some((area) => area.c1 !== area.c2 && r >= area.r1 && r <= area.r2 && c >= area.c1 && c <= area.c2)) continue;
    const text = calc.text(index, r, c);
    if (text) wide = Math.max(wide, ...text.split("\n").map((line) => textWidth(line, cell?.s)));
  }
  return wide ? Math.min(600, Math.max(30, Math.ceil(wide) + (sheet.filter && c >= sheet.filter.area.c1 && c <= sheet.filter.area.c2 ? 30 : 12))) : colOf(sheet);
}
