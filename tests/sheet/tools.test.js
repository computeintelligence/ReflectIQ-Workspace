import assert from "node:assert/strict";
import test from "node:test";
import { calculate } from "../../src/lib/sheet/engine.js";
import { changeLines, normalizeSheetDoc, setCells, withSheet } from "../../src/lib/sheet/model.js";
import { parseArea } from "../../src/lib/sheet/refs.js";
import { addGroup, dropGroup, foldGroup, shiftCells } from "../../src/lib/sheet/outline.js";
import { goalSeek, solve } from "../../src/lib/sheet/solve.js";
import { applyDiff, diffDoc } from "../../src/lib/sheet/sync.js";
import { seal, unseal, hashPass, passFits } from "../../src/lib/sheet/crypt.js";
import { dependents, precedents, traceMore } from "../../src/lib/sheet/trace.js";
import { marginText, paginate } from "../../src/lib/sheet/pages.js";
import { at as cellAt, book } from "./helpers.js";

const v = (doc, ref) => cellAt(calculate(doc), ref);
const at = (r, c) => ({ r, c });

test("goal seek finds a loan rate and a curved root", () => {
  const loan = book({ S: { A1: 0.05, A2: "=PMT(A1/12,360,-200000)" } });
  const out = goalSeek(loan, 0, { set: at(1, 0), to: 1500, by: at(0, 0) });
  assert.ok(out.found && Math.abs(out.got - 1500) < 1e-4 && out.x > 0.08 && out.x < 0.085);
  assert.ok(Math.abs(goalSeek(book({ S: { A1: 1, A2: "=A1^3" } }), 0, { set: at(1, 0), to: 27, by: at(0, 0) }).x - 3) < 1e-6);
  assert.equal(goalSeek(book({ S: { A1: 1, A2: "=A1^2+5" } }), 0, { set: at(1, 0), to: 1, by: at(0, 0) }).found, false);
});
test("solver: a product mix, whole numbers, and a curve", () => {
  const mix = book({ S: { A1: 0, B1: 0, C1: "=3*A1+5*B1", C2: "=A1", C3: "=2*B1", C4: "=3*A1+2*B1" } });
  const vars = [[0, 0], [0, 1]];
  const limits = [{ r: 1, c: 2, op: "le", value: 4 }, { r: 2, c: 2, op: "le", value: 12 }, { r: 3, c: 2, op: "le", value: 18 }];
  assert.deepEqual(solve(mix, 0, { goal: at(0, 2), vars, limits }).x, [2, 6]);
  const whole = book({ S: { A1: 0, B1: 0, C1: "=5*A1+4*B1", C2: "=6*A1+4*B1", C3: "=A1+2*B1" } });
  const out = solve(whole, 0, { goal: at(0, 2), vars, limits: [{ r: 1, c: 2, op: "le", value: 24 }, { r: 2, c: 2, op: "le", value: 6 }, { r: 0, c: 0, op: "int" }, { r: 0, c: 1, op: "int" }] });
  assert.equal(out.got, 20);
  const curve = solve(book({ S: { A1: 0, B1: 0, C1: "=(A1-3)^2+(B1-2)^2" } }), 0, { goal: at(0, 2), aim: "min", vars });
  assert.ok(curve.found && Math.abs(curve.x[0] - 3) < 1e-3 && Math.abs(curve.x[1] - 2) < 1e-3);
  assert.equal(solve(mix, 0, { goal: at(0, 2), vars, limits: [{ r: 1, c: 2, op: "ge", value: 5 }, { r: 1, c: 2, op: "le", value: 4 }] }).found, false);
  assert.match(solve(mix, 0, { goal: at(0, 2), vars }).why, /no limit/);
});
test("groups fold, nest and refuse to cross", () => {
  let [sheet] = normalizeSheetDoc(null).sheets;
  sheet = addGroup(addGroup(sheet, "row", 1, 8), "row", 2, 4);
  assert.throws(() => addGroup(sheet, "row", 4, 12));
  sheet = foldGroup(sheet, "row", { a: 2, b: 4 }, true);
  sheet = foldGroup(foldGroup(sheet, "row", { a: 1, b: 8 }, true), "row", { a: 1, b: 8 }, false);
  assert.deepEqual(Object.keys(sheet.hiddenRows), ["2", "3", "4"]);
  assert.deepEqual(Object.keys(dropGroup(sheet, "row", 3, 3).hiddenRows), []);
});
test("cells pushed aside take their formulas with them", () => {
  const doc = book({ S: { A1: 1, A2: 2, A3: 3, B1: "=A2" } });
  const down = shiftCells(doc, 0, parseArea("A2"), "down");
  assert.equal(down.sheets[0].cells.A3.v, 2);
  assert.equal(v(down, "B1"), 2);
  assert.equal(shiftCells(down, 0, parseArea("A2"), "up").sheets[0].cells.A2.v, 2);
  assert.equal(shiftCells(doc, 0, parseArea("A1"), "right").sheets[0].cells.C1.v, "=A2");
});
test("groups, page breaks, print area, sparklines and watches move with inserted rows", () => {
  let doc = book({ S: { A5: 1 } });
  doc = { ...withSheet(doc, 0, (s) => ({ ...s, cells: { ...s.cells, B5: { sp: { source: "S!$A$1:$A$5", type: "line" } } }, outline: { row: [{ a: 3, b: 5 }] }, breaks: { rows: [4] }, print: { area: parseArea("A1:B5") }, ranges: [{ id: "x", area: parseArea("A5:A6") }] })), watch: ["S!$A$5"] };
  const next = changeLines(doc, 0, "row", 1, 2);
  const [s] = next.sheets;
  assert.deepEqual(s.outline.row, [{ a: 5, b: 7 }]);
  assert.deepEqual(s.breaks.rows, [6]);
  assert.deepEqual(s.print.area, parseArea("A1:B7"));
  assert.deepEqual(s.ranges[0].area, parseArea("A7:A8"));
  assert.equal(s.cells.B7.sp.source, "S!$A$1:$A$7");
  assert.deepEqual(next.watch, ["S!$A$7"]);
});
test("two people's changes to different cells both survive", () => {
  const base = normalizeSheetDoc(book({ S: { A1: 1, B1: 1 } }));
  const put = (doc, key, value) => withSheet(doc, 0, (s) => setCells(s, [[0, key, { v: value }]]));
  const [mine, theirs] = [put(base, 0, "me"), put(base, 1, "them")];
  const merged = applyDiff(mine, JSON.parse(JSON.stringify(diffDoc(base, theirs))));
  assert.deepEqual([merged.sheets[0].cells.A1.v, merged.sheets[0].cells.B1.v], ["me", "them"]);
  assert.equal(diffDoc(base, base), null);
  const gone = applyDiff(mine, diffDoc(base, withSheet(base, 0, (s) => ({ ...s, cells: {}, freeze: { r: 1, c: 0 } }))));
  assert.deepEqual([gone.sheets[0].cells.B1, gone.sheets[0].freeze.r], [undefined, 1]);
});
test("a sealed file opens only with its password", async () => {
  const doc = normalizeSheetDoc(book({ S: { A1: "secret" } }));
  const saved = JSON.parse(JSON.stringify(await seal(doc, "open sesame")));
  assert.ok(!JSON.stringify(saved).includes("secret"));
  assert.equal((await unseal(saved, "open sesame")).sheets[0].cells.A1.v, "secret");
  await assert.rejects(unseal(saved, "wrong"));
  const hash = await hashPass("abc");
  assert.deepEqual([await passFits("abc", hash), await passFits("abd", hash)], [true, false]);
});
test("tracing goes one level at a time, across sheets and names", () => {
  const calc = calculate({ ...book({ S: { A1: 1, A2: "=A1*2", A3: "=A2+T!A1" }, T: { A1: 5, B1: "=S!A1" } }), names: { One: "S!$A$1" } });
  assert.equal(precedents(calc, 0, 2, 0).length, 2);
  assert.deepEqual(dependents(calc, 0, 0, 0).map((x) => [x.sheet, x.r]), [[0, 1], [1, 0]]);
  const first = traceMore(calc, 0, at(2, 0), "in", []);
  const second = traceMore(calc, 0, at(2, 0), "in", first);
  assert.deepEqual([first.length, second.length, traceMore(calc, 0, at(2, 0), "in", [...first, ...second]).length], [2, 1, 0]);
});
test("manual calculation keeps old answers until asked", () => {
  const one = book({ S: { A1: 1, A2: "=A1*2" } });
  const kept = calculate(one);
  const two = withSheet(one, 0, (s) => setCells(s, [[0, 0, { v: 5 }], [2, 0, { v: "=A1*3" }]]));
  const calc = calculate(two, kept);
  assert.deepEqual([calc.read(0, 0, 0), calc.read(0, 1, 0), calc.read(0, 2, 0)], [5, 2, 15]);
});
test("pages split by size and by hand, and headers understand codes", () => {
  const [sheet] = normalizeSheetDoc(null).sheets;
  const geo = { zoom: 1, x: Float64Array.from({ length: 27 }, (_, i) => i * 72), y: Float64Array.from({ length: 101 }, (_, i) => i * 20) };
  const out = paginate({ ...sheet, print: { scale: 100, portrait: true }, breaks: { rows: [10] } }, geo, parseArea("A1:Z100"));
  assert.deepEqual(out.rows[0], [0, 9]);
  assert.ok(out.cols.length > 1 && out.rows.length > 2);
  assert.equal(paginate({ ...sheet, print: {} }, geo, parseArea("A1:Z100")).cols.length, 1);
  assert.equal(marginText('Page &[Page] of &[Pages] "x"', { title: "t", sheet: "s" }), '"Page " counter(page) " of " counter(pages) " \\"x\\""');
});
