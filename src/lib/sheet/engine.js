// The calculation engine. A formula is read into a small tree and worked out in
// plain JavaScript — never eval — so a saved sheet can't run code. A Calc holds
// one state of the whole workbook and works out only the cells it is asked for.
import { codeOf, formatValue, isDateCode, numberFrom } from "./format.js";
import { REGISTRY } from "./functions.js";
import { MAX_COLS, MAX_ROWS, colName, parseRef, sameName, tokenize } from "./refs.js";
import { E, Ref, err, isErr, isGrid, one, order, spread, toNum, toText } from "./values.js";

/* ---------- reading ---------- */

const trees = new Map();
export function parseFormula(source) {
  let tree = trees.get(source);
  if (tree === undefined) {
    try { tree = read(source); } catch (error) { if (!isErr(error)) throw error; tree = { k: "err", v: error }; }
    if (trees.size > 200000) trees.clear();
    trees.set(source, tree);
  }
  return tree;
}

function read(source) {
  const tokens = tokenize(source);
  if (!tokens) throw E.ERROR;
  let at = 0;
  const is = (...ops) => tokens[at]?.t === "op" && ops.includes(tokens[at].v);
  const eat = (op) => { if (!is(op)) throw E.ERROR; at += 1; };
  const chain = (next, ...ops) => () => {
    let left = next();
    while (is(...ops)) { const op = tokens[at].v; at += 1; left = { k: "bin", op, l: left, r: next() }; }
    return left;
  };
  const primary = () => {
    const token = tokens[at];
    if (!token) throw E.ERROR;
    at += 1;
    if (token.t === "num" || token.t === "str") return { k: "val", v: token.v };
    if (token.t === "err") return { k: "err", v: err(token.v) };
    if (token.t === "ref") { if (is("#")) { at += 1; return { k: "spill", ref: token.ref }; } return { k: "ref", ref: token.ref }; }
    if (token.t === "word") {
      if (is("(")) {
        at += 1;
        const args = [];
        if (!is(")")) {
          for (;;) {
            args.push(is(",", ";", ")") ? { k: "missing" } : expression());
            if (!is(",", ";")) break;
            at += 1;
          }
        }
        eat(")");
        return { k: "call", name: token.v.toUpperCase().replace(/^_XLFN\.(_XLWS\.)?/, ""), args };
      }
      if (/^(true|false)$/i.test(token.v)) return { k: "val", v: token.v.toLowerCase() === "true" };
      return { k: "name", v: token.v };
    }
    if (token.v === "(") { const inner = expression(); eat(")"); return inner; }
    if (token.v === "{") {
      const rows = [[]];
      while (!is("}")) {
        const minus = is("-");
        if (minus) at += 1;
        const node = primary();
        if (node.k !== "val" && node.k !== "err") throw E.ERROR;
        rows[rows.length - 1].push(minus ? -toNum(node.v) : node.v);
        if (is(",")) at += 1;
        else if (is(";")) { at += 1; rows.push([]); } else if (!is("}")) throw E.ERROR;
      }
      eat("}");
      return { k: "val", v: rows };
    }
    throw E.ERROR;
  };
  const percent = () => { let node = primary(); while (is("%")) { at += 1; node = { k: "pct", x: node }; } return node; };
  const unary = () => { if (is("-", "+")) { const op = tokens[at].v; at += 1; return { k: op === "-" ? "neg" : "pos", x: unary() }; } return percent(); };
  const expression = chain(chain(chain(chain(chain(unary, "^"), "*", "/"), "+", "-"), "&"), "=", "<>", "<", ">", "<=", ">=");
  const tree = expression();
  if (at < tokens.length) throw E.ERROR;
  return tree;
}

const OPS = {
  "+": (a, b) => toNum(a) + toNum(b),
  "-": (a, b) => { const [x, y] = [toNum(a), toNum(b)]; const out = x - y; return Math.abs(out) < Math.abs(x) * 1e-15 ? 0 : out; },
  "*": (a, b) => toNum(a) * toNum(b),
  "/": (a, b) => { const y = toNum(b); const x = toNum(a); if (!y) throw E.DIV; return x / y; },
  "^": (a, b) => { const out = toNum(a) ** toNum(b); if (!Number.isFinite(out)) throw E.NUM; return out; },
  "&": (a, b) => toText(a) + toText(b),
  "=": (a, b) => order(a, b) === 0,
  "<>": (a, b) => order(a, b) !== 0,
  "<": (a, b) => order(a, b) < 0,
  ">": (a, b) => order(a, b) > 0,
  "<=": (a, b) => order(a, b) <= 0,
  ">=": (a, b) => order(a, b) >= 0,
};

/* ---------- a workbook being worked out ---------- */

const STEP = 1024;
const keyOf = (r, c) => r * STEP + c;

// The cells of a sheet by number rather than by name, kept while they don't change.
const indexes = new WeakMap();
function indexOf(cells) {
  let index = indexes.get(cells);
  if (!index) {
    index = { map: new Map(), rows: 0, cols: 0, arrays: false };
    Object.keys(cells).forEach((name) => {
      const at = parseRef(name);
      if (!at || at.row >= MAX_ROWS || at.col >= MAX_COLS) return;
      const cell = cells[name];
      index.map.set(keyOf(at.row, at.col), cell);
      if (cell?.v === undefined || cell.v === "" || cell.v === null) return;
      if (at.row >= index.rows) index.rows = at.row + 1;
      if (at.col >= index.cols) index.cols = at.col + 1;
    });
    indexes.set(cells, index);
  }
  return index;
}

const DATES = new Set(["TODAY", "DATE", "EDATE", "EOMONTH", "WORKDAY", "DATEVALUE"]);
const CARRY = new Set(["SUM", "AVERAGE", "MIN", "MAX", "SUMIF", "SUMIFS", "AVERAGEIF", "AVERAGEIFS", "MINIFS", "MAXIFS", "MEDIAN", "LARGE", "SMALL", "ROUND", "ROUNDUP", "ROUNDDOWN", "ABS", "IF", "IFERROR", "VLOOKUP", "XLOOKUP", "INDEX", "SORT", "FILTER", "UNIQUE", "SUBTOTAL", "TAKE", "DROP"]);
const MONEY = { PMT: 1, IPMT: 1, PPMT: 1, FV: 1, PV: 1, NPV: 1, XNPV: 1, SLN: 1, SYD: 1, DDB: 1 };
const VALUE_ARG = { SUMIF: 2, AVERAGEIF: 2, IF: 1, XLOOKUP: 2 };

export class Calc {
  constructor(doc, prior, kept) {
    this.doc = doc;
    // With manual calculation, formulas that haven't changed keep their last answer.
    this.kept = kept ? doc.sheets.map((sheet) => { const at = kept.doc.sheets.findIndex((old) => old.id === sheet.id); return at < 0 ? null : (r, c, raw) => (kept.raw(at, r, c) === raw ? { value: kept.read(at, r, c) } : null); }) : null;
    this.region = doc.region;
    this.names = new Map(Object.entries(doc.names || {}).map(([name, target]) => [name.toLowerCase(), target]));
    this.sheets = doc.sheets.map((sheet, i) => ({
      sheet, i, index: indexOf(sheet.cells), values: new Map(), running: new Set(), spills: new Map(), before: prior?.sheets[i]?.spills || new Map(),
    }));
    this.depth = 0;
    this.stack = [];
  }

  sheetIndex(name, home) {
    if (!name) return home;
    const at = this.doc.sheets.findIndex((sheet) => sameName(sheet.name, name));
    if (at < 0) throw E.REF;
    return at;
  }

  raw(sheet, r, c) { return this.sheets[sheet].index.map.get(keyOf(r, c))?.v; }

  // The value of one cell: null when it is empty.
  read(sheet, r, c) {
    const book = this.sheets[sheet];
    const key = keyOf(r, c);
    if (book.values.has(key)) return book.values.get(key);
    const raw = book.index.map.get(key)?.v;
    if (raw === undefined || raw === null || raw === "") {
      const spill = book.spills.get(key) || book.before.get(key);
      if (!spill) return null;
      if (!book.spills.has(key)) {
        // Known from the last pass: work out where it spills from first.
        if (book.running.has(spill.anchor)) return spill.value;
        this.read(sheet, Math.floor(spill.anchor / STEP), spill.anchor % STEP);
        return book.spills.get(key)?.value ?? null;
      }
      return spill.value;
    }
    if (typeof raw !== "string") { book.values.set(key, raw); return raw; }
    if (raw[0] === "'") { const text = raw.slice(1); book.values.set(key, text); return text; }
    if (raw[0] !== "=" || raw.length < 2) {
      const n = /^\s*[-+]?[\d.]/.test(raw) && book.index.map.get(key).s?.format !== "@" && book.index.map.get(key).s?.format !== "text" ? Number(raw) : NaN;
      const value = Number.isFinite(n) ? n : raw;
      book.values.set(key, value);
      return value;
    }
    const old = this.kept?.[sheet]?.(r, c, raw);
    if (old) { book.values.set(key, old.value); return old.value; }
    if (book.running.has(key)) return E.CIRC;
    if (this.depth > 120) this.settle(sheet, r, c);
    if (book.values.has(key)) return book.values.get(key);
    book.running.add(key);
    this.depth += 1;
    const value = this.finish(book, r, c, key, this.evaluate(sheet, r, c, raw.slice(1)));
    this.depth -= 1;
    book.running.delete(key);
    book.values.set(key, value);
    return value;
  }

  evaluate(sheet, r, c, source) {
    const ctx = new Context(this, sheet, r, c, null);
    let result = ctx.run(parseFormula(source));
    if (result instanceof Ref) result = result.single ? result.first() : result.grid();
    return result;
  }

  // A long chain of cells is worked out from its far end, so ten thousand
  // running balances don't run ten thousand calls deep.
  settle(sheet, r, c) {
    const book = this.sheets[sheet];
    const todo = [keyOf(r, c)];
    const open = new Set();
    const depth = this.depth;
    while (todo.length) {
      const key = todo[todo.length - 1];
      const raw = book.index.map.get(key)?.v;
      if (book.values.has(key) || typeof raw !== "string" || raw[0] !== "=" || book.running.has(key)) { todo.pop(); continue; }
      if (open.has(key)) {
        todo.pop();
        this.depth = 0;
        this.read(sheet, Math.floor(key / STEP), key % STEP);
        this.depth = depth;
        continue;
      }
      open.add(key);
      (tokenize(raw.slice(1)) || []).forEach(({ t, ref }) => {
        if (t !== "ref" || (ref.sheet && !sameName(ref.sheet, book.sheet.name))) return;
        const last = Math.min(ref.b.r, book.index.rows - 1);
        for (let row = ref.a.r; row <= last; row += 1) {
          for (let col = ref.a.c; col <= Math.min(ref.b.c, book.index.cols - 1); col += 1) {
            const next = keyOf(row, col);
            if (!book.values.has(next) && !open.has(next) && String(book.index.map.get(next)?.v ?? "")[0] === "=") todo.push(next);
          }
        }
      });
    }
  }

  // A grid answer fills the cells beside its formula, unless something is there.
  finish(book, r, c, key, result) {
    if (!isGrid(result)) return result === null || result === undefined ? 0 : typeof result === "number" && !Number.isFinite(result) ? E.NUM : result;
    const [rows, cols] = [result.length, result[0]?.length || 0];
    if (!rows || !cols) return E.CALC;
    if (rows === 1 && cols === 1) return result[0][0] ?? 0;
    if (r + rows > MAX_ROWS || c + cols > MAX_COLS) return E.SPILL;
    for (let i = 0; i < rows; i += 1) {
      for (let j = 0; j < cols; j += 1) {
        if (!i && !j) continue;
        const at = keyOf(r + i, c + j);
        const raw = book.index.map.get(at)?.v;
        if ((raw !== undefined && raw !== null && raw !== "") || (book.spills.has(at) && book.spills.get(at).anchor !== key)) return E.SPILL;
      }
    }
    for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) if (i || j) book.spills.set(keyOf(r + i, c + j), { value: result[i][j] ?? 0, anchor: key });
    book.spillRows = Math.max(book.spillRows || 0, r + rows);
    book.spillCols = Math.max(book.spillCols || 0, c + cols);
    this.arrays = true;
    return result[0][0] ?? 0;
  }

  extent(sheet) {
    const { index, before, spillRows = 0, spillCols = 0 } = this.sheets[sheet];
    let [rows, cols] = [Math.max(index.rows, spillRows), Math.max(index.cols, spillCols)];
    before.forEach((_, key) => { rows = Math.max(rows, Math.floor(key / STEP) + 1); cols = Math.max(cols, (key % STEP) + 1); });
    return { rows, cols };
  }

  grid({ sheet, r1, c1, r2, c2 }) {
    let [rows, cols] = [r2, c2];
    if (r2 - r1 > 5000 || c2 - c1 > 200) { const used = this.extent(sheet); rows = Math.max(r1, Math.min(r2, used.rows - 1)); cols = Math.max(c1, Math.min(c2, used.cols - 1)); }
    const out = [];
    for (let r = r1; r <= rows; r += 1) { const line = []; for (let c = c1; c <= cols; c += 1) line.push(this.read(sheet, r, c)); out.push(line); }
    return out;
  }

  spillArea(sheet, r, c) {
    this.read(sheet, r, c);
    const anchor = keyOf(r, c);
    let [r2, c2] = [r, c];
    this.sheets[sheet].spills.forEach((spill, key) => { if (spill.anchor === anchor) { r2 = Math.max(r2, Math.floor(key / STEP)); c2 = Math.max(c2, key % STEP); } });
    return { r1: r, c1: c, r2, c2 };
  }

  rowHidden(sheet, r, alsoByHand) {
    const { filtered, hiddenRows } = this.sheets[sheet].sheet;
    return Boolean(filtered?.[r] || (alsoByHand && hiddenRows?.[r]));
  }

  isSubtotal(sheet, r, c) { return /^=\s*SUBTOTAL\(/i.test(String(this.raw(sheet, r, c) ?? "")); }

  named(word, home) {
    const target = this.names.get(String(word).toLowerCase());
    return target === undefined ? null : this.refFrom(target, home);
  }

  refFrom(text, home) {
    const body = String(text).trim().replace(/^=/, "");
    const tokens = tokenize(body);
    let ref = tokens?.length === 1 && tokens[0].t === "ref" ? tokens[0].ref : null;
    if (!ref) {
      // Older names saved a sheet such as My Sheet!A1 without quotes.
      const bang = body.lastIndexOf("!");
      const tail = bang > 0 ? tokenize(body.slice(bang + 1)) : null;
      if (tail?.length === 1 && tail[0].t === "ref") ref = { ...tail[0].ref, sheet: body.slice(0, bang).replace(/^'|'$/g, "").replace(/''/g, "'") };
    }
    if (!ref) throw E.REF;
    return this.toRef(ref, home);
  }

  toRef(ref, home) {
    const [a, b] = [ref.a, ref.b];
    if (a.r >= MAX_ROWS || b.r >= MAX_ROWS || a.c >= MAX_COLS || b.c >= MAX_COLS) throw E.REF;
    return new Ref(this, this.sheetIndex(ref.sheet, home), Math.min(a.r, b.r), Math.min(a.c, b.c), Math.max(a.r, b.r), Math.max(a.c, b.c));
  }

  /* ---------- what the page shows ---------- */

  format(sheet, r, c, hops = 0) {
    const cell = this.sheets[sheet].index.map.get(keyOf(r, c));
    if (cell?.s?.format) return cell.s.format;
    if (hops > 6) return undefined;
    if (typeof cell?.v === "string" && cell.v[0] === "=") return this.implied(parseFormula(cell.v.slice(1)), sheet, hops);
    const spill = this.sheets[sheet].spills.get(keyOf(r, c));
    if (spill) {
      const [ar, ac] = [Math.floor(spill.anchor / STEP), spill.anchor % STEP];
      const raw = this.raw(sheet, ar, ac);
      const tree = parseFormula(String(raw).slice(1));
      const from = tree.k === "call" && CARRY.has(tree.name) && tree.args[0]?.k === "ref" ? tree.args[0].ref : null;
      if (from) { try { const ref = this.toRef(from, sheet); return this.formatDown(ref.sheet, ref.r1, Math.min(ref.c2, ref.c1 + c - ac), ref.r2, hops + 1); } catch { return undefined; } }
      return this.format(sheet, ar, ac, hops + 1);
    }
    return undefined;
  }

  // The format of a column of cells is the first one found on a number in it.
  formatDown(sheet, r1, c, r2, hops) {
    for (let r = r1; r <= Math.min(r2, r1 + 4); r += 1) { const found = this.format(sheet, r, c, hops); if (found) return found; }
    return undefined;
  }

  // A formula without a format of its own borrows one from what it adds up.
  implied(tree, sheet, hops) {
    if (tree.k === "ref") { try { const ref = this.toRef(tree.ref, sheet); return this.formatDown(ref.sheet, ref.r1, ref.c1, ref.r2, hops + 1); } catch { return undefined; } }
    if (tree.k === "neg" || tree.k === "pos") return this.implied(tree.x, sheet, hops);
    if (tree.k === "call") {
      if (DATES.has(tree.name)) return "date";
      if (tree.name === "NOW") return "datetime";
      if (tree.name === "TIME" || tree.name === "TIMEVALUE") return "time";
      if (MONEY[tree.name]) return "currency";
      if (tree.name === "IRR" || tree.name === "XIRR" || tree.name === "RATE") return "0.00%";
      if (tree.name === "VLOOKUP" && tree.args[1]?.k === "ref" && tree.args[2]?.k === "val") { const { ref } = tree.args[1]; const col = ref.a.c + Number(tree.args[2].v) - 1; return this.implied({ k: "ref", ref: { ...ref, a: { ...ref.a, c: col }, b: { ...ref.b, c: col } } }, sheet, hops); }
      if (CARRY.has(tree.name)) { const arg = tree.args[tree.name === "SUBTOTAL" ? 1 : VALUE_ARG[tree.name] ?? 0] || tree.args[0]; return arg ? this.implied(arg, sheet, hops) : undefined; }
      return undefined;
    }
    if (tree.k === "bin" && "+-*/".includes(tree.op)) {
      const [a, b] = [this.implied(tree.l, sheet, hops), this.implied(tree.r, sheet, hops)];
      const [da, db] = [a, b].map((format) => Boolean(format) && isDateCode(codeOf(format, this.region)));
      if (da && db) return undefined;
      if (da || db) return tree.op === "+" || tree.op === "-" ? (da ? a : b) : undefined;
      if (tree.op === "/") return a && !b ? a : undefined;
      const share = (format) => Boolean(format) && codeOf(format, this.region).includes("%");
      if (tree.op === "*") return a && !share(a) ? a : b && !share(b) ? b : undefined;
      return a || b;
    }
    return undefined;
  }

  show(sheet, r, c) { return formatValue(this.read(sheet, r, c), this.format(sheet, r, c), this.region); }
  text(sheet, r, c) { return this.show(sheet, r, c).text; }

  errors(sheet) {
    const out = [];
    this.sheets[sheet].index.map.forEach((cell, key) => {
      if (typeof cell?.v !== "string" || cell.v[0] !== "=") return;
      const [r, c] = [Math.floor(key / STEP), key % STEP];
      const value = this.read(sheet, r, c);
      if (isErr(value)) out.push({ key: `${colName(c)}${r + 1}`, r, c, code: value.code });
    });
    return out;
  }

  runAll() {
    this.sheets.forEach((book, sheet) => book.index.map.forEach((cell, key) => { if (typeof cell?.v === "string" && cell.v[0] === "=") this.read(sheet, Math.floor(key / STEP), key % STEP); }));
    return this;
  }
}

class Context {
  constructor(calc, sheet, r, c, scope) { this.calc = calc; this.sheet = sheet; this.r = r; this.c = c; this.scope = scope; this.region = calc.region; }
  with(name, value) { return new Context(this.calc, this.sheet, this.r, this.c, { name: name.toLowerCase(), value, up: this.scope }); }
  refFrom(text) { return this.calc.named(text, this.sheet) || this.calc.refFrom(text, this.sheet); }

  // Always answers with a value; a problem comes back as an error value.
  run(node) {
    try { return this.work(node); } catch (error) {
      if (isErr(error)) return error;
      if (error instanceof RangeError) return E.NUM;
      throw error;
    }
  }

  work(node) {
    switch (node.k) {
      case "val": return node.v;
      case "err": return node.v;
      case "missing": return undefined;
      case "ref": return this.calc.toRef(node.ref, this.sheet);
      case "spill": { const ref = this.calc.toRef(node.ref, this.sheet); const area = this.calc.spillArea(ref.sheet, ref.r1, ref.c1); return new Ref(this.calc, ref.sheet, area.r1, area.c1, area.r2, area.c2); }
      case "name": {
        const word = node.v.toLowerCase();
        for (let scope = this.scope; scope; scope = scope.up) if (scope.name === word) return scope.value;
        const found = this.calc.named(node.v, this.sheet);
        if (!found) throw E.NAME;
        return found;
      }
      case "neg": return spread([this.run(node.x)], ([v]) => -toNum(v));
      case "pos": return this.run(node.x);
      case "pct": return spread([this.run(node.x)], ([v]) => toNum(v) / 100);
      case "bin": return spread([this.run(node.l), this.run(node.r)], ([a, b]) => { if (isErr(a)) throw a; if (isErr(b)) throw b; return OPS[node.op](a, b); });
      case "call": {
        const found = REGISTRY[node.name];
        if (!found) throw E.NAME;
        if (found.kind === "lazy") return found.run(node.args, this);
        return found.run(node.args.map((arg) => this.run(arg)), this);
      }
      default: throw E.ERROR;
    }
  }
}

// Works out a workbook. Formulas that fill several cells can feed one another,
// so those workbooks are run again until nothing moves.
const SPREADS = /(FILTER|SORT|SORTBY|UNIQUE|SEQUENCE|TRANSPOSE|TEXTSPLIT|TAKE|DROP|VSTACK|HSTACK)\s*\(|[A-Z]\d*:\$?[A-Z]+\$?\d*\)*\s*[-+*/&=<>^]|[-+*/&=<>^]\s*\(*\$?[A-Z]+\$?\d*:/i;
const spreads = new WeakMap();
const mayS = (cells) => {
  if (!spreads.has(cells)) spreads.set(cells, Object.values(cells).some((cell) => typeof cell?.v === "string" && cell.v[0] === "=" && (SPREADS.test(cell.v) || /^=\s*('[^']+'!|\w+!)?\$?[A-Z]+\$?\d*:/i.test(cell.v) || /\b(IF|INDEX|XLOOKUP|OFFSET|INDIRECT|LET)\s*\(/i.test(cell.v))));
  return spreads.get(cells);
};
export function calculate(doc, kept) {
  let calc = new Calc(doc, kept, kept);
  if (kept) return calc.runAll();
  if (!doc.sheets.some((sheet) => mayS(sheet.cells))) return calc;
  calc.runAll();
  if (!calc.arrays) return calc;
  const shape = (item) => item.sheets.map((book) => [...book.spills].map(([key, { value }]) => `${key}:${isErr(value) ? value.code : value}`).join()).join("|");
  let last = "";
  for (let i = 0; i < 6; i += 1) {
    const now = shape(calc);
    if (now === last) break;
    last = now;
    calc = new Calc(doc, calc).runAll();
  }
  return calc;
}

// One formula on its own, as if it sat in a cell. Used for rules and previews.
export function evaluateAt(calc, source, sheet, r, c) {
  const value = calc.evaluate(sheet, r, c, String(source).replace(/^=/, ""));
  return isGrid(value) ? value[0]?.[0] ?? null : value;
}
export const scalar = (value) => { try { return one(value); } catch (error) { return error; } };
export { isErr, numberFrom };
