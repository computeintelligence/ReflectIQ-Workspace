// The workbook as it is saved: plain JSON in the file's snapshot. Every change
// here returns a new workbook and never edits the old one, which is what makes
// undo a matter of keeping the previous one.
import { formatValue, isoDate, parseInput, partsOf, serialOf, codeOf, isDateCode } from "./format.js";
import {
  MAX_COLS, MAX_ROWS, adjustFormula, areaOf, inside, mapRefs, moveArea, moveFormula, moveLine, overlaps, parseArea, parseRef, quoteSheet, refOf, renameInFormula, sameName, shiftFormula, tokenize,
} from "./refs.js";

export const DEFAULT_ROWS = 100;
export const DEFAULT_COLS = 26;
export const ROW_H = 24;
export const COL_W = 96;
export const newId = (prefix = "x") => `${prefix}_${Math.random().toString(36).slice(2, 9)}`;

export const blankSheet = (name = "Sheet1") => ({ id: newId("s"), name, rows: DEFAULT_ROWS, cols: DEFAULT_COLS, defW: 64, defH: 20, cells: {}, merges: [], rules: [], checks: [], objects: [] });
// The usual size of a column or row on this sheet, in pixels.
export const colOf = (sheet) => sheet.defW || COL_W;
export const rowOf = (sheet) => sheet.defH || ROW_H;
// What a workbook carries besides its sheets.
const EXTRAS = ["share", "collabKey", "chat", "versions", "macros", "theme", "watch", "links", "manual", "locked", "lockPass"];

const record = (value) => (value && typeof value === "object" && !Array.isArray(value) ? value : {});
const list = (value) => (Array.isArray(value) ? value.filter(Boolean) : []);

// The first version of the editor read a three-part VLOOKUP as an exact match.
// Excel reads it as approximate, so those formulas are given their FALSE.
export function exactLookups(value) {
  if (typeof value !== "string" || value[0] !== "=" || !/VLOOKUP\s*\(/i.test(value)) return value;
  const body = value.slice(1);
  const tokens = tokenize(body);
  if (!tokens) return value;
  const spots = [];
  const open = [];
  tokens.forEach((token, i) => {
    if (token.t !== "op") return;
    if (token.v === "(") open.push({ look: tokens[i - 1]?.t === "word" && /^vlookup$/i.test(tokens[i - 1].v), commas: 0 });
    else if (token.v === "," && open.length) open[open.length - 1].commas += 1;
    else if (token.v === ")") { const call = open.pop(); if (call?.look && call.commas === 2) spots.push(token.s); }
  });
  return `=${spots.reverse().reduce((text, at) => `${text.slice(0, at)},FALSE${text.slice(at)}`, body)}`;
}

export function normalizeSheetDoc(saved) {
  // Files saved by an earlier version hold the workbook one level too deep.
  let snapshot = saved;
  while (snapshot && !snapshot.sheets && snapshot.snapshot) snapshot = snapshot.snapshot;
  if (!Array.isArray(snapshot?.sheets) || !snapshot.sheets.length) return { version: 2, active: 0, sheets: [blankSheet()], names: {}, region: "en-US" };
  const old = !(Number(snapshot.version) >= 2);
  const sheets = snapshot.sheets.map((sheet, index) => {
    let cells = record(sheet?.cells);
    if (old) cells = Object.fromEntries(Object.entries(cells).map(([key, cell]) => [key, typeof cell?.v === "string" ? { ...cell, v: exactLookups(cell.v) } : cell]));
    return {
      ...sheet,
      id: sheet?.id || `s${index}`,
      name: sheet?.name || `Sheet${index + 1}`,
      rows: Math.min(MAX_ROWS, Math.max(20, Number(sheet?.rows) || DEFAULT_ROWS)),
      cols: Math.min(MAX_COLS, Math.max(8, Number(sheet?.cols) || DEFAULT_COLS)),
      cells,
      merges: list(sheet?.merges),
      rules: list(sheet?.rules),
      checks: list(sheet?.checks),
      objects: list(sheet?.objects),
    };
  });
  const extras = Object.fromEntries(EXTRAS.filter((key) => snapshot[key] !== undefined && snapshot[key] !== null).map((key) => [key, snapshot[key]]));
  return { ...extras, version: 2, active: Math.min(Math.max(0, Number(snapshot.active) || 0), sheets.length - 1), sheets, names: record(snapshot.names), region: snapshot.region || "en-US" };
}

export const withSheet = (doc, index, change) => ({ ...doc, sheets: doc.sheets.map((sheet, i) => (i === index ? change(sheet) : sheet)) });

export function eachCell(area, run) {
  for (let r = area.r1; r <= area.r2; r += 1) for (let c = area.c1; c <= area.c2; c += 1) run(r, c, refOf(r, c));
}
export const usedArea = (sheet) => {
  let [r2, c2] = [-1, -1];
  Object.entries(sheet.cells).forEach(([key, cell]) => {
    if (cell?.v === undefined || cell.v === "" || cell.v === null) return;
    const at = parseRef(key);
    if (!at) return;
    r2 = Math.max(r2, at.row);
    c2 = Math.max(c2, at.col);
  });
  return r2 < 0 ? null : { r1: 0, c1: 0, r2, c2 };
};
export const hasValue = (cell) => cell?.v !== undefined && cell.v !== "" && cell.v !== null;

// The block of filled cells around a cell, the way Ctrl+A finds a table.
export function regionAround(sheet, r, c) {
  const area = { r1: r, c1: c, r2: r, c2: c };
  const full = (r1, c1, r2, c2) => { for (let y = Math.max(0, r1); y <= r2; y += 1) for (let x = Math.max(0, c1); x <= c2; x += 1) if (hasValue(sheet.cells[refOf(y, x)])) return true; return false; };
  for (let grew = true; grew;) {
    grew = false;
    if (area.r1 > 0 && full(area.r1 - 1, area.c1 - 1, area.r1 - 1, area.c2 + 1)) { area.r1 -= 1; grew = true; }
    if (area.c1 > 0 && full(area.r1 - 1, area.c1 - 1, area.r2 + 1, area.c1 - 1)) { area.c1 -= 1; grew = true; }
    if (area.r2 < sheet.rows - 1 && full(area.r2 + 1, area.c1 - 1, area.r2 + 1, area.c2 + 1)) { area.r2 += 1; grew = true; }
    if (area.c2 < sheet.cols - 1 && full(area.r1 - 1, area.c2 + 1, area.r2 + 1, area.c2 + 1)) { area.c2 += 1; grew = true; }
  }
  return area;
}

// A cell with nothing in it is not kept at all.
function tidy(cell) {
  const next = { ...cell };
  if (next.v === "" || next.v === null) delete next.v;
  if (next.s) {
    next.s = Object.fromEntries(Object.entries(next.s).filter(([, value]) => value !== undefined && value !== null && value !== false && value !== ""));
    if (!Object.keys(next.s).length) delete next.s;
  }
  ["n", "l", "sp"].forEach((key) => { if (!next[key]) delete next[key]; });
  if (!next.c?.length) delete next.c;
  return Object.keys(next).some((key) => next[key] !== undefined) ? next : null;
}

// patches: [row, col, change] where change is a new cell, or a function of the old one.
export function setCells(sheet, patches) {
  const cells = { ...sheet.cells };
  let [rows, cols] = [sheet.rows, sheet.cols];
  patches.forEach(([r, c, change]) => {
    if (r < 0 || c < 0 || r >= MAX_ROWS || c >= MAX_COLS) return;
    const key = refOf(r, c);
    const next = tidy(typeof change === "function" ? change(cells[key] || {}) : change || {});
    if (next) { cells[key] = next; rows = Math.max(rows, r + 1); cols = Math.max(cols, c + 1); } else delete cells[key];
  });
  return { ...sheet, cells, rows, cols };
}

// A typed value, and the format it asks for when the cell has none.
export function typed(cell, text, region) {
  const format = cell.s?.format;
  if (format === "text" || format === "@") return { ...cell, v: text };
  const { v, format: found } = parseInput(text, region);
  const now = codeOf(format, region);
  const keep = format && now !== "General" && !(found && isDateCode(codeOf(found, region)) !== isDateCode(now));
  const share = keep && now.includes("%") && typeof v === "number" && !/%/.test(text);
  return { ...cell, v: share ? Number((v / 100).toPrecision(15)) : v, ...(found && !keep ? { s: { ...cell.s, format: found } } : {}) };
}

// What the formula bar shows for a cell: dates and percentages as people type them.
export function editText(cell, region) {
  const v = cell?.v;
  if (v === undefined || v === null) return "";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v !== "number") return String(v);
  const code = codeOf(cell.s?.format, region);
  if (code.includes("%")) return `${Number((v * 100).toPrecision(14))}%`;
  if (!isDateCode(code) || v < 0) return String(v);
  const p = partsOf(v);
  const clock = `${p.h}:${String(p.min).padStart(2, "0")}${p.s ? `:${String(p.s).padStart(2, "0")}` : ""}`;
  if (/\[h/i.test(code) || v < 1) return v < 1 ? clock : String(v);
  const day = codeOf("date", region);
  return v % 1 ? `${formatValue(Math.floor(v), day, region).text} ${clock}` : formatValue(v, day, region).text;
}

export const applyStyle = (sheet, area, patch) => {
  const out = [];
  eachCell(area, (r, c) => out.push([r, c, (cell) => ({ ...cell, s: { ...cell.s, ...(typeof patch === "function" ? patch(cell, r, c) : patch) } })]));
  return setCells(sheet, out);
};
export const clearArea = (sheet, area, what = "values") => {
  const out = [];
  eachCell(area, (r, c, key) => { if (sheet.cells[key]) out.push([r, c, (cell) => (what === "all" ? {} : what === "styles" ? { ...cell, s: undefined } : { ...cell, v: undefined, l: undefined })]); });
  return setCells(sheet, out);
};

// Borders: "all", "outside", "inside", "top", "bottom", "left", "right" or "none".
export function setBorders(sheet, area, where, line) {
  return applyStyle(sheet, area, (cell, r, c) => {
    if (where === "none") return { bt: undefined, bb: undefined, bl: undefined, br: undefined };
    const all = where === "all";
    const out = all || where === "outside";
    const mid = all || where === "inside";
    const edge = {};
    if ((r === area.r1 && (out || where === "top")) || (r > area.r1 && mid)) edge.bt = line;
    if ((r === area.r2 && (out || where === "bottom")) || (r < area.r2 && mid)) edge.bb = line;
    if ((c === area.c1 && (out || where === "left")) || (c > area.c1 && mid)) edge.bl = line;
    if ((c === area.c2 && (out || where === "right")) || (c < area.c2 && mid)) edge.br = line;
    return edge;
  });
}

/* ---------- formulas everywhere: cells, names, rules, charts ---------- */

const shiftIndex = (map, start, count) => {
  const out = {};
  Object.entries(record(map)).forEach(([key, value]) => { const at = moveLine(Number(key), start, count); if (at !== null) out[at] = value; });
  return out;
};
const mapName = (target, change) => change(`=${target}`).slice(1);
const mapFormulas = (cells, change) => {
  let next = cells;
  Object.entries(cells).forEach(([key, cell]) => {
    const written = typeof cell?.v === "string" && cell.v[0] === "=";
    if (!written && !cell?.sp) return;
    const v = written ? change(cell.v) : cell.v;
    const source = cell.sp && mapName(cell.sp.source, change);
    if (v === cell.v && source === cell.sp?.source) return;
    if (next === cells) next = { ...cells };
    next[key] = { ...cell, v, ...(source ? { sp: { ...cell.sp, source } } : {}) };
  });
  return next;
};
// Runs a formula rewrite over the whole workbook. change(formula, sheetName).
export function rewrite(doc, change) {
  return {
    ...doc,
    ...(doc.watch ? { watch: doc.watch.map((target) => mapName(target, (text) => change(text, ""))) } : {}),
    names: Object.fromEntries(Object.entries(doc.names).map(([name, target]) => [name, mapName(target, (text) => change(text, ""))])),
    sheets: doc.sheets.map((sheet) => ({
      ...sheet,
      cells: mapFormulas(sheet.cells, (text) => change(text, sheet.name)),
      rules: sheet.rules.map((rule) => (rule.formula ? { ...rule, formula: change(rule.formula, sheet.name) } : rule)),
      checks: sheet.checks.map((check) => ({ ...check, ...(check.source ? { source: change(check.source, sheet.name) } : {}), ...(check.formula ? { formula: change(check.formula, sheet.name) } : {}) })),
      objects: sheet.objects.map((item) => (item.data?.source ? { ...item, data: { ...item.data, source: change(`=${item.data.source}`, sheet.name).slice(1) } } : item)),
      ...(sheet.pivot ? { pivot: { ...sheet.pivot, source: change(`=${sheet.pivot.source}`, sheet.name).slice(1) } } : {}),
    })),
  };
}

// Inserts (count > 0) or removes (count < 0) whole rows or columns.
export function changeLines(doc, index, axis, start, count) {
  const name = doc.sheets[index].name;
  const isRow = axis === "row";
  const next = rewrite(doc, (text, home) => adjustFormula(text, home || name, name, axis, start, count));
  return withSheet(next, index, (sheet) => {
    const cells = {};
    Object.entries(sheet.cells).forEach(([key, cell]) => {
      const at = parseRef(key);
      if (!at) return;
      const to = moveLine(isRow ? at.row : at.col, start, count);
      if (to === null || to >= (isRow ? MAX_ROWS : MAX_COLS)) return;
      cells[isRow ? refOf(to, at.col) : refOf(at.row, to)] = cell;
    });
    // A new line takes the look of the one before it.
    if (count > 0 && start > 0) {
      const across = isRow ? sheet.cols : sheet.rows;
      for (let i = 0; i < across; i += 1) {
        const from = sheet.cells[isRow ? refOf(start - 1, i) : refOf(i, start - 1)]?.s;
        const after = sheet.cells[isRow ? refOf(start, i) : refOf(i, start)]?.s;
        if (from && after) for (let k = 0; k < count; k += 1) cells[isRow ? refOf(start + k, i) : refOf(i, start + k)] = { s: from };
      }
    }
    const areas = (items) => items.flatMap((item) => { const area = moveArea(item.area || item, axis, start, count); return area ? [item.area ? { ...item, area } : area] : []; });
    const sizes = isRow ? { rowH: shiftIndex(sheet.rowH, start, count), hiddenRows: shiftIndex(sheet.hiddenRows, start, count), filtered: shiftIndex(sheet.filtered, start, count) } : { colW: shiftIndex(sheet.colW, start, count), hiddenCols: shiftIndex(sheet.hiddenCols, start, count) };
    let filter = sheet.filter;
    if (filter) {
      const area = moveArea(filter.area, axis, start, count);
      filter = area ? { area, cols: isRow ? filter.cols : Object.fromEntries(Object.entries(filter.cols || {}).flatMap(([c, value]) => { const to = moveLine(Number(c), start, count); return to === null ? [] : [[to, value]]; })) } : undefined;
    }
    const span = (a, b) => { const to = moveArea({ r1: a, r2: b, c1: a, c2: b }, axis, start, count); return to && (isRow ? [to.r1, to.r2] : [to.c1, to.c2]); };
    const { outline, breaks, print } = sheet;
    const kind = isRow ? "rows" : "cols";
    const more = {
      ...(outline?.[axis] ? { outline: { ...outline, [axis]: outline[axis].flatMap((group) => { const to = span(group.a, group.b); return to ? [{ ...group, a: to[0], b: to[1] }] : []; }) } } : {}),
      ...(breaks?.[kind] ? { breaks: { ...breaks, [kind]: breaks[kind].map((line) => moveLine(line, start, count)).filter((line) => line > 0) } } : {}),
      ...(print ? { print: { ...print, ...(print.area ? { area: moveArea(print.area, axis, start, count) || undefined } : {}), ...(print.titles?.[kind] ? { titles: { ...print.titles, [kind]: span(...print.titles[kind]) || undefined } } : {}) } } : {}),
      ...(sheet.ranges ? { ranges: areas(sheet.ranges) } : {}),
    };
    return {
      ...sheet, ...sizes, ...more, cells, filter,
      ...(filter ? {} : { filtered: {} }),
      rows: isRow ? Math.min(MAX_ROWS, Math.max(20, sheet.rows + count)) : sheet.rows,
      cols: isRow ? sheet.cols : Math.min(MAX_COLS, Math.max(8, sheet.cols + count)),
      merges: areas(sheet.merges).filter((area) => area.r1 !== area.r2 || area.c1 !== area.c2),
      rules: areas(sheet.rules),
      checks: areas(sheet.checks),
    };
  });
}

/* ---------- sheets ---------- */

export function sheetNameError(doc, name, index = -1) {
  const text = name.trim();
  if (!text) return "Give the sheet a name.";
  if (text.length > 31) return "Sheet names can be up to 31 characters.";
  if (/[\\/?*[\]:]/.test(text) || /^'|'$/.test(text)) return "Sheet names can't contain \\ / ? * [ ] or :";
  if (doc.sheets.some((sheet, i) => i !== index && sameName(sheet.name, text))) return "Another sheet already has that name.";
  return "";
}
export function freeName(doc, base) {
  const stem = base.slice(0, 26);
  if (!doc.sheets.some((sheet) => sameName(sheet.name, stem))) return stem;
  let n = 2;
  while (doc.sheets.some((sheet) => sameName(sheet.name, `${stem} ${n}`))) n += 1;
  return `${stem} ${n}`;
}
export function nextSheetName(doc) { let n = doc.sheets.length + 1; while (doc.sheets.some((sheet) => sameName(sheet.name, `Sheet${n}`))) n += 1; return `Sheet${n}`; }
export function renameSheet(doc, index, name) {
  const from = doc.sheets[index].name;
  return withSheet(rewrite(doc, (text) => renameInFormula(text, from, name)), index, (sheet) => ({ ...sheet, name }));
}
export function removeSheet(doc, index) {
  const { name } = doc.sheets[index];
  const next = rewrite(doc, (text) => mapRefs(text, (ref) => (ref.sheet && sameName(ref.sheet, name) ? null : ref)));
  const sheets = next.sheets.filter((_, i) => i !== index);
  let active = Math.min(index, sheets.length - 1);
  if (sheets[active].hidden) active = Math.max(0, sheets.findIndex((sheet) => !sheet.hidden));
  return { ...next, ...(next.watch ? { watch: next.watch.filter((target) => !target.includes("#REF!")) } : {}), sheets, active };
}
export function copySheet(doc, index) {
  const from = doc.sheets[index];
  const copy = { ...from, id: newId("s"), name: freeName(doc, `${from.name} copy`), objects: from.objects.map((item) => ({ ...item, id: newId("o") })) };
  return { ...doc, sheets: [...doc.sheets.slice(0, index + 1), copy, ...doc.sheets.slice(index + 1)], active: index + 1 };
}
export function moveSheet(doc, from, to) {
  if (to < 0 || to >= doc.sheets.length) return doc;
  const sheets = [...doc.sheets];
  sheets.splice(to, 0, sheets.splice(from, 1)[0]);
  return { ...doc, sheets, active: to };
}

// Grows a sheet until a chart or picture on it is fully inside.
export function roomFor(sheet, { x, y, w, h }) {
  let [rows, cols, down, across] = [0, 0, 0, 0];
  while (down < y + h && rows < MAX_ROWS) { down += sheet.hiddenRows?.[rows] || sheet.filtered?.[rows] ? 0 : sheet.rowH?.[rows] || rowOf(sheet); rows += 1; }
  while (across < x + w && cols < MAX_COLS) { across += sheet.hiddenCols?.[cols] ? 0 : sheet.colW?.[cols] || colOf(sheet); cols += 1; }
  return rows < sheet.rows && cols < sheet.cols ? sheet : { ...sheet, rows: Math.max(sheet.rows, Math.min(MAX_ROWS, rows + 1)), cols: Math.max(sheet.cols, Math.min(MAX_COLS, cols + 1)) };
}

/* ---------- merging ---------- */

export const mergeAt = (sheet, r, c) => sheet.merges.find((area) => inside(area, r, c)) || null;
export function widen(sheet, area) {
  let next = area;
  for (let again = true; again;) {
    again = false;
    for (const merge of sheet.merges) {
      if (!overlaps(next, merge) || (merge.r1 >= next.r1 && merge.r2 <= next.r2 && merge.c1 >= next.c1 && merge.c2 <= next.c2)) continue;
      next = { r1: Math.min(next.r1, merge.r1), c1: Math.min(next.c1, merge.c1), r2: Math.max(next.r2, merge.r2), c2: Math.max(next.c2, merge.c2) };
      again = true;
    }
  }
  return next;
}
export const unmerge = (sheet, area) => ({ ...sheet, merges: sheet.merges.filter((merge) => !overlaps(merge, area)) });
export function merge(sheet, area, across = false) {
  const base = unmerge(sheet, area);
  const parts = across ? Array.from({ length: area.r2 - area.r1 + 1 }, (_, i) => ({ ...area, r1: area.r1 + i, r2: area.r1 + i })) : [area];
  const patches = [];
  parts.forEach((part) => {
    let kept = false;
    let value;
    eachCell(part, (r, c, key) => { const cell = sheet.cells[key]; if (!kept && hasValue(cell)) { kept = true; value = cell.v; } patches.push([r, c, (old) => ({ ...old, v: undefined })]); });
    if (kept) patches.push([part.r1, part.c1, (old) => ({ ...old, v: value })]);
  });
  return { ...setCells(base, patches), merges: [...base.merges, ...parts.filter((part) => part.r1 !== part.r2 || part.c1 !== part.c2)] };
}

/* ---------- copying, moving and filling ---------- */

export function readBlock(sheet, area) {
  const rows = [];
  for (let r = area.r1; r <= area.r2; r += 1) { const line = []; for (let c = area.c1; c <= area.c2; c += 1) line.push(sheet.cells[refOf(r, c)] || null); rows.push(line); }
  return rows;
}

// Pastes a copied block, repeating it to fill a larger selection. Formulas follow
// the copy; `mode` limits it to values, formats or formulas.
export function pasteBlock(sheet, block, target, { mode = "all", turn = false, values } = {}) {
  const { area, rows } = block;
  const [h, w] = turn ? [rows[0].length, rows.length] : [rows.length, rows[0].length];
  const [th, tw] = [target.r2 - target.r1 + 1, target.c2 - target.c1 + 1];
  const [downs, acrosses] = [th % h === 0 ? th / h : 1, tw % w === 0 ? tw / w : 1];
  const patches = [];
  let merges = sheet.merges;
  for (let a = 0; a < downs; a += 1) {
    for (let b = 0; b < acrosses; b += 1) {
      const [top, left] = [target.r1 + a * h, target.c1 + b * w];
      const box = { r1: top, c1: left, r2: top + h - 1, c2: left + w - 1 };
      if (mode === "all") merges = merges.filter((item) => !overlaps(item, box));
      rows.forEach((line, i) => line.forEach((cell, j) => {
        const [r, c] = turn ? [top + j, left + i] : [top + i, left + j];
        const from = cell || {};
        const v = mode === "values" ? values[i][j] : shiftFormula(from.v, r - (area.r1 + i), c - (area.c1 + j));
        patches.push([r, c, (old) => {
          if (mode === "formats") return { ...old, s: from.s };
          if (mode === "values" || mode === "formulas") return { ...old, v };
          return { ...from, v };
        }]);
      }));
      if (mode === "all" && !turn) (block.merges || []).forEach((item) => merges.push({ r1: item.r1 - area.r1 + top, r2: item.r2 - area.r1 + top, c1: item.c1 - area.c1 + left, c2: item.c2 - area.c1 + left }));
    }
  }
  return { sheet: { ...setCells(sheet, patches), merges: [...merges] }, area: { r1: target.r1, c1: target.c1, r2: target.r1 + downs * h - 1, c2: target.c1 + acrosses * w - 1 } };
}

// Cut and paste: the cells move, and every formula that pointed at them follows.
export function moveBlock(doc, from, area, to, r, c) {
  const [dr, dc] = [r - area.r1, c - area.c1];
  const [source, target] = [doc.sheets[from].name, doc.sheets[to].name];
  const block = readBlock(doc.sheets[from], area);
  const box = { r1: r, c1: c, r2: area.r2 + dr, c2: area.c2 + dc };
  const moved = doc.sheets[from].merges.filter((item) => inside(area, item.r1, item.c1) && inside(area, item.r2, item.c2));
  let next = withSheet(doc, from, (sheet) => ({ ...clearArea(sheet, area, "all"), merges: sheet.merges.filter((item) => !moved.includes(item)) }));
  next = withSheet(next, to, (sheet) => ({ ...setCells(sheet, block.flatMap((line, i) => line.map((cell, j) => [r + i, c + j, cell || {}]))), merges: [...sheet.merges.filter((item) => !overlaps(item, box)), ...moved.map((item) => ({ r1: item.r1 + dr, r2: item.r2 + dr, c1: item.c1 + dc, c2: item.c2 + dc }))] }));
  return rewrite(next, (text, home) => moveFormula(text, home || source, source, area, target, dr, dc));
}

const RUNS = [
  ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  ["Q1", "Q2", "Q3", "Q4"],
];
// What continues a run of cells: a step for numbers and dates, the next day or
// month for their names, and the next number at the end of a label.
function continuing(cells, region) {
  const values = cells.map((cell) => cell?.v);
  const count = values.length;
  if (values.every((v) => typeof v === "number" || (typeof v === "string" && v !== "" && Number.isFinite(Number(v))))) {
    const nums = values.map(Number);
    const isDate = isDateCode(codeOf(cells[0]?.s?.format, region));
    if (count === 1 && !isDate) return null;
    if (isDate && count > 1) {
      const parts = nums.map((n) => partsOf(n));
      const steps = parts.slice(1).map((p, i) => (p.y - parts[i].y) * 12 + p.m - parts[i].m);
      if (steps[0] && steps.every((step) => step === steps[0]) && parts.every((p) => p.d === parts[0].d)) return (i) => { const total = parts[0].y * 12 + parts[0].m - 1 + steps[0] * i; return serialOf(Math.floor(total / 12), (((total % 12) + 12) % 12) + 1, parts[0].d); };
    }
    const mid = (count - 1) / 2;
    const avg = nums.reduce((a, b) => a + b, 0) / count;
    const step = count === 1 ? 1 : nums.reduce((total, n, i) => total + (i - mid) * (n - avg), 0) / nums.reduce((total, _, i) => total + (i - mid) ** 2, 0);
    return (i) => Number((avg + (i - mid) * step).toPrecision(15));
  }
  if (!values.every((v) => typeof v === "string" && v && v[0] !== "=")) return null;
  for (const run of RUNS) {
    const spots = values.map((v) => run.findIndex((word) => word.toLowerCase() === v.toLowerCase()));
    if (spots.some((spot) => spot < 0)) continue;
    const step = count > 1 ? (spots[1] - spots[0] + run.length) % run.length : 1;
    if (spots.every((spot, i) => i === 0 || (spots[i - 1] + step) % run.length === spot)) return (i) => { const word = run[(spots[0] + step * i) % run.length]; return values[0] === values[0].toUpperCase() ? word.toUpperCase() : values[0] === values[0].toLowerCase() ? word.toLowerCase() : word; };
  }
  const ends = values.map((v) => v.match(/^([\s\S]*?)(\d{1,9})$/));
  if (ends.every((m) => m && m[1] === ends[0][1])) {
    const nums = ends.map((m) => Number(m[2]));
    const step = count > 1 ? nums[1] - nums[0] : 1;
    if (nums.every((n, i) => i === 0 || n - nums[i - 1] === step)) return (i) => { const n = nums[0] + step * i; return n < 0 ? values[i % count] : `${ends[0][1]}${String(n).padStart(ends[0][2][0] === "0" ? ends[0][2].length : 0, "0")}`; };
  }
  return null;
}

// Fills `target`, which holds `source` and grows from it in one direction.
export function fillArea(sheet, source, target, region, copyOnly = false) {
  const patches = [];
  const down = target.r1 !== source.r1 || target.r2 !== source.r2;
  const lanes = down ? [source.c1, source.c2] : [source.r1, source.r2];
  const [first, last] = down ? [source.r1, source.r2] : [source.c1, source.c2];
  const [from, to] = down ? [target.r1, target.r2] : [target.c1, target.c2];
  const count = last - first + 1;
  for (let lane = lanes[0]; lane <= lanes[1]; lane += 1) {
    const at = (i) => (down ? [i, lane] : [lane, i]);
    const cells = Array.from({ length: count }, (_, i) => sheet.cells[refOf(...at(first + i))] || {});
    const next = copyOnly ? null : continuing(cells, region);
    for (let i = from; i <= to; i += 1) {
      if (i >= first && i <= last) continue;
      const base = (((i - first) % count) + count) % count;
      const cell = cells[base];
      const [r, c] = at(i);
      const [sr, sc] = at(first + base);
      patches.push([r, c, (old) => ({ ...old, s: cell.s, v: next ? next(i - first) : shiftFormula(cell.v, r - sr, c - sc) })]);
    }
  }
  return setCells(sheet, patches);
}

/* ---------- names ---------- */

export function nameError(name) {
  if (!/^[A-Za-z_][A-Za-z0-9_.]*$/.test(name)) return "Start with a letter, then use letters, numbers, dots or underscores.";
  if (parseRef(name) || /^(r|c|true|false)$/i.test(name)) return "That name already means something in a formula.";
  return "";
}
export const nameTarget = (sheet, area) => `${quoteSheet(sheet.name)}!${areaOf(area).replace(/([A-Z]+)(\d+)/g, "$$$1$$$2")}`;
export const areaFromText = (text) => parseArea(String(text).replace(/\$/g, "").split("!").pop());
export { isoDate };
