// Values inside a formula: numbers, text, TRUE/FALSE, null for an empty cell,
// an error, a Ref to cells, or a grid (an array of rows).
import { general, numberFrom } from "./format.js";

export class FormulaError extends Error {
  constructor(code) { super(code); this.code = code; }
  toString() { return this.code; }
}
const made = {};
export const err = (code) => (made[code] ||= new FormulaError(code));
export const E = { DIV: err("#DIV/0!"), NA: err("#N/A"), NAME: err("#NAME?"), NUM: err("#NUM!"), REF: err("#REF!"), VALUE: err("#VALUE!"), CIRC: err("#CIRC!"), SPILL: err("#SPILL!"), CALC: err("#CALC!"), ERROR: err("#ERROR!") };
export const isErr = (value) => value instanceof FormulaError;

export class Ref {
  constructor(calc, sheet, r1, c1, r2, c2) { Object.assign(this, { calc, sheet, r1, c1, r2, c2 }); }
  get single() { return this.r1 === this.r2 && this.c1 === this.c2; }
  grid() { return this.calc.grid(this); }
  first() { return this.calc.read(this.sheet, this.r1, this.c1); }
}

export const isGrid = Array.isArray;
export const gridOf = (value) => (value instanceof Ref ? value.grid() : isGrid(value) ? value : [[value]]);
export const flat = (value) => { const grid = gridOf(value); return grid.length === 1 ? grid[0] : [].concat(...grid); };
export function one(value) {
  const v = value instanceof Ref ? value.first() : isGrid(value) ? value[0]?.[0] : value;
  if (isErr(v)) throw v;
  return v ?? null;
}
export function toNum(value) {
  if (typeof value === "number") return value;
  if (value === null || value === undefined) return 0;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (isErr(value)) throw value;
  const n = numberFrom(value);
  if (n === null) throw E.VALUE;
  return n;
}
export function toText(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  if (isErr(value)) throw value;
  return general(value);
}
export function toBool(value) {
  if (typeof value === "boolean") return value;
  if (value === null || value === undefined) return false;
  if (typeof value === "number") return value !== 0;
  if (isErr(value)) throw value;
  if (/^true$/i.test(value)) return true;
  if (/^false$/i.test(value)) return false;
  throw E.VALUE;
}
export const N = (value, fallback) => (value === undefined && fallback !== undefined ? fallback : toNum(one(value)));
export const T = (value, fallback) => (value === undefined && fallback !== undefined ? fallback : toText(one(value)));
export const B = (value, fallback) => (value === undefined && fallback !== undefined ? fallback : toBool(one(value)));

// Every number in the arguments. Text inside a range is skipped, as people
// expect of SUM; a value written straight into the formula has to be a number.
export function numbers(args) {
  const out = [];
  args.forEach((arg) => {
    if (arg instanceof Ref || isGrid(arg)) {
      gridOf(arg).forEach((row) => row.forEach((v) => { if (typeof v === "number") out.push(v); else if (isErr(v)) throw v; }));
    } else if (arg !== undefined) out.push(toNum(arg));
  });
  return out;
}

const KIND = { number: 1, string: 2, boolean: 3 };
export function order(a, b) {
  let x = a ?? null;
  let y = b ?? null;
  if (isErr(x)) throw x;
  if (isErr(y)) throw y;
  if (x === null && y === null) return 0;
  if (x === null) x = typeof y === "string" ? "" : typeof y === "boolean" ? false : 0;
  if (y === null) y = typeof x === "string" ? "" : typeof x === "boolean" ? false : 0;
  if (typeof x !== typeof y) return KIND[typeof x] - KIND[typeof y];
  if (typeof x === "string") { x = x.toLowerCase(); y = y.toLowerCase(); return x === y ? 0 : x.localeCompare(y, "en") || (x < y ? -1 : 1); }
  return x === y ? 0 : x < y ? -1 : 1;
}

export function wildcard(pattern, whole = true) {
  let source = "";
  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern[i];
    if (ch === "~" && /[*?~]/.test(pattern[i + 1] || "")) { i += 1; source += `\\${pattern[i]}`; }
    else if (ch === "*") source += "[\\s\\S]*";
    else if (ch === "?") source += "[\\s\\S]";
    else source += ch.replace(/[.+^${}()|[\]\\/]/g, "\\$&");
  }
  return new RegExp(whole ? `^${source}$` : source, "i");
}

// ">10", "<>done", "Jo*" or a plain value, as a test.
export function criteria(raw) {
  const value = one(raw);
  if (typeof value !== "string") return (v) => (value === null ? v === 0 : v === value);
  const [, op = "=", rest] = value.match(/^(<=|>=|<>|<|>|=)?([\s\S]*)$/);
  const n = numberFrom(rest);
  if (rest === "") return op === "<>" ? (v) => v !== null && v !== "" && v !== undefined : op === "=" ? (v) => v === null || v === undefined || v === "" : () => false;
  if (op === "=" || op === "<>") {
    const like = wildcard(rest);
    const same = (v) => (n !== null && (typeof v === "number" || typeof v === "string") ? v === n || (typeof v === "string" && numberFrom(v) === n) : typeof v === "boolean" ? toText(v) === rest.toUpperCase() : typeof v === "string" && like.test(v));
    return op === "=" ? same : (v) => !same(v);
  }
  const target = n === null ? rest : n;
  return (v) => {
    if (typeof v !== typeof target) return false;
    const rank = order(v, target);
    return op === "<" ? rank < 0 : op === ">" ? rank > 0 : op === "<=" ? rank <= 0 : rank >= 0;
  };
}

// Runs a one-cell function over whole grids, cell by cell.
export function spread(args, run) {
  const wide = args.map((arg) => (arg instanceof Ref ? (arg.single ? arg.first() : arg.grid()) : arg));
  if (!wide.some(isGrid)) return run(wide);
  const rows = Math.max(...wide.map((arg) => (isGrid(arg) ? arg.length : 1)));
  const cols = Math.max(...wide.map((arg) => (isGrid(arg) ? arg[0]?.length || 0 : 1)));
  const pick = (arg, r, c) => {
    if (!isGrid(arg)) return arg;
    const row = arg.length === 1 ? arg[0] : arg[r];
    if (!row) return E.NA;
    return row.length === 1 ? row[0] : c < row.length ? row[c] : E.NA;
  };
  return Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (__, c) => {
    try { return run(wide.map((arg) => pick(arg, r, c))); } catch (error) { if (isErr(error)) return error; throw error; }
  }));
}
