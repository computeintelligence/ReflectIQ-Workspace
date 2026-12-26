import { calculate } from "../../src/lib/sheet/engine.js";
import { normalizeSheetDoc } from "../../src/lib/sheet/model.js";
import { parseRef } from "../../src/lib/sheet/refs.js";

export const cellsOf = (values) => Object.fromEntries(Object.entries(values).map(([key, v]) => [key, v !== null && typeof v === "object" ? v : { v }]));
export const book = (sheets, names = {}, region = "en-US") => normalizeSheetDoc({ version: 2, sheets: Object.entries(sheets).map(([name, values]) => ({ name, cells: cellsOf(values) })), names, region });
export const at = (calc, ref, sheet = 0) => { const p = parseRef(ref); const v = calc.read(sheet, p.row, p.col); return v?.code || v; };
export const run = (formula, values = {}, names) => at(calculate(book({ S: { ...values, Z99: formula } }, names)), "Z99");
