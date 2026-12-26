// Working with tables: sorting, filtering, duplicates, splitting text, the rules
// that colour cells, the checks on what may be typed, and pivot summaries.
import { codeOf, formatValue, isDateCode, isoDate, numberFrom, parseInput } from "./format.js";
import { eachCell, setCells } from "./model.js";
import { inside, overlaps, refOf, shiftFormula, tokenize } from "./refs.js";
import { evaluateAt, isErr } from "./engine.js";
import { order, wildcard } from "./values.js";

const empty = (value) => value === null || value === undefined || value === "";

/* ---------- order ---------- */

// Does the first row of a table look like headings rather than data?
export function hasHeader(calc, index, area) {
  if (area.r1 === area.r2) return false;
  let sure = 0;
  for (let c = area.c1; c <= area.c2; c += 1) {
    const [top, below] = [calc.read(index, area.r1, c), calc.read(index, area.r1 + 1, c)];
    if (typeof top === "number") return false;
    if (typeof top === "string" && typeof below === "number") sure += 1;
  }
  return sure > 0 || Boolean(calc.sheets[index].sheet.cells[refOf(area.r1, area.c1)]?.s?.b);
}

// A table without its totals: rows at the foot that add up the rows above them
// stay where they are when the rest is sorted, filtered or drawn.
export function withoutTotals(sheet, area) {
  let { r2 } = area;
  const adds = (r) => {
    for (let c = area.c1; c <= area.c2; c += 1) {
      const v = sheet.cells[refOf(r, c)]?.v;
      if (typeof v !== "string" || v[0] !== "=") continue;
      if ((tokenize(v.slice(1)) || []).some(({ t, ref }) => t === "ref" && !ref.sheet && ref.kind === "area" && ref.a.r !== ref.b.r && ref.a.r >= area.r1 && Math.max(ref.a.r, ref.b.r) < r && ref.a.c === c)) return true;
    }
    return false;
  };
  while (r2 > area.r1 + 1 && adds(r2)) r2 -= 1;
  return { ...area, r2 };
}

// keys: [{ col, down }]. Rows move whole, and formulas inside them follow along.
export function sortArea(sheet, calc, index, area, keys) {
  if (sheet.merges.some((merge) => overlaps(merge, area))) throw new Error("Unmerge the cells in this range before sorting it.");
  const rows = Array.from({ length: area.r2 - area.r1 + 1 }, (_, i) => ({ from: area.r1 + i, keys: keys.map(({ col }) => calc.read(index, area.r1 + i, col)) }));
  rows.sort((a, b) => {
    for (let k = 0; k < keys.length; k += 1) {
      const [x, y] = [a.keys[k], b.keys[k]];
      const [ex, ey] = [empty(x), empty(y)];
      if (ex || ey) { if (ex !== ey) return ex ? 1 : -1; continue; }
      const rank = isErr(x) || isErr(y) ? Number(isErr(x)) - Number(isErr(y)) : order(x, y);
      if (rank) return keys[k].down ? -rank : rank;
    }
    return a.from - b.from;
  });
  const patches = [];
  rows.forEach(({ from }, i) => {
    const to = area.r1 + i;
    if (from === to) return;
    for (let c = area.c1; c <= area.c2; c += 1) { const cell = sheet.cells[refOf(from, c)]; patches.push([to, c, cell ? { ...cell, v: shiftFormula(cell.v, to - from, 0) } : {}]); }
  });
  return setCells(sheet, patches);
}

export function removeDuplicates(sheet, calc, index, area, header) {
  const seen = new Set();
  const kept = [];
  let removed = 0;
  for (let r = area.r1 + (header ? 1 : 0); r <= area.r2; r += 1) {
    const key = JSON.stringify(Array.from({ length: area.c2 - area.c1 + 1 }, (_, i) => { const v = calc.read(index, r, area.c1 + i); return typeof v === "string" ? v.trim().toLowerCase() : isErr(v) ? v.code : v; }));
    if (seen.has(key)) { removed += 1; continue; }
    seen.add(key);
    kept.push(r);
  }
  const patches = [];
  const start = area.r1 + (header ? 1 : 0);
  for (let r = start; r <= area.r2; r += 1) {
    const from = kept[r - start];
    for (let c = area.c1; c <= area.c2; c += 1) { const cell = from === undefined ? null : sheet.cells[refOf(from, c)]; patches.push([r, c, cell ? { ...cell, v: shiftFormula(cell.v, r - from, 0) } : {}]); }
  }
  return { sheet: setCells(sheet, patches), removed };
}

export function splitText(sheet, calc, index, area, by, region) {
  const patches = [];
  for (let r = area.r1; r <= area.r2; r += 1) {
    const text = calc.text(index, r, area.c1);
    if (!text) continue;
    const parts = by === " " ? text.trim().split(/\s+/) : text.split(by).map((part) => part.trim());
    parts.forEach((part, i) => { const { v, format } = parseInput(part, region); patches.push([r, area.c1 + i, (cell) => ({ ...cell, v, ...(format ? { s: { ...cell.s, format } } : {}) })]); });
  }
  return setCells(sheet, patches);
}

/* ---------- filters ---------- */

export const FILTER_TESTS = [
  ["contains", "Contains"], ["starts", "Starts with"], ["eq", "Is"], ["ne", "Is not"], ["gt", "Greater than"], ["ge", "At least"], ["lt", "Less than"], ["le", "At most"], ["between", "Between"], ["blank", "Is empty"], ["filled", "Is not empty"],
];
export function passesTest(value, text, { op, a = "", b = "" }) {
  if (op === "blank") return empty(value);
  if (op === "filled") return !empty(value);
  const word = String(a).toLowerCase();
  if (op === "contains") return text.toLowerCase().includes(word);
  if (op === "starts") return text.toLowerCase().startsWith(word);
  const [x, y] = [numberFrom(a), numberFrom(b)];
  if (op === "eq" || op === "ne") { const same = x !== null && typeof value === "number" ? value === x : text.toLowerCase() === word; return op === "eq" ? same : !same; }
  if (typeof value !== "number" || x === null) return false;
  return op === "gt" ? value > x : op === "ge" ? value >= x : op === "lt" ? value < x : op === "le" ? value <= x : y !== null && value >= Math.min(x, y) && value <= Math.max(x, y);
}
export function applyFilter(sheet, calc, index) {
  const { area, cols = {} } = sheet.filter || {};
  const filtered = {};
  if (area) {
    const tests = Object.entries(cols).map(([c, test]) => [Number(c), test, new Set(test.hide || [])]);
    for (let r = area.r1 + 1; r <= area.r2; r += 1) {
      if (tests.some(([c, test, hide]) => { const text = calc.text(index, r, c); return hide.has(text) || (test.op && !passesTest(calc.read(index, r, c), text, test)); })) filtered[r] = 1;
    }
  }
  return { ...sheet, filtered };
}
export function filterValues(calc, index, area, c) {
  const seen = new Map();
  for (let r = area.r1 + 1; r <= area.r2; r += 1) { const text = calc.text(index, r, c); const found = seen.get(text); if (found) found.n += 1; else seen.set(text, { text, value: calc.read(index, r, c), n: 1 }); }
  return [...seen.values()].sort((x, y) => (empty(x.value) ? 1 : empty(y.value) ? -1 : isErr(x.value) || isErr(y.value) ? 0 : order(x.value, y.value)));
}

/* ---------- colouring rules ---------- */

export const RULE_TYPES = [
  { id: "gt", name: "Greater than", inputs: 1 }, { id: "lt", name: "Less than", inputs: 1 }, { id: "between", name: "Between", inputs: 2 }, { id: "eq", name: "Equal to", inputs: 1 },
  { id: "contains", name: "Text contains", inputs: 1 }, { id: "duplicate", name: "Repeated values", inputs: 0 }, { id: "unique", name: "Values that appear once", inputs: 0 },
  { id: "top", name: "Highest values", inputs: 1, label: "How many" }, { id: "bottom", name: "Lowest values", inputs: 1, label: "How many" }, { id: "above", name: "Above average", inputs: 0 }, { id: "below", name: "Below average", inputs: 0 },
  { id: "blank", name: "Empty cells", inputs: 0 }, { id: "error", name: "Cells with errors", inputs: 0 }, { id: "formula", name: "A formula is TRUE", inputs: 0 },
  { id: "bar", name: "Data bars", visual: true }, { id: "scale", name: "Colour scale", visual: true }, { id: "icons", name: "Icons", visual: true },
];
export const LOOKS = [
  { id: "red", name: "Red", bg: "#fee2e2", color: "#991b1b" }, { id: "amber", name: "Amber", bg: "#fef3c7", color: "#92400e" }, { id: "green", name: "Green", bg: "#dcfce7", color: "#166534" }, { id: "blue", name: "Blue", bg: "#dbeafe", color: "#1e40af" }, { id: "violet", name: "Violet", bg: "#ede9fe", color: "#5b21b6" }, { id: "bold", name: "Bold", b: true },
];
export const SCALES = [
  { id: "rag", name: "Red to green", colors: ["#f87171", "#fde68a", "#4ade80"] }, { id: "gar", name: "Green to red", colors: ["#4ade80", "#fde68a", "#f87171"] }, { id: "blue", name: "White to blue", colors: ["#ffffff", "#93c5fd", "#2563eb"] }, { id: "violet", name: "White to violet", colors: ["#ffffff", "#c4b5fd", "#7c3aed"] },
];
export const ICON_SETS = [["arrows", "Arrows", ["▼", "▶", "▲"]], ["dots", "Traffic lights", ["●", "●", "●"]], ["stars", "Stars", ["☆", "★", "★"]]];
const ICON_COLOURS = ["#dc2626", "#d97706", "#16a34a"];

const mix = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("")}`;

// Prepares a sheet's rules once, then answers for any cell.
export function ruleStyles(calc, index) {
  const sheet = calc.sheets[index].sheet;
  if (!sheet.rules.length) return () => null;
  const ready = sheet.rules.map((rule) => {
    let facts = null;
    const learn = () => {
      if (facts) return facts;
      const used = calc.extent(index);
      const area = { ...rule.area, r2: Math.min(rule.area.r2, used.rows - 1), c2: Math.min(rule.area.c2, used.cols - 1) };
      const nums = [];
      const counts = new Map();
      eachCell(area, (r, c) => { const v = calc.read(index, r, c); if (typeof v === "number") nums.push(v); if (!empty(v) && !isErr(v)) { const key = typeof v === "string" ? v.toLowerCase() : v; counts.set(key, (counts.get(key) || 0) + 1); } });
      nums.sort((a, b) => a - b);
      facts = { nums, counts, min: nums[0], max: nums[nums.length - 1], avg: nums.reduce((a, b) => a + b, 0) / (nums.length || 1) };
      return facts;
    };
    return { rule, learn };
  });
  const bound = (value) => { const text = String(value ?? ""); if (text[0] !== "=") return numberFrom(text); const v = evaluateAt(calc, text, index, 0, 0); return typeof v === "number" ? v : null; };
  const test = ({ rule, learn }, r, c) => {
    const v = calc.read(index, r, c);
    switch (rule.type) {
      case "gt": case "lt": { const n = bound(rule.a); return typeof v === "number" && n !== null && (rule.type === "gt" ? v > n : v < n); }
      case "between": { const [a, b] = [bound(rule.a), bound(rule.b)]; return typeof v === "number" && a !== null && b !== null && v >= Math.min(a, b) && v <= Math.max(a, b); }
      case "eq": { const n = bound(rule.a); return n !== null ? v === n : !empty(v) && !isErr(v) && calc.text(index, r, c).toLowerCase() === String(rule.a || "").toLowerCase(); }
      case "contains": return Boolean(rule.a) && !empty(v) && wildcard(String(rule.a), false).test(calc.text(index, r, c));
      case "duplicate": case "unique": { if (empty(v) || isErr(v)) return false; const n = learn().counts.get(typeof v === "string" ? v.toLowerCase() : v) || 0; return rule.type === "duplicate" ? n > 1 : n === 1; }
      case "top": case "bottom": { if (typeof v !== "number") return false; const { nums } = learn(); const n = Math.min(nums.length, Math.max(1, Math.trunc(Number(rule.a) || 10))); return rule.type === "top" ? v >= nums[nums.length - n] : v <= nums[n - 1]; }
      case "above": return typeof v === "number" && v > learn().avg;
      case "below": return typeof v === "number" && v < learn().avg;
      case "blank": return empty(v);
      case "error": return isErr(v);
      case "formula": { const out = evaluateAt(calc, shiftFormula(rule.formula || "=FALSE", r - rule.area.r1, c - rule.area.c1), index, r, c); return !isErr(out) && Boolean(out) && out !== "FALSE"; }
      default: return false;
    }
  };
  return (r, c) => {
    let out = null;
    for (const item of ready) {
      const { rule, learn } = item;
      if (!inside(rule.area, r, c)) continue;
      if (rule.type === "bar" || rule.type === "scale" || rule.type === "icons") {
        const v = calc.read(index, r, c);
        if (typeof v !== "number") continue;
        const { min, max } = learn();
        const share = max === min ? 1 : (v - min) / (max - min);
        if (rule.type === "bar") { const low = Math.min(0, min); const span = Math.max(0, max) - low || 1; out = { ...out, bar: { from: (Math.min(0, v) - low) / span, size: Math.abs(v) / span, color: v < 0 ? "#f87171" : rule.color || "#93c5fd" } }; }
        else if (rule.type === "scale") { const { colors } = SCALES.find((scale) => scale.id === rule.scale) || SCALES[0]; const bg = share < 0.5 ? mix(colors[0], colors[1], share * 2) : mix(colors[1], colors[2], share * 2 - 1); out = { bg, ...out }; }
        else { const at = share >= 2 / 3 ? 2 : share >= 1 / 3 ? 1 : 0; const set = ICON_SETS.find(([id]) => id === rule.icons) || ICON_SETS[0]; out = { ...out, icon: set[2][at], iconColor: ICON_COLOURS[at] }; }
      } else if (test(item, r, c)) {
        const look = LOOKS.find((entry) => entry.id === rule.look) || LOOKS[0];
        out = { ...look, ...out };
      }
    }
    return out;
  };
}

/* ---------- checks on what is typed ---------- */

export const CHECK_TYPES = [["list", "A list of choices"], ["checkbox", "A checkbox"], ["number", "A number"], ["whole", "A whole number"], ["date", "A date"], ["length", "Text of a certain length"], ["formula", "A formula that must be TRUE"]];
export const CHECK_TESTS = [["between", "between"], ["ge", "at least"], ["le", "at most"], ["eq", "exactly"], ["ne", "anything but"]];
export const checkAt = (sheet, r, c) => [...sheet.checks].reverse().find((check) => inside(check.area, r, c)) || null;
export function checkChoices(calc, index, check) {
  if (check.source) { const out = calc.evaluate(index, 0, 0, check.source.replace(/^=/, "")); if (!Array.isArray(out)) return empty(out) || isErr(out) ? [] : [formatValue(out, undefined, calc.region).text]; return [...new Set(out.flat().filter((v) => !empty(v) && !isErr(v)).map((v) => formatValue(v, undefined, calc.region).text))]; }
  return check.list || [];
}
// Why a value is not allowed, or "" when it is.
export function checkProblem(calc, index, check, value, r, c) {
  if (empty(value) || isErr(value)) return "";
  const { type, op = "between", a, b } = check;
  if (type === "list") { const text = formatValue(value, undefined, calc.region).text; const all = checkChoices(calc, index, check); return all.some((item) => item.toLowerCase() === text.toLowerCase()) ? "" : check.message || `Choose one of: ${all.slice(0, 6).join(", ")}${all.length > 6 ? "…" : ""}`; }
  if (type === "checkbox") return typeof value === "boolean" ? "" : check.message || "This cell holds a checkbox: use TRUE or FALSE.";
  if (type === "formula") { const v = evaluateAt(calc, shiftFormula(check.formula || "=TRUE", r - check.area.r1, c - check.area.c1), index, r, c); return !isErr(v) && v ? "" : check.message || "That value isn't allowed here."; }
  const n = type === "length" ? String(value).length : value;
  const words = { number: "a number", whole: "a whole number", date: "a date", length: "text" }[type];
  const [x, y] = [numberFrom(String(a ?? ""), calc.region), numberFrom(String(b ?? ""), calc.region)];
  const say = (v) => (type === "date" && v !== null ? isoDate(v) : v);
  const [low, high] = [Math.min(x, y), Math.max(x, y)];
  const range = x === null ? "" : op === "between" && y !== null ? ` from ${say(low)} to ${say(high)}` : op === "between" ? "" : ` ${CHECK_TESTS.find(([id]) => id === op)?.[1]} ${say(x)}`;
  const wrong = check.message || (type === "length" ? `Text here must have a length${range}.` : `Enter ${words}${range}.`);
  if (typeof n !== "number" || (type === "whole" && !Number.isInteger(n))) return wrong;
  if (x === null) return "";
  const ok = op === "between" ? y === null || (n >= low && n <= high) : op === "ge" ? n >= x : op === "le" ? n <= x : op === "eq" ? n === x : n !== x;
  return ok ? "" : wrong;
}

/* ---------- pivot summaries ---------- */

export const PIVOT_SUMS = [["sum", "Sum"], ["count", "Count"], ["average", "Average"], ["max", "Largest"], ["min", "Smallest"], ["share", "% of total"]];
const total = (list, how) => {
  const nums = list.filter((v) => typeof v === "number");
  if (how === "count") return list.filter((v) => !empty(v)).length;
  if (!nums.length) return null;
  const all = nums.reduce((a, b) => a + b, 0);
  return how === "average" ? all / nums.length : how === "max" ? nums.reduce((a, b) => Math.max(a, b)) : how === "min" ? nums.reduce((a, b) => Math.min(a, b)) : all;
};
export function pivotColumns(calc, source) {
  const ref = calc.refFrom(source, 0);
  return Array.from({ length: ref.c2 - ref.c1 + 1 }, (_, i) => calc.text(ref.sheet, ref.r1, ref.c1 + i) || `Column ${i + 1}`);
}
// The cells of a summary sheet, worked out from its settings: { source, rows, column, value, how }.
export function pivotCells(calc, pivot) {
  const ref = calc.refFrom(pivot.source, 0);
  const at = (r, i) => calc.read(ref.sheet, r, ref.c1 + i);
  const heads = pivotColumns(calc, pivot.source);
  const label = (r, i) => calc.text(ref.sheet, r, ref.c1 + i) || "(empty)";
  const rows = pivot.rows.filter((i) => i < heads.length);
  const cross = pivot.column >= 0 && pivot.column < heads.length ? pivot.column : -1;
  const groups = new Map();
  const across = new Map();
  for (let r = ref.r1 + 1; r <= Math.min(ref.r2, calc.extent(ref.sheet).rows - 1); r += 1) {
    if (heads.every((_, i) => empty(at(r, i)))) continue;
    const names = rows.map((i) => label(r, i));
    const key = names.join("\u0001");
    const col = cross < 0 ? "" : label(r, cross);
    if (!groups.has(key)) groups.set(key, { names, sort: rows.map((i) => at(r, i)), cells: new Map(), all: [] });
    if (cross >= 0 && !across.has(col)) across.set(col, at(r, cross));
    const group = groups.get(key);
    const value = at(r, pivot.value);
    if (!group.cells.has(col)) group.cells.set(col, []);
    group.cells.get(col).push(value);
    group.all.push(value);
  }
  const rank = (a, b) => (empty(a) ? 1 : empty(b) ? -1 : isErr(a) || isErr(b) ? 0 : order(a, b));
  const lines = [...groups.values()].sort((a, b) => a.sort.reduce((done, v, i) => done || rank(v, b.sort[i]), 0));
  const cols = [...across].sort((a, b) => rank(a[1], b[1])).map(([name]) => name);
  const every = lines.flatMap((line) => line.all);
  const grand = total(every, "sum") || 0;
  const share = pivot.how === "share";
  const work = (list) => { const n = total(list || [], share ? "sum" : pivot.how); return share && n !== null ? (grand ? n / grand : 0) : n; };
  const from = calc.formatDown(ref.sheet, ref.r1 + 1, ref.c1 + pivot.value, ref.r2, 0);
  const format = share ? "0.0%" : pivot.how === "count" ? "#,##0" : from && !isDateCode(codeOf(from, calc.region)) ? from : pivot.how === "average" ? "#,##0.00" : from;
  const head = { b: true, bg: "#eaf0fb", color: "#1e3a8a", bb: "1px solid #94a3b8" };
  const foot = { b: true, bt: "1px solid #94a3b8" };
  const cells = {};
  const put = (r, c, v, s) => { if (v !== null && v !== undefined) cells[refOf(r, c)] = { v: typeof v === "string" && /^[=']/.test(v) ? `'${v}` : v, ...(s ? { s } : {}) }; };
  const wide = rows.length;
  const title = `${PIVOT_SUMS.find(([id]) => id === pivot.how)?.[1] || "Sum"} of ${heads[pivot.value]}`;
  rows.forEach((i, c) => put(0, c, heads[i], head));
  if (cross < 0) put(0, wide, title, { ...head, align: "right" });
  else { cols.forEach((name, i) => put(0, wide + i, name, { ...head, align: "right" })); put(0, wide + cols.length, "Total", { ...head, align: "right" }); }
  lines.forEach((line, r) => {
    line.names.forEach((name, c) => put(r + 1, c, typeof line.sort[c] === "number" ? line.sort[c] : name, typeof line.sort[c] === "number" ? { format: calc.formatDown(ref.sheet, ref.r1 + 1, ref.c1 + rows[c], ref.r2, 0), align: "left" } : undefined));
    cols.forEach((name, i) => put(r + 1, wide + i, work(line.cells.get(name)), { format }));
    put(r + 1, wide + cols.length, work(line.all), { format, ...(cross < 0 ? {} : { b: true }) });
  });
  const last = lines.length + 1;
  put(last, 0, "Grand total", foot);
  for (let c = 1; c < wide; c += 1) put(last, c, "", foot);
  cols.forEach((name, i) => put(last, wide + i, work(lines.flatMap((line) => line.cells.get(name) || [])), { ...foot, format }));
  put(last, wide + cols.length, work(every), { ...foot, format });
  return { cells, rows: last + 1, cols: wide + cols.length + 1, title };
}

/* ---------- find and replace ---------- */

export function findCells(calc, index, query, { exact = false, whole = false, formulas = false } = {}) {
  if (!query) return [];
  const flip = (text) => (exact ? text : text.toLowerCase());
  const word = flip(query);
  const hits = [];
  const { rows, cols } = calc.extent(index);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const raw = calc.raw(index, r, c);
      const text = flip(formulas && typeof raw === "string" ? raw : calc.text(index, r, c));
      if (text && (whole ? text === word : text.includes(word))) hits.push({ r, c });
    }
  }
  return hits;
}
export function replaceIn(value, query, next, { exact = false, whole = false } = {}) {
  const text = String(value ?? "");
  if (whole) return (exact ? text === query : text.toLowerCase() === query.toLowerCase()) ? next : text;
  return text.replace(new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), exact ? "g" : "gi"), () => next);
}

// Tables written out as text, with quotes where a value needs them.
export function writeTable(rows, by = ",") {
  return rows.map((row) => row.map((value) => { const text = String(value ?? ""); return text.includes(by) || /["\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text; }).join(by)).join("\r\n");
}
export function readTable(source, by) {
  const text = String(source).replace(/^\ufeff/, "");
  const sep = by || [",", ";", "\t", "|"].map((mark) => [mark, text.slice(0, 5000).split("\n", 5).reduce((n, line) => n + line.split(mark).length - 1, 0)]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = [[]];
  let cell = "";
  let quoted = false;
  let fresh = true;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) { if (ch !== '"') cell += ch; else if (text[i + 1] === '"') { cell += '"'; i += 1; } else quoted = false; }
    else if (ch === '"' && fresh) { quoted = true; fresh = false; }
    else if (ch === sep) { rows[rows.length - 1].push(cell); cell = ""; fresh = true; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i += 1; rows[rows.length - 1].push(cell); rows.push([]); cell = ""; fresh = true; }
    else { cell += ch; fresh = false; }
  }
  rows[rows.length - 1].push(cell);
  if (rows.length > 1 && rows[rows.length - 1].length === 1 && !rows[rows.length - 1][0]) rows.pop();
  return rows;
}
