import assert from "node:assert/strict";
import { test } from "node:test";
import { applyFilter, checkProblem, hasHeader, pivotCells, readTable, removeDuplicates, ruleStyles, sortArea, withoutTotals, writeTable } from "../../src/lib/sheet/data.js";
import { calculate } from "../../src/lib/sheet/engine.js";
import { changeLines, editText, fillArea, merge, moveBlock, normalizeSheetDoc, pasteBlock, readBlock, removeSheet, renameSheet, typed, withSheet } from "../../src/lib/sheet/model.js";
import { parseArea, shiftFormula } from "../../src/lib/sheet/refs.js";
import { at, book } from "./helpers.js";

const v = (doc, ref, sheet = 0) => doc.sheets[sheet].cells[ref]?.v;

test("inserting and removing rows keeps every formula right", () => {
  const doc = book({ S: { A1: 1, A2: 2, A3: 3, A4: "=SUM(A1:A3)", B4: "=$A$3" }, T: { A1: "=S!A4", B1: "=A4" } }, { All: "S!$A$1:$A$3" });
  const more = changeLines(doc, 0, "row", 1, 2);
  assert.equal(v(more, "A6"), "=SUM(A1:A5)");
  assert.equal(v(more, "B6"), "=$A$5");
  assert.equal(v(more, "A1", 1), "=S!A6");
  assert.equal(v(more, "B1", 1), "=A4");
  assert.equal(more.names.All, "S!$A$1:$A$5");
  const less = changeLines(doc, 0, "row", 2, -1);
  assert.equal(v(less, "A3"), "=SUM(A1:A2)");
  assert.equal(v(less, "B3"), "=#REF!");
});
test("inserting columns moves merges, rules and sizes", () => {
  let doc = book({ S: { A1: "x", C1: "=A1" } });
  doc = withSheet(doc, 0, (sheet) => ({ ...merge(sheet, parseArea("C2:D3")), colW: { 2: 200 }, rules: [{ id: "r", area: parseArea("C1:C9"), type: "blank" }] }));
  const next = changeLines(doc, 0, "col", 1, 1).sheets[0];
  assert.deepEqual(next.merges, [parseArea("D2:E3")]);
  assert.equal(next.colW[3], 200);
  assert.deepEqual(next.rules[0].area, parseArea("D1:D9"));
});
test("copied formulas follow, cut formulas don't, and links to moved cells do", () => {
  assert.equal(shiftFormula('=A1+$B$2&"A1"', 1, 1), '=B2+$B$2&"A1"');
  assert.equal(shiftFormula("=A1", -1, 0), "=#REF!");
  const doc = book({ S: { A1: 5, B1: "=A1*2", C1: "=B1" } });
  const area = parseArea("B1");
  const pasted = pasteBlock(doc.sheets[0], { area, rows: readBlock(doc.sheets[0], area) }, parseArea("B2:B3")).sheet;
  assert.equal(pasted.cells.B3.v, "=A3*2");
  const moved = moveBlock(doc, 0, area, 0, 4, 4);
  assert.equal(v(moved, "E5"), "=A1*2");
  assert.equal(v(moved, "C1"), "=E5");
  assert.equal(v(moved, "B1"), undefined);
});
test("filling continues a run", () => {
  const fill = (values, target, region) => fillArea(book({ S: values }).sheets[0], parseArea("A1:A2"), parseArea(target), region).cells;
  assert.equal(fill({ A1: 5, A2: 10 }, "A1:A4").A4.v, 20);
  assert.equal(fill({ A1: "Mon", A2: "Tue" }, "A1:A4").A4.v, "Thu");
  assert.equal(fill({ A1: "Item 1", A2: "Item 2" }, "A1:A3").A3.v, "Item 3");
  assert.equal(fill({ A1: "=B1", A2: "=B2" }, "A1:A4").A4.v, "=B4");
  const months = fillArea(book({ S: { A1: { v: 46022, s: { format: "date" } }, A2: { v: 46053, s: { format: "date" } } } }).sheets[0], parseArea("A1:A2"), parseArea("A1:A3")).cells;
  assert.ok(months.A3.v > 46053);
});
test("sheets can be renamed and removed safely", () => {
  const doc = book({ One: { A1: 7 }, Two: { A1: "=One!A1" } });
  assert.equal(v(renameSheet(doc, 0, "My data"), "A1", 1), "='My data'!A1");
  assert.equal(v(removeSheet(doc, 0), "A1", 0), "=#REF!");
});
test("sorting keeps rows whole and puts blanks last", () => {
  const doc = book({ S: { A1: "Name", B1: "N", C1: "Twice", A2: "b", B2: 2, C2: "=B2*2", A3: "c", C3: "=B3*2", A4: "a", B4: 9, C4: "=B4*2" } });
  const calc = calculate(doc);
  assert.equal(hasHeader(calc, 0, parseArea("A1:C4")), true);
  const cells = sortArea(doc.sheets[0], calc, 0, parseArea("A2:C4"), [{ col: 1, down: true }]).cells;
  assert.deepEqual([cells.A2.v, cells.A3.v, cells.A4.v], ["a", "b", "c"]);
  assert.equal(cells.C2.v, "=B2*2");
});
test("filters, subtotals and duplicates", () => {
  const doc = withSheet(book({ S: { A1: "T", B1: "N", A2: "x", B2: 1, A3: "y", B3: 2, A4: "x", B4: 1, B6: "=SUBTOTAL(9,B2:B4)" } }), 0, (sheet) => ({ ...sheet, filter: { area: parseArea("A1:B4"), cols: { 0: { hide: ["y"] } } } }));
  const next = withSheet(doc, 0, (sheet) => applyFilter(sheet, calculate(doc), 0));
  assert.deepEqual(next.sheets[0].filtered, { 2: 1 });
  assert.equal(at(calculate(next), "B6"), 2);
  assert.equal(removeDuplicates(doc.sheets[0], calculate(doc), 0, parseArea("A1:B4"), true).removed, 1);
});
test("colouring rules and entry checks", () => {
  const doc = withSheet(book({ S: { A1: 1, A2: 5, A3: 9 } }), 0, (sheet) => ({ ...sheet, rules: [{ type: "gt", a: "4", look: "green", area: parseArea("A1:A3") }, { type: "formula", formula: "=A1=1", look: "red", area: parseArea("A1:A3") }] }));
  const calc = calculate(doc);
  const styles = ruleStyles(calc, 0);
  assert.deepEqual([styles(0, 0)?.id, styles(1, 0)?.id, styles(2, 0)?.id], ["red", "green", "green"]);
  assert.notEqual(checkProblem(calc, 0, { type: "whole", op: "between", a: "1", b: "10", area: parseArea("A1") }, 4.5, 0, 0), "");
  assert.equal(checkProblem(calc, 0, { type: "list", list: ["Yes", "No"], area: parseArea("A1") }, "yes", 0, 0), "");
});
test("a pivot summary adds up", () => {
  const calc = calculate(book({ S: { A1: "Area", B1: "Year", C1: "Sales", A2: "N", B2: 2025, C2: 10, A3: "S", B3: 2025, C3: 5, A4: "N", B4: 2026, C4: 7 } }));
  const { cells } = pivotCells(calc, { source: "S!$A$1:$C$4", rows: [0], column: 1, value: 2, how: "sum" });
  assert.deepEqual([cells.B2.v, cells.C2.v, cells.D2.v, cells.B4.v, cells.D4.v], [10, 7, 17, 15, 22]);
});
test("older files open with their lookups unchanged", () => {
  const doc = normalizeSheetDoc({ sheets: [{ name: "A", cells: { A1: { v: '=VLOOKUP(B1,C1:D9,2)+IF(VLOOKUP(1,C:D,2,TRUE),1,0)' } } }] });
  assert.equal(v(doc, "A1"), "=VLOOKUP(B1,C1:D9,2,FALSE)+IF(VLOOKUP(1,C:D,2,TRUE),1,0)");
});
test("typing into a formatted cell and reading it back", () => {
  assert.equal(typed({ s: { format: "percent" } }, "15").v, 0.15);
  assert.equal(typed({ s: { format: "text" } }, "007").v, "007");
  assert.equal(editText(typed({}, "6 Jan 2026"), "en-US"), "1/6/2026");
});
test("text tables survive quotes and line breaks", () => {
  const rows = [["a,b", 'say "hi"', "two\nlines"], ["1", "", "3"]];
  assert.deepEqual(readTable(writeTable(rows)), rows);
  assert.deepEqual(readTable("a;b\n1;2\n"), [["a", "b"], ["1", "2"]]);
});
test("a workbook saved one level too deep still opens", () => {
  assert.equal(v(normalizeSheetDoc({ snapshot: { sheets: [{ name: "A", cells: { A1: { v: 5 } } }] } }), "A1"), 5);
});
test("a totals row stays out of sorting", () => {
  const doc = book({ S: { A1: "M", B1: "N", A2: "x", B2: 1, A3: "y", B3: 2, A4: "Total", B4: "=SUM(B2:B3)" } });
  assert.deepEqual(withoutTotals(doc.sheets[0], parseArea("A2:B4")), parseArea("A2:B3"));
  assert.deepEqual(withoutTotals(doc.sheets[0], parseArea("A2:B3")), parseArea("A2:B3"));
});
test("a brand-new spreadsheet has everything the grid reads", () => {
  for (const saved of [null, {}, { sheets: [] }]) {
    const [sheet] = normalizeSheetDoc(saved).sheets;
    for (const key of ["merges", "rules", "checks", "objects"]) assert.deepEqual(sheet[key], []);
  }
});
