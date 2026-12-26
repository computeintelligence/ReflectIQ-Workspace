// Which cells feed a formula, and which formulas a cell feeds.
import { inside, parseRef, sameName, tokenize } from "./refs.js";

const refsOf = (raw) => (typeof raw === "string" && raw[0] === "=" ? (tokenize(raw.slice(1)) || []).filter((token) => token.t === "ref" || token.t === "word") : []);

function areasOf(calc, sheet, raw) {
  return refsOf(raw).flatMap((token) => {
    try {
      const ref = token.t === "ref" ? calc.toRef(token.ref, sheet) : calc.named(token.v, sheet);
      if (!ref) return [];
      const { rows, cols } = calc.extent(ref.sheet);
      return [{ sheet: ref.sheet, area: { r1: ref.r1, c1: ref.c1, r2: Math.min(ref.r2, Math.max(ref.r1, rows - 1)), c2: Math.min(ref.c2, Math.max(ref.c1, cols - 1)) } }];
    } catch { return []; }
  });
}
export const precedents = (calc, sheet, r, c) => areasOf(calc, sheet, calc.raw(sheet, r, c));

export function dependents(calc, sheet, r, c) {
  const out = [];
  calc.doc.sheets.forEach((page, i) => {
    Object.entries(page.cells).forEach(([key, cell]) => {
      if (typeof cell?.v !== "string" || cell.v[0] !== "=") return;
      if (!areasOf(calc, i, cell.v).some((item) => item.sheet === sheet && inside(item.area, r, c))) return;
      const at = parseRef(key);
      out.push({ sheet: i, r: at.row, c: at.col });
    });
  });
  return out;
}

// One more level of arrows each time it is asked. An arrow runs from an area to a cell.
export function traceMore(calc, sheet, start, way, arrows) {
  const mine = arrows.filter((arrow) => arrow.way === way);
  const ends = [start, ...mine.flatMap((arrow) => (way === "in" ? (arrow.from.sheet === sheet ? cellsIn(calc, arrow.from) : []) : arrow.to.sheet === sheet ? [arrow.to] : []))];
  const keyOf = ({ from, to }) => `${from.sheet}:${from.area.r1}:${from.area.c1}:${from.area.r2}:${from.area.c2}>${to.sheet}:${to.r}:${to.c}`;
  const known = new Set(arrows.map(keyOf));
  const fresh = ends.slice(0, 400).flatMap(({ r, c }) => (way === "in" ? precedents(calc, sheet, r, c).map((from) => ({ way, from, to: { sheet, r, c } })) : dependents(calc, sheet, r, c).map((to) => ({ way, from: { sheet, area: { r1: r, c1: c, r2: r, c2: c } }, to }))));
  return fresh.filter((arrow) => { const key = keyOf(arrow); if (known.has(key)) return false; known.add(key); return true; });
}
function cellsIn(calc, { sheet, area }) {
  const out = [];
  for (let r = area.r1; r <= area.r2 && out.length < 400; r += 1) for (let c = area.c1; c <= area.c2; c += 1) if (String(calc.raw(sheet, r, c) ?? "")[0] === "=") out.push({ r, c });
  return out;
}
export const usesSheet = (text, name) => (tokenize(String(text).replace(/^=/, "")) || []).some((token) => token.t === "ref" && token.ref.sheet && sameName(token.ref.sheet, name));
