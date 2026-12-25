// The spreadsheet model: sheets, cells, formulas and the display formatting.
// A saved document is plain JSON, so it rides along in the file's snapshot.

import { FormulaError, colIndex, colName, evaluateFormula } from "./sheet-formula";

export { colIndex, colName };

export const DEFAULT_ROWS = 100;
export const DEFAULT_COLS = 26;

export const FORMATS = [
  { id: "general", label: "General" },
  { id: "number", label: "Number" },
  { id: "currency", label: "Currency" },
  { id: "percent", label: "Percent" },
];

export function refOf(row, col) {
  return `${colName(col)}${row + 1}`;
}

export function parseRef(ref) {
  const match = String(ref || "").match(/^([A-Z]+)(\d+)$/);
  if (!match) return null;
  return { col: colIndex(match[1]), row: Number(match[2]) - 1 };
}

export function blankSheet(name = "Sheet1") {
  return {
    id: `s_${Math.random().toString(36).slice(2, 9)}`,
    name,
    rows: DEFAULT_ROWS,
    cols: DEFAULT_COLS,
    cells: {},
  };
}

export function normalizeSheetDoc(snapshot) {
  if (snapshot && Array.isArray(snapshot.sheets) && snapshot.sheets.length) {
    const sheets = snapshot.sheets.map((sheet, index) => ({
      id: sheet?.id || `s${index}`,
      name: sheet?.name || `Sheet${index + 1}`,
      rows: Math.max(20, Number(sheet?.rows) || DEFAULT_ROWS),
      cols: Math.max(8, Number(sheet?.cols) || DEFAULT_COLS),
      cells: sheet?.cells && typeof sheet.cells === "object" ? sheet.cells : {},
    }));
    const active = Math.min(Math.max(0, Number(snapshot.active) || 0), sheets.length - 1);
    const names = snapshot.names && typeof snapshot.names === "object" ? snapshot.names : {};
    return { version: 1, active, sheets, names };
  }
  return { version: 1, active: 0, sheets: [blankSheet()], names: {} };
}

export function displayValue(value, format) {
  if (value === "" || value == null) return "";
  if (typeof value !== "number" || !Number.isFinite(value)) return String(value);
  if (format === "number") return value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  if (format === "currency") {
    return value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
  }
  if (format === "percent") {
    return `${(value * 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}%`;
  }
  return String(Math.round(value * 1e10) / 1e10);
}

// Every cell resolves once: text stays text, numbers become numbers, and a
// formula is evaluated against the sheet as it stands right now. Other sheets in
// the same document answer cross-sheet references, and defined names answer by
// name.
export function computeSheet(sheet, siblings, names) {
  const book = Array.isArray(siblings) && siblings.length ? siblings : [sheet];
  const cache = new Map();
  const running = new Set();

  const find = (name) =>
    book.find((item) => String(item?.name || "").toLowerCase() === String(name || "").toLowerCase()) || null;

  const named = (word) => {
    const key = Object.keys(names || {}).find((name) => name.toLowerCase() === String(word).toLowerCase());
    if (!key) return null;
    const target = String(names[key] || "").trim();
    const bang = target.lastIndexOf("!");
    const sheetName = bang >= 0 ? target.slice(0, bang) : null;
    const body = bang >= 0 ? target.slice(bang + 1) : target;
    const [startText, endText] = body.split(":");
    const start = parseRef(startText);
    if (!start) return null;
    const end = endText ? parseRef(endText) : null;
    if (!end) return { kind: "cell", row: start.row, col: start.col, sheet: sheetName };
    return { kind: "range", from: start, to: end, sheet: sheetName };
  };

  function computeOne(target) {
    const key = String(target?.name || "").toLowerCase();
    if (cache.has(key)) return cache.get(key);
    if (running.has(key)) return { values: {}, errors: {}, display: {} };
    running.add(key);
    const result = computeSingle(target);
    running.delete(key);
    cache.set(key, result);
    return result;
  }

  function computeSingle(target) {
    const values = {};
    const errors = {};
    const display = {};
    const done = new Set();
    const visiting = new Set();

    const read = (row, col, sheetName) => {
      if (row < 0 || col < 0) return "";
      const own = !sheetName || String(sheetName).toLowerCase() === String(target.name || "").toLowerCase();
      if (own) return resolve(refOf(row, col));
      const other = find(sheetName);
      if (!other) throw new FormulaError("#REF!");
      return computeOne(other).values[refOf(row, col)] ?? "";
    };

    const rectangle = (from, to, sheetName) => {
      const rows = [];
      const top = Math.min(from.row, to.row);
      const bottom = Math.max(from.row, to.row);
      const left = Math.min(from.col, to.col);
      const right = Math.max(from.col, to.col);
      for (let row = top; row <= bottom && row - top < 5000; row += 1) {
        const line = [];
        for (let col = left; col <= right && col - left < 200; col += 1) line.push(read(row, col, sheetName));
        rows.push(line);
      }
      return rows;
    };

    const resolve = (key) => {
      if (done.has(key)) return values[key] ?? "";
      if (visiting.has(key)) throw new FormulaError("#CIRC!");
      const cell = target.cells[key];
      if (!cell || cell.v === "" || cell.v == null) {
        done.add(key);
        values[key] = "";
        return "";
      }
      const raw = String(cell.v);
      if (!raw.startsWith("=")) {
        const trimmed = raw.trim();
        const numeric = trimmed !== "" && Number.isFinite(Number(trimmed)) ? Number(trimmed) : raw;
        done.add(key);
        values[key] = numeric;
        return numeric;
      }
      visiting.add(key);
      try {
        const result = evaluateFormula(raw.slice(1), {
          cell: ({ row, col, sheet: sheetName }) => read(row, col, sheetName),
          range: (from, to, sheetName) => rectangle(from, to, sheetName).flat(),
          matrix: (from, to, sheetName) => rectangle(from, to, sheetName),
          name: named,
        });
        done.add(key);
        values[key] = result;
        return result;
      } catch (error) {
        done.add(key);
        values[key] = "";
        errors[key] = error instanceof FormulaError ? error.message : "#ERROR!";
        throw error;
      } finally {
        visiting.delete(key);
      }
    };

    Object.keys(target.cells).forEach((key) => {
      try {
        resolve(key);
      } catch {
        /* the message is kept in errors */
      }
    });

    Object.keys(target.cells).forEach((key) => {
      display[key] = errors[key] || displayValue(values[key], target.cells[key]?.s?.format);
    });

    return { values, errors, display };
  }

  return computeOne(sheet);
}

export function boundsOf(sel) {
  return {
    top: Math.min(sel.r, sel.r2),
    bottom: Math.max(sel.r, sel.r2),
    left: Math.min(sel.c, sel.c2),
    right: Math.max(sel.c, sel.c2),
  };
}

export function statsOf(computed, bounds) {
  let sum = 0;
  let count = 0;
  for (let row = bounds.top; row <= bounds.bottom; row += 1) {
    for (let col = bounds.left; col <= bounds.right; col += 1) {
      const value = computed.values[refOf(row, col)];
      if (typeof value === "number" && Number.isFinite(value)) {
        sum += value;
        count += 1;
      }
    }
  }
  return { sum, count, average: count ? sum / count : 0 };
}

function remap(cells, move) {
  const next = {};
  Object.entries(cells).forEach(([key, cell]) => {
    const at = parseRef(key);
    if (!at) return;
    const to = move(at);
    if (!to || to.row < 0 || to.col < 0) return;
    next[refOf(to.row, to.col)] = cell;
  });
  return next;
}

export function insertRows(sheet, at, count = 1) {
  return {
    ...sheet,
    rows: sheet.rows + count,
    cells: remap(sheet.cells, (point) => ({ row: point.row >= at ? point.row + count : point.row, col: point.col })),
  };
}

export function deleteRows(sheet, at, count = 1) {
  return {
    ...sheet,
    rows: Math.max(10, sheet.rows - count),
    cells: remap(sheet.cells, (point) => {
      if (point.row >= at && point.row < at + count) return null;
      return { row: point.row >= at + count ? point.row - count : point.row, col: point.col };
    }),
  };
}

export function insertCols(sheet, at, count = 1) {
  return {
    ...sheet,
    cols: sheet.cols + count,
    cells: remap(sheet.cells, (point) => ({ row: point.row, col: point.col >= at ? point.col + count : point.col })),
  };
}

export function deleteCols(sheet, at, count = 1) {
  return {
    ...sheet,
    cols: Math.max(6, sheet.cols - count),
    cells: remap(sheet.cells, (point) => {
      if (point.col >= at && point.col < at + count) return null;
      return { row: point.row, col: point.col >= at + count ? point.col - count : point.col };
    }),
  };
}