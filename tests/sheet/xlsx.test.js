import assert from "node:assert/strict";
import { test } from "node:test";
import { calculate } from "../../src/lib/sheet/engine.js";
import { merge, withSheet } from "../../src/lib/sheet/model.js";
import { parseArea } from "../../src/lib/sheet/refs.js";
import { readXlsx } from "../../src/lib/sheet/xlsx-read.js";
import { excelFormula, writeXlsx } from "../../src/lib/sheet/xlsx-write.js";
import { at, book } from "./helpers.js";

test("newer functions are written the way Excel stores them", () => {
  assert.equal(excelFormula("=XLOOKUP(A1,B:B,C:C)"), "_xlfn.XLOOKUP(A1,B:B,C:C)");
  assert.equal(excelFormula("=LET(x,1,x+1)"), "_xlfn.LET(_xlpm.x,1,_xlpm.x+1)");
  assert.equal(excelFormula('=FILTER(A1:A2,B1:B2="XLOOKUP")'), '_xlfn._xlws.FILTER(A1:A2,B1:B2="XLOOKUP")');
});
test("a workbook survives a trip through Excel's format", async () => {
  let doc = book({
    "P&L 2026": { A1: { v: "Item <1>", s: { b: true, bg: "#eaf0fb", color: "#1e3a8a", bb: "1px solid #94a3b8" }, n: "Check this" }, B1: { v: "Site", l: "https://example.com/?a=1&b=2" }, A2: 10, A3: { v: 0.25, s: { format: "0.0%" } }, A4: "=SUM(A2:A3)", A5: true, A6: "=UNIQUE(A2:A3)", B6: "'=not a formula", C1: { v: "=LET(x,A2,x*2)" } },
    Other: { A1: "='P&L 2026'!A4" },
  }, { Total: "'P&L 2026'!$A$4" });
  doc = withSheet(doc, 0, (sheet) => ({ ...merge(sheet, parseArea("D1:E2")), freeze: { r: 1, c: 1 }, colW: { 0: 180 }, rowH: { 0: 40 }, hiddenRows: { 8: 1 }, filter: { area: parseArea("A1:B5"), cols: {} }, rules: [{ id: "r", type: "gt", a: "5", look: "green", area: parseArea("A2:A9") }], checks: [{ id: "c", type: "list", list: ["Yes", "No"], area: parseArea("F1:F5") }], objects: [{ id: "o", kind: "chart", x: 300, y: 80, w: 400, h: 260, data: { type: "column", title: "Totals", source: "'P&L 2026'!$A$2:$A$4", palette: "blue" } }] }));
  const { doc: back, lost } = await readXlsx(await writeXlsx(calculate(doc)));
  const [first, second] = back.sheets;
  assert.deepEqual(lost, []);
  assert.equal(first.name, "P&L 2026");
  assert.deepEqual(first.cells.A1.s, { b: true, bg: "#eaf0fb", color: "#1e3a8a", bb: "1px solid #94a3b8" });
  assert.equal(first.cells.A1.n, "Check this");
  assert.equal(first.cells.B1.l, "https://example.com/?a=1&b=2");
  assert.equal(first.cells.A4.v, "=SUM(A2:A3)");
  assert.equal(first.cells.A6.v, "=UNIQUE(A2:A3)");
  assert.equal(first.cells.A7?.v, undefined);
  assert.equal(first.cells.B6.v, "'=not a formula");
  assert.equal(first.cells.C1.v, "=LET(x,A2,x*2)");
  assert.equal(first.cells.A3.s.format, "0.0%");
  assert.deepEqual([first.merges, first.freeze, first.colW[0], first.rowH[0], first.hiddenRows[8]], [[parseArea("D1:E2")], { r: 1, c: 1 }, 180, 40, 1]);
  assert.deepEqual([first.rules[0].type, first.rules[0].a, first.rules[0].look], ["gt", "5", "green"]);
  assert.deepEqual(first.checks[0].list, ["Yes", "No"]);
  assert.deepEqual([first.objects[0].kind, first.objects[0].data.type, first.objects[0].data.source, first.objects[0].w], ["chart", "column", "'P&L 2026'!$A$2:$A$4", 400]);
  assert.equal(back.names.Total, "'P&L 2026'!$A$4");
  assert.equal(at(calculate(back), "A1", 1), 10.25);
  assert.equal(second.cells.A1.v, "='P&L 2026'!A4");
});
test("a file that isn't a workbook is refused in plain words", async () => {
  await assert.rejects(readXlsx(new TextEncoder().encode("hello, this is not a zip file at all")), /isn't an Excel workbook/);
});
