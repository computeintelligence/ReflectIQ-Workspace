import assert from "node:assert/strict";
import { test } from "node:test";
import { calculate } from "../../src/lib/sheet/engine.js";
import { changeDecimals, formatValue, parseInput, serialOf } from "../../src/lib/sheet/format.js";
import { at, book, run } from "./helpers.js";

const close = (a, b, gap = 1e-6) => assert.ok(Math.abs(a - b) <= gap, `${a} is not ${b}`);
const table = { A1: "Name", B1: "Sales", C1: "Area", A2: "Ada", B2: 10, C2: "North", A3: "Ben", B3: 25, C3: "South", A4: "Cy", B4: 40, C4: "North", A5: "Dee", B5: 5, C5: "East" };

test("operators follow the usual order", () => {
  assert.equal(run("=2+3*4^2/8"), 8);
  assert.equal(run("=-2^2"), 4);
  assert.equal(run("=10%*50"), 5);
  assert.equal(run('="a"&1+1'), "a2");
  assert.equal(run('="A"="a"'), true);
  assert.equal(run("=1/0"), "#DIV/0!");
  assert.equal(run('="x"+1'), "#VALUE!");
});
test("ranges, whole columns, names and other sheets", () => {
  assert.equal(run("=SUM(B:B)", table), 80);
  assert.equal(run("=SUM(2:3)", { A2: 1, B3: 5 }), 6);
  assert.equal(run("=SUM(Sales)", table, { Sales: "S!$B$2:$B$5" }), 80);
  assert.equal(at(calculate(book({ One: { A1: "='My data'!B2*2" }, "My data": { B2: 21 } })), "A1"), 42);
  assert.equal(run("=Missing!A1"), "#REF!");
});
test("conditional totals", () => {
  assert.equal(run('=SUMIF(C2:C5,"North",B2:B5)', table), 50);
  assert.equal(run('=SUMIFS(B2:B5,C2:C5,"North",B2:B5,">15")', table), 40);
  assert.equal(run('=COUNTIF(A2:A5,"*e*")', table), 2);
  assert.equal(run('=AVERAGEIF(B2:B5,">=10")', table), 25);
  assert.equal(run('=COUNTIFS(C2:C5,"<>North")', table), 2);
  assert.equal(run('=MAXIFS(B2:B5,C2:C5,"North")', table), 40);
});
test("lookups", () => {
  assert.equal(run('=VLOOKUP("Ben",A2:C5,2,FALSE)', table), 25);
  assert.equal(run("=VLOOKUP(7,A1:B3,2)", { A1: 1, B1: "low", A2: 5, B2: "mid", A3: 10, B3: "high" }), "mid");
  assert.equal(run('=VLOOKUP("Zed",A2:C5,2,FALSE)', table), "#N/A");
  assert.equal(run('=XLOOKUP("cy",A2:A5,C2:C5)', table), "North");
  assert.equal(run('=XLOOKUP("Zed",A2:A5,C2:C5,"none")', table), "none");
  assert.equal(run('=INDEX(B2:B5,MATCH("Dee",A2:A5,0))', table), 5);
});
test("errors travel and can be caught", () => {
  assert.equal(run("=SUM(A1:A2)", { A1: 1, A2: "=1/0" }), "#DIV/0!");
  assert.equal(run('=IFERROR(1/0,"safe")'), "safe");
  assert.equal(run("=IFNA(NA(),7)"), 7);
  assert.equal(run("=IF(FALSE,1/0,3)"), 3);
  assert.equal(run("=NOPE(1)"), "#NAME?");
  assert.equal(run("=1+"), "#ERROR!");
  assert.equal(at(calculate(book({ S: { A1: "=B1", B1: "=A1" } })), "A1"), "#CIRC!");
});
test("dates are real numbers", () => {
  assert.equal(run("=DATE(2026,3,1)-DATE(2026,2,1)"), 28);
  assert.equal(run("=EOMONTH(DATE(2024,1,31),1)"), serialOf(2024, 2, 29));
  assert.equal(run("=EDATE(DATE(2026,1,31),1)"), serialOf(2026, 2, 28));
  assert.equal(run('=DATEDIF(DATE(2020,5,20),DATE(2026,5,19),"Y")'), 5);
  assert.equal(run("=NETWORKDAYS(DATE(2026,1,1),DATE(2026,1,31))"), 22);
  assert.equal(run('=TEXT(DATE(2026,12,5),"dddd d mmm yyyy")'), "Saturday 5 Dec 2026");
  assert.equal(run("=WEEKDAY(DATE(2026,12,26),2)"), 6);
});
test("money", () => {
  close(run("=PMT(0.05/12,360,-200000)"), 1073.643246, 1e-5);
  close(run("=IPMT(0.1/12,1,36,8000)"), -66.666667, 1e-5);
  close(run("=PPMT(0.1/12,1,36,8000)+IPMT(0.1/12,1,36,8000)"), run("=PMT(0.1/12,36,8000)"));
  close(run("=RATE(48,-200,8000)"), 0.0077015, 1e-6);
  close(run("=IRR(A1:A6)", { A1: -70000, A2: 12000, A3: 15000, A4: 18000, A5: 21000, A6: 26000 }), 0.0866309, 1e-6);
  close(run("=NPV(0.1,-10000,3000,4200,6800)"), 1188.443412, 1e-5);
});
test("rounding does not leak binary fractions", () => {
  assert.equal(run("=ROUND(1.005,2)"), 1.01);
  assert.equal(run("=ROUND(-2.5,0)"), -3);
  assert.equal(run("=ROUNDUP(1.1,1)"), 1.1);
  assert.equal(run("=CEILING(4.2,0.1)"), 4.2);
});
test("answers that fill several cells", () => {
  const calc = calculate(book({ S: { ...table, E1: '=FILTER(A2:B5,C2:C5="North")', H1: "=SUM(E1#)", J1: "=SORT(B2:B5,1,-1)", L1: "=UNIQUE(C2:C5)", N1: "=B2:B5*2", P1: "=SEQUENCE(3)", P2: "blocked" } }));
  assert.deepEqual([at(calc, "E1"), at(calc, "F1"), at(calc, "E2"), at(calc, "F2")], ["Ada", 10, "Cy", 40]);
  assert.equal(at(calc, "H1"), 50);
  assert.deepEqual(["J1", "J2", "J3", "J4"].map((ref) => at(calc, ref)), [40, 25, 10, 5]);
  assert.deepEqual(["L1", "L2", "L3", "L4"].map((ref) => at(calc, ref)), ["North", "South", "East", null]);
  assert.equal(at(calc, "N4"), 10);
  assert.equal(at(calc, "P1"), "#SPILL!");
});
test("LET, IFS, SWITCH and text", () => {
  assert.equal(run("=LET(x,3,y,x*2,x+y)"), 9);
  assert.equal(run('=IFS(1>2,"a",2>1,"b")'), "b");
  assert.equal(run('=SWITCH(2,1,"one",2,"two","many")'), "two");
  assert.equal(run('=TEXTJOIN(", ",TRUE,A1:A3)', { A1: "a", A3: "c" }), "a, c");
  assert.equal(run('=SUBSTITUTE("a-b-c","-","+",2)'), "a-b+c");
  assert.equal(run('=PROPER("ada LOVELACE")'), "Ada Lovelace");
});
test("a long chain of cells", () => {
  const cells = { A1: 1 };
  for (let i = 20000; i > 1; i -= 1) cells[`A${i}`] = `=A${i - 1}+1`;
  assert.equal(at(calculate(book({ S: cells })), "A20000"), 20000);
});

test("number formats", () => {
  const show = (v, f) => formatValue(v, f).text;
  assert.equal(show(1234567.891, "#,##0.00"), "1,234,567.89");
  assert.equal(show(-5, "currency"), "-$5.00");
  assert.equal(show(-1234.5, "accounting").trim(), "($1,234.50)");
  assert.equal(show(0.256, "0.0%"), "25.6%");
  assert.equal(show(1500000, '0.0,,"M"'), "1.5M");
  assert.equal(show(12345, "0.00E+00"), "1.23E+04");
  assert.equal(show(1.5, "# ?/?"), "1 1/2");
  assert.equal(show(1.5, "[h]:mm"), "36:00");
  assert.equal(show(5551234, "000-0000"), "555-1234");
  assert.equal(show(0.1 + 0.2), "0.3");
  assert.equal(show(serialOf(2026, 1, 6) + 0.75, "yyyy-mm-dd h:mm AM/PM"), "2026-01-06 6:00 PM");
  assert.equal(changeDecimals("#,##0.00", -1), "#,##0.0");
  assert.equal(changeDecimals("0%", 1), "0.0%");
});
test("typed text becomes the right value", () => {
  assert.deepEqual(parseInput("1,200.50"), { v: 1200.5, format: "#,##0.00" });
  assert.deepEqual(parseInput("(45)"), { v: -45 });
  assert.deepEqual(parseInput("12.5%"), { v: 0.125, format: "0.00%" });
  assert.equal(parseInput("3/4/2026", "en-US").v, serialOf(2026, 3, 4));
  assert.equal(parseInput("3/4/2026", "en-GB").v, serialOf(2026, 4, 3));
  assert.equal(parseInput("31/02/2026", "en-GB").v, "31/02/2026");
  assert.equal(parseInput("₦5,000").v, 5000);
  assert.equal(parseInput("0803 555 1234").v, "0803 555 1234");
  assert.equal(parseInput("TRUE").v, true);
});
