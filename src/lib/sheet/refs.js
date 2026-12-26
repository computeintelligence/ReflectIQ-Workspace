// Cell references: names of columns, reading references out of a formula, and
// rewriting them when cells are copied, moved, inserted or removed.

export const MAX_ROWS = 100000;
export const MAX_COLS = 702;

export function colIndex(letters) {
  const upper = String(letters || "").toUpperCase();
  let index = 0;
  for (let i = 0; i < upper.length; i += 1) index = index * 26 + (upper.charCodeAt(i) - 64);
  return index - 1;
}

const NAMES = [];
export function colName(index) {
  const at = Math.max(0, Math.floor(Number(index) || 0));
  if (NAMES[at]) return NAMES[at];
  let n = at + 1;
  let name = "";
  while (n > 0) {
    const remainder = (n - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    n = Math.floor((n - 1) / 26);
  }
  NAMES[at] = name;
  return name;
}

export const refOf = (row, col) => `${colName(col)}${row + 1}`;

export function parseRef(ref) {
  const match = String(ref || "").match(/^\$?([A-Za-z]{1,3})\$?(\d+)$/);
  if (!match) return null;
  return { col: colIndex(match[1]), row: Number(match[2]) - 1 };
}

// Rectangles are { r1, c1, r2, c2 } everywhere; "A1:B2" is how they are saved.
export function parseArea(text) {
  const [from, to] = String(text || "").split(":");
  const a = parseRef(from);
  const b = to ? parseRef(to) : a;
  if (!a || !b) return null;
  return { r1: Math.min(a.row, b.row), c1: Math.min(a.col, b.col), r2: Math.max(a.row, b.row), c2: Math.max(a.col, b.col) };
}
export const areaOf = ({ r1, c1, r2, c2 }) => (r1 === r2 && c1 === c2 ? refOf(r1, c1) : `${refOf(r1, c1)}:${refOf(r2, c2)}`);
export const inside = (area, r, c) => r >= area.r1 && r <= area.r2 && c >= area.c1 && c <= area.c2;
export const overlaps = (a, b) => a.r1 <= b.r2 && b.r1 <= a.r2 && a.c1 <= b.c2 && b.c1 <= a.c2;

export const quoteSheet = (name) => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) && !parseRef(name) ? name : `'${String(name).replace(/'/g, "''")}'`);
export const sameName = (a, b) => String(a ?? "").toLowerCase() === String(b ?? "").toLowerCase();

/* ---------- reading a formula ---------- */

const SHEET = "(?:('(?:[^']|'')+'|[A-Za-z_\\u00c0-\\uffff][\\w.\\u00c0-\\uffff]*)!)?";
const CELL = "(\\$?)([A-Za-z]{1,3})(\\$?)([1-9]\\d{0,6})";
const END = "(?![\\w.(!\\u00c0-\\uffff])";
const AREA_RE = new RegExp(`${SHEET}${CELL}(?:\\s*:\\s*${CELL})?${END}`, "y");
const COLS_RE = new RegExp(`${SHEET}(\\$?)([A-Za-z]{1,3}):(\\$?)([A-Za-z]{1,3})${END}`, "y");
const ROWS_RE = new RegExp(`${SHEET}(\\$?)([1-9]\\d{0,6}):(\\$?)([1-9]\\d{0,6})${END}`, "y");
const NUM_RE = /(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/y;
const WORD_RE = /[A-Za-z_\u00c0-\uffff][\w.\u00c0-\uffff]*/y;
const ERR_RE = /#(?:REF!|DIV\/0!|N\/A|NAME\?|VALUE!|NUM!|NULL!|SPILL!|CIRC!|CALC!)/iy;

const unquote = (name) => (name ? (name[0] === "'" ? name.slice(1, -1).replace(/''/g, "'") : name) : null);
const point = (ac, col, ar, row) => ({ r: Number(row) - 1, c: colIndex(col), ar: Boolean(ar), ac: Boolean(ac) });
const at = (re, text, i) => { re.lastIndex = i; return re.exec(text); };

function readRef(text, i) {
  let m = at(COLS_RE, text, i);
  if (m) return { len: m[0].length, ref: { sheet: unquote(m[1]), kind: "cols", a: { r: 0, c: colIndex(m[3]), ar: true, ac: Boolean(m[2]) }, b: { r: MAX_ROWS - 1, c: colIndex(m[5]), ar: true, ac: Boolean(m[4]) } } };
  m = at(ROWS_RE, text, i);
  if (m) return { len: m[0].length, ref: { sheet: unquote(m[1]), kind: "rows", a: { r: Number(m[3]) - 1, c: 0, ar: Boolean(m[2]), ac: true }, b: { r: Number(m[5]) - 1, c: MAX_COLS - 1, ar: Boolean(m[4]), ac: true } } };
  m = at(AREA_RE, text, i);
  if (!m) return null;
  const a = point(m[2], m[3], m[4], m[5]);
  return { len: m[0].length, ref: { sheet: unquote(m[1]), kind: m[7] ? "area" : "cell", a, b: m[7] ? point(m[6], m[7], m[8], m[9]) : a } };
}

// Splits a formula (without its "=") into tokens that remember where they sat,
// so a reference can be replaced without disturbing anything typed around it.
export function tokenize(text) {
  const tokens = [];
  let i = 0;
  const push = (t, v, len, more) => { tokens.push({ t, v, s: i, e: i + len, ...more }); i += len; };
  while (i < text.length) {
    const ch = text[i];
    if (/\s/.test(ch)) { i += 1; continue; }
    if (ch === '"') {
      let j = i + 1;
      let value = "";
      for (;;) {
        if (j >= text.length) return null;
        if (text[j] === '"') {
          if (text[j + 1] !== '"') break;
          j += 1;
        }
        value += text[j];
        j += 1;
      }
      push("str", value, j + 1 - i);
      continue;
    }
    const ref = readRef(text, i);
    if (ref) { push("ref", null, ref.len, { ref: ref.ref }); continue; }
    let m = at(NUM_RE, text, i);
    if (m) { push("num", Number(m[0]), m[0].length); continue; }
    m = at(ERR_RE, text, i);
    if (m) { push("err", m[0].toUpperCase(), m[0].length); continue; }
    m = at(WORD_RE, text, i);
    if (m) { push("word", m[0], m[0].length); continue; }
    const pair = text.slice(i, i + 2);
    if (pair === "<=" || pair === ">=" || pair === "<>") { push("op", pair, 2); continue; }
    if ("+-*/^(),;:%<>=&{}#".includes(ch)) { push("op", ch, 1); continue; }
    return null;
  }
  return tokens;
}

const pointText = (p, kind) => {
  if (kind === "cols") return `${p.ac ? "$" : ""}${colName(p.c)}`;
  if (kind === "rows") return `${p.ar ? "$" : ""}${p.r + 1}`;
  return `${p.ac ? "$" : ""}${colName(p.c)}${p.ar ? "$" : ""}${p.r + 1}`;
};
export const refText = (ref) => `${ref.sheet ? `${quoteSheet(ref.sheet)}!` : ""}${pointText(ref.a, ref.kind)}${ref.kind === "cell" ? "" : `:${pointText(ref.b, ref.kind)}`}`;

/* ---------- rewriting ---------- */

// change(ref) returns a new reference, the same one, or null for one that no
// longer exists. Only text that starts with "=" holds references.
export function mapRefs(value, change) {
  if (typeof value !== "string" || value[0] !== "=") return value;
  const body = value.slice(1);
  const tokens = tokenize(body);
  if (!tokens) return value;
  let out = "";
  let last = 0;
  tokens.forEach((token) => {
    if (token.t !== "ref") return;
    const next = change(token.ref);
    if (next === token.ref) return;
    out += body.slice(last, token.s) + (next ? refText(next) : "#REF!");
    last = token.e;
  });
  return last ? `=${out}${body.slice(last)}` : value;
}

const bad = (p) => p.r < 0 || p.c < 0 || p.r >= MAX_ROWS || p.c >= MAX_COLS;

// A copied formula: relative parts follow the copy, "$" parts stay put.
export function shiftFormula(value, dr, dc) {
  if (!dr && !dc) return value;
  return mapRefs(value, (ref) => {
    const move = (p) => ({ ...p, r: p.ar ? p.r : p.r + dr, c: p.ac ? p.c : p.c + dc });
    const a = move(ref.a);
    const b = ref.kind === "cell" ? a : move(ref.b);
    return bad(a) || bad(b) ? null : { ...ref, a, b };
  });
}

// Where a line number lands after `count` lines are inserted or removed at `at`.
// Returns null for a line that was removed.
export function moveLine(index, start, count) {
  if (index < start) return index;
  if (count >= 0) return index + count;
  return index < start - count ? null : index + count;
}

export function moveSpan(from, to, start, count) {
  if (count >= 0) return [from >= start ? from + count : from, to >= start ? to + count : to];
  const gone = -count;
  if (from >= start && to < start + gone) return null;
  const a = from < start ? from : from < start + gone ? start : from - gone;
  const b = to < start ? to : to < start + gone ? start - 1 : to - gone;
  return [a, b];
}

export function moveArea(area, axis, start, count) {
  const [p, q] = axis === "row" ? ["r1", "r2"] : ["c1", "c2"];
  const span = moveSpan(area[p], area[q], start, count);
  return span ? { ...area, [p]: span[0], [q]: span[1] } : null;
}

// A formula after lines were inserted into, or removed from, the sheet `target`.
// `home` is the sheet the formula itself sits on.
export function adjustFormula(value, home, target, axis, start, count) {
  const key = axis === "row" ? "r" : "c";
  return mapRefs(value, (ref) => {
    if (!sameName(ref.sheet || home, target)) return ref;
    if ((ref.kind === "cols" && axis === "row") || (ref.kind === "rows" && axis === "col")) return ref;
    const lo = Math.min(ref.a[key], ref.b[key]);
    const hi = Math.max(ref.a[key], ref.b[key]);
    const span = moveSpan(lo, hi, start, count);
    if (!span) return null;
    if (span[0] === lo && span[1] === hi) return ref;
    const flip = ref.a[key] > ref.b[key];
    return { ...ref, a: { ...ref.a, [key]: span[flip ? 1 : 0] }, b: { ...ref.b, [key]: span[flip ? 0 : 1] } };
  });
}

// A formula after the rectangle `area` on sheet `from` was cut and pasted.
export function moveFormula(value, home, from, area, to, dr, dc) {
  return mapRefs(value, (ref) => {
    if (!sameName(ref.sheet || home, from) || !inside(area, ref.a.r, ref.a.c) || !inside(area, ref.b.r, ref.b.c)) return ref;
    const move = (p) => ({ ...p, r: p.r + dr, c: p.c + dc });
    return { ...ref, sheet: ref.sheet || !sameName(home, to) ? to : null, a: move(ref.a), b: move(ref.b) };
  });
}

export const renameInFormula = (value, from, to) => mapRefs(value, (ref) => (ref.sheet && sameName(ref.sheet, from) ? { ...ref, sheet: to } : ref));
