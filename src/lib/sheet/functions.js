// Every function the spreadsheet knows. Each entry carries the signature and
// the plain description shown while someone types. Three kinds: `each` works on
// single values and spreads over ranges, `whole` receives its arguments as they
// are, and `lazy` decides for itself which arguments to work out.
import { formatValue, nowSerial, numberFrom, parseInput, partsOf, roundTo, serialOf } from "./format.js";
import { parseRef, refText } from "./refs.js";
import { B, E, N, Ref, T, criteria, flat, gridOf, isErr, isGrid, numbers, one, order, spread, toBool, toNum, toText, wildcard } from "./values.js";

export const REGISTRY = {};
let category = "";
const add = (kind) => (usage, hint, run) => { const name = usage.slice(0, usage.indexOf("(")); REGISTRY[name] = { name, usage, hint, category, kind, run }; };
const whole = add("whole");
const lazy = add("lazy");
// `each` converts by letter: n number, t text, b yes/no, v anything.
const each = (usage, hint, types, run) => add("whole")(usage, hint, (args, ctx) => spread(args, (values) => run(...values.map((value, i) => {
  if (value === undefined) return undefined;
  if (isErr(value)) throw value;
  const type = types[i] || types[types.length - 1];
  return type === "n" ? toNum(value) : type === "t" ? toText(value) : type === "b" ? toBool(value) : value;
}), ...Array(Math.max(0, 6 - values.length)).fill(undefined), ctx)));
const alias = (name, of) => { REGISTRY[name] = { ...REGISTRY[of], name, hidden: true }; };

const sum = (list) => list.reduce((a, b) => a + b, 0);
const mean = (list) => { if (!list.length) throw E.DIV; return sum(list) / list.length; };
const finite = (value) => { if (!Number.isFinite(value)) throw E.NUM; return value; };
const nonzero = (value) => { if (!value) throw E.DIV; return value; };
const sorted = (list) => [...list].sort((a, b) => a - b);
const column = (list) => list.map((value) => [value]);

/* ---------- maths ---------- */
category = "Maths";
whole("SUM(number1, …)", "Adds every number.", (args) => sum(numbers(args)));
const matches = (pairs) => {
  const tests = [];
  for (let i = 0; i + 1 < pairs.length; i += 2) tests.push([flat(pairs[i]), criteria(pairs[i + 1])]);
  if (tests.some(([list]) => list.length !== tests[0][0].length)) throw E.VALUE;
  return tests[0][0].map((_, i) => tests.every(([list, test]) => test(list[i])));
};
const picked = (range, hits) => { const list = flat(range); return hits.flatMap((hit, i) => { if (hit && isErr(list[i])) throw list[i]; return hit && typeof list[i] === "number" ? [list[i]] : []; }); };
whole("SUMIF(range, criteria, [sum_range])", "Adds the cells whose test passes.", ([range, test, sums]) => sum(picked(sums === undefined ? range : sums, matches([range, test]))));
whole("SUMIFS(sum_range, range1, criteria1, …)", "Adds the cells that pass every test.", ([range, ...rest]) => sum(picked(range, matches(rest))));
whole("SUMPRODUCT(array1, [array2], …)", "Multiplies matching cells together, then adds the results.", (args) => {
  const lists = args.map(flat);
  if (lists.some((list) => list.length !== lists[0].length)) throw E.VALUE;
  return sum(lists[0].map((_, i) => lists.reduce((total, list) => { if (isErr(list[i])) throw list[i]; return total * (typeof list[i] === "number" ? list[i] : 0); }, 1)));
});
whole("PRODUCT(number1, …)", "Multiplies the numbers together.", (args) => { const list = numbers(args); return list.length ? list.reduce((a, b) => a * b, 1) : 0; });
whole("SUMSQ(number1, …)", "Adds the squares of the numbers.", (args) => sum(numbers(args).map((n) => n * n)));
each("ROUND(number, digits)", "Rounds to a number of digits.", "n", (n, d = 0) => roundTo(n, Math.trunc(d)));
each("ROUNDUP(number, digits)", "Rounds away from zero.", "n", (n, d = 0) => { const f = 10 ** Math.trunc(d); return Math.sign(n) * roundTo(Math.ceil(Number((Math.abs(n) * f).toPrecision(15))) / f, Math.trunc(d)); });
each("ROUNDDOWN(number, digits)", "Rounds towards zero.", "n", (n, d = 0) => { const f = 10 ** Math.trunc(d); return Math.sign(n) * roundTo(Math.floor(Number((Math.abs(n) * f).toPrecision(15))) / f, Math.trunc(d)); });
each("MROUND(number, multiple)", "Rounds to the nearest multiple.", "n", (n, m) => { if (!m) return 0; if (n * m < 0) throw E.NUM; return Math.round(n / m) * m; });
each("CEILING(number, [multiple])", "Rounds up to a multiple.", "n", (n, m = 1) => (m ? Number((Math.ceil(Number((n / m).toPrecision(15))) * m).toPrecision(15)) : 0));
each("FLOOR(number, [multiple])", "Rounds down to a multiple.", "n", (n, m = 1) => Number((Math.floor(Number((n / nonzero(m)).toPrecision(15))) * m).toPrecision(15)));
each("INT(number)", "The whole number below.", "n", (n) => Math.floor(n));
each("TRUNC(number, [digits])", "Cuts off the decimals.", "n", (n, d = 0) => Math.trunc(Number((n * 10 ** d).toPrecision(15))) / 10 ** d);
each("ABS(number)", "The number without its sign.", "n", (n) => Math.abs(n));
each("SIGN(number)", "1, 0 or -1.", "n", (n) => Math.sign(n));
each("MOD(number, divisor)", "What is left after dividing.", "n", (n, d) => n - nonzero(d) * Math.floor(n / d));
each("QUOTIENT(number, divisor)", "The whole part of a division.", "n", (n, d) => Math.trunc(n / nonzero(d)));
each("POWER(number, power)", "A number raised to a power.", "n", (n, p) => finite(n ** p));
each("SQRT(number)", "The square root.", "n", (n) => finite(Math.sqrt(n)));
each("EXP(number)", "e raised to a power.", "n", (n) => finite(Math.exp(n)));
each("LN(number)", "The natural logarithm.", "n", (n) => finite(Math.log(n)));
each("LOG(number, [base])", "The logarithm in a base, 10 by default.", "n", (n, b = 10) => finite(b === 10 ? Math.log10(n) : Math.log(n) / Math.log(b)));
each("LOG10(number)", "The logarithm in base 10.", "n", (n) => finite(Math.log10(n)));
whole("PI()", "3.14159…", () => Math.PI);
whole("RAND()", "A random number from 0 to 1.", () => Math.random());
each("RANDBETWEEN(low, high)", "A random whole number between two numbers.", "n", (a, b) => { if (b < a) throw E.NUM; return Math.floor(Math.random() * (Math.floor(b) - Math.ceil(a) + 1)) + Math.ceil(a); });
each("FACT(number)", "The factorial.", "n", (n) => { if (n < 0 || n > 170) throw E.NUM; let out = 1; for (let i = 2; i <= n; i += 1) out *= i; return out; });
each("COMBIN(number, chosen)", "How many ways to choose items.", "n", (n, k) => { if (k < 0 || k > n) throw E.NUM; let out = 1; for (let i = 1; i <= k; i += 1) out = (out * (n - k + i)) / i; return Math.round(out); });
each("PERMUT(number, chosen)", "How many ways to arrange chosen items.", "n", (n, k) => { if (k < 0 || k > n) throw E.NUM; let out = 1; for (let i = 0; i < k; i += 1) out *= n - i; return out; });
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
whole("GCD(number1, …)", "The greatest common divisor.", (args) => numbers(args).map(Math.trunc).reduce(gcd, 0));
whole("LCM(number1, …)", "The least common multiple.", (args) => numbers(args).map(Math.trunc).reduce((a, b) => (a && b ? Math.abs(a * b) / gcd(a, b) : 0), 1));
each("EVEN(number)", "Rounds away from zero to an even number.", "n", (n) => Math.sign(n) * Math.ceil(Math.abs(n) / 2) * 2);
each("ODD(number)", "Rounds away from zero to an odd number.", "n", (n) => (n ? Math.sign(n) * (Math.ceil((Math.abs(n) - 1) / 2) * 2 + 1) : 1));
["SIN", "COS", "TAN", "ASIN", "ACOS", "ATAN"].forEach((name) => each(`${name}(number)`, name[0] === "A" ? `The angle, in radians, for a ${name.slice(1).toLowerCase()}.` : `The ${name.toLowerCase()} of an angle in radians.`, "n", (n) => finite(Math[name.toLowerCase()](n))));
each("ATAN2(x, y)", "The angle to a point, in radians.", "n", (x, y) => { if (!x && !y) throw E.DIV; return Math.atan2(y, x); });
each("DEGREES(radians)", "Radians as degrees.", "n", (n) => (n * 180) / Math.PI);
each("RADIANS(degrees)", "Degrees as radians.", "n", (n) => (n * Math.PI) / 180);
whole("SEQUENCE(rows, [columns], [start], [step])", "A list of numbers in order.", ([r, c, s, by]) => {
  const [rows, cols, start, step] = [Math.trunc(N(r)), Math.trunc(N(c, 1)), N(s, 1), N(by, 1)];
  if (rows < 1 || cols < 1) throw E.VALUE;
  if (rows * cols > 100000) throw E.NUM;
  return Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (__, j) => start + (i * cols + j) * step));
});
const TOTALS = { 1: "AVERAGE", 2: "COUNT", 3: "COUNTA", 4: "MAX", 5: "MIN", 6: "PRODUCT", 7: "STDEV.S", 8: "STDEV.P", 9: "SUM", 10: "VAR.S", 11: "VAR.P" };
whole("SUBTOTAL(function_number, range1, …)", "Totals only the rows a filter shows. 9 sums, 1 averages, 2 counts.", ([kind, ...ranges], ctx) => {
  const code = N(kind);
  const name = TOTALS[code % 100];
  if (!name) throw E.VALUE;
  const list = ranges.flatMap((range) => {
    if (!(range instanceof Ref)) throw E.VALUE;
    return gridOf(range).flatMap((row, i) => (ctx.calc.rowHidden(range.sheet, range.r1 + i, code > 100) ? [] : row.filter((_, j) => !ctx.calc.isSubtotal(range.sheet, range.r1 + i, range.c1 + j))));
  });
  return REGISTRY[name].run([[list]], ctx);
});

/* ---------- statistics ---------- */
category = "Statistics";
whole("AVERAGE(number1, …)", "The mean of the numbers.", (args) => mean(numbers(args)));
alias("AVG", "AVERAGE");
whole("AVERAGEIF(range, criteria, [average_range])", "The mean of the cells whose test passes.", ([range, test, values]) => mean(picked(values === undefined ? range : values, matches([range, test]))));
whole("AVERAGEIFS(average_range, range1, criteria1, …)", "The mean of the cells that pass every test.", ([range, ...rest]) => mean(picked(range, matches(rest))));
whole("COUNT(value1, …)", "How many cells hold numbers.", (args) => sum(args.map((arg) => (arg instanceof Ref || isGrid(arg) ? flat(arg).filter((v) => typeof v === "number").length : arg !== undefined && !isErr(arg) && (typeof arg !== "string" || numberFrom(arg) !== null) ? 1 : 0))));
const filled = (v) => v !== null && v !== undefined;
whole("COUNTA(value1, …)", "How many cells are not empty.", (args) => sum(args.map((arg) => flat(arg).filter(filled).length)));
whole("COUNTBLANK(range)", "How many cells are empty.", ([range]) => flat(range).filter((v) => !filled(v) || v === "").length);
whole("COUNTIF(range, criteria)", "Counts the cells that pass a test, such as \">10\".", (args) => matches(args.slice(0, 2)).filter(Boolean).length);
whole("COUNTIFS(range1, criteria1, …)", "Counts the rows that pass every test.", (args) => matches(args).filter(Boolean).length);
const most = (list) => list.reduce((a, b) => (b > a ? b : a), -Infinity);
const least = (list) => list.reduce((a, b) => (b < a ? b : a), Infinity);
whole("MAX(number1, …)", "The largest number.", (args) => { const list = numbers(args); return list.length ? most(list) : 0; });
whole("MIN(number1, …)", "The smallest number.", (args) => { const list = numbers(args); return list.length ? least(list) : 0; });
whole("MAXIFS(max_range, range1, criteria1, …)", "The largest number that passes every test.", ([range, ...rest]) => { const list = picked(range, matches(rest)); return list.length ? most(list) : 0; });
whole("MINIFS(min_range, range1, criteria1, …)", "The smallest number that passes every test.", ([range, ...rest]) => { const list = picked(range, matches(rest)); return list.length ? least(list) : 0; });
const percentile = (list, k) => { if (!list.length || k < 0 || k > 1) throw E.NUM; const all = sorted(list); const at = (all.length - 1) * k; const low = Math.floor(at); return all[low] + ((all[low + 1] ?? all[low]) - all[low]) * (at - low); };
whole("MEDIAN(number1, …)", "The middle number.", (args) => percentile(numbers(args), 0.5));
whole("MODE(number1, …)", "The number that appears most.", (args) => {
  const seen = new Map();
  numbers(args).forEach((n) => seen.set(n, (seen.get(n) || 0) + 1));
  const [best, times] = [...seen].reduce((a, b) => (b[1] > a[1] ? b : a), [null, 1]);
  if (times < 2) throw E.NA;
  return best;
});
alias("MODE.SNGL", "MODE");
const variance = (list, less) => { if (list.length <= less) throw E.DIV; const m = mean(list); return sum(list.map((n) => (n - m) ** 2)) / (list.length - less); };
whole("STDEV.S(number1, …)", "How spread out a sample is.", (args) => Math.sqrt(variance(numbers(args), 1)));
whole("STDEV.P(number1, …)", "How spread out a whole population is.", (args) => Math.sqrt(variance(numbers(args), 0)));
whole("VAR.S(number1, …)", "The variance of a sample.", (args) => variance(numbers(args), 1));
whole("VAR.P(number1, …)", "The variance of a whole population.", (args) => variance(numbers(args), 0));
[["STDEV", "STDEV.S"], ["STDEVP", "STDEV.P"], ["VAR", "VAR.S"], ["VARP", "VAR.P"]].forEach(([a, b]) => alias(a, b));
const nth = (list, k, down) => { const at = Math.ceil(k); if (at < 1 || at > list.length) throw E.NUM; const all = sorted(list); return down ? all[all.length - at] : all[at - 1]; };
whole("LARGE(range, k)", "The k-th largest number.", ([range, k]) => { const list = numbers([range]); return spread([k], ([v]) => nth(list, toNum(v), true)); });
whole("SMALL(range, k)", "The k-th smallest number.", ([range, k]) => { const list = numbers([range]); return spread([k], ([v]) => nth(list, toNum(v), false)); });
whole("RANK(number, range, [ascending])", "Where a number stands in a list.", ([value, range, up]) => { const list = numbers([range]); return spread([value], ([v]) => { const n = toNum(v); if (!list.includes(n)) throw E.NA; return list.filter((x) => (B(up, false) ? x < n : x > n)).length + 1; }); });
alias("RANK.EQ", "RANK");
whole("PERCENTILE(range, k)", "The value below which a share of the numbers fall.", ([range, k]) => percentile(numbers([range]), N(k)));
alias("PERCENTILE.INC", "PERCENTILE");
whole("QUARTILE(range, quarter)", "The quarter points, 0 to 4.", ([range, q]) => percentile(numbers([range]), Math.trunc(N(q)) / 4));
alias("QUARTILE.INC", "QUARTILE");
const paired = (a, b) => { const [x, y] = [flat(a), flat(b)]; if (x.length !== y.length) throw E.NA; const rows = x.map((v, i) => [v, y[i]]).filter(([v, w]) => typeof v === "number" && typeof w === "number"); if (!rows.length) throw E.DIV; return rows; };
const fit = (ys, xs) => { const rows = paired(xs, ys); const [mx, my] = [mean(rows.map((r) => r[0])), mean(rows.map((r) => r[1]))]; const sxy = sum(rows.map(([x, y]) => (x - mx) * (y - my))); const sxx = sum(rows.map(([x]) => (x - mx) ** 2)); const syy = sum(rows.map(([, y]) => (y - my) ** 2)); return { slope: sxy / nonzero(sxx), r: sxy / nonzero(Math.sqrt(sxx * syy)), mx, my }; };
whole("CORREL(range1, range2)", "How closely two lists move together.", ([a, b]) => fit(b, a).r);
whole("SLOPE(known_y, known_x)", "The slope of the best-fit line.", ([y, x]) => fit(y, x).slope);
whole("INTERCEPT(known_y, known_x)", "Where the best-fit line crosses the axis.", ([y, x]) => { const f = fit(y, x); return f.my - f.slope * f.mx; });
whole("RSQ(known_y, known_x)", "How well a straight line fits.", ([y, x]) => fit(y, x).r ** 2);
whole("FORECAST(x, known_y, known_x)", "A predicted value on the best-fit line.", ([at, y, x]) => { const f = fit(y, x); return spread([at], ([v]) => f.my + f.slope * (toNum(v) - f.mx)); });
alias("FORECAST.LINEAR", "FORECAST");
whole("GEOMEAN(number1, …)", "The geometric mean, for growth rates.", (args) => { const list = numbers(args); if (list.some((n) => n <= 0)) throw E.NUM; return Math.exp(mean(list.map(Math.log))); });

/* ---------- logic ---------- */
category = "Logic";
const yes = (args) => args.flatMap((arg) => (arg instanceof Ref || isGrid(arg) ? flat(arg).filter((v) => typeof v === "number" || typeof v === "boolean" || isErr(v)) : [arg])).map(toBool);
lazy("IF(test, value_if_true, [value_if_false])", "Chooses between two answers.", (args, ctx) => {
  const test = ctx.run(args[0]);
  const branch = (ok) => (args[ok ? 1 : 2] ? ctx.run(args[ok ? 1 : 2]) : ok);
  if (!isGrid(test) && !(test instanceof Ref && !test.single)) return branch(B(test));
  return spread([test, branch(true), branch(false)], ([ok, a, b]) => (toBool(ok) ? a : b) ?? 0);
});
lazy("IFS(test1, value1, …)", "The answer beside the first test that passes.", (args, ctx) => {
  for (let i = 0; i + 1 < args.length; i += 2) if (B(ctx.run(args[i]))) return ctx.run(args[i + 1]);
  throw E.NA;
});
lazy("SWITCH(value, case1, result1, …, [default])", "The result beside the matching case.", (args, ctx) => {
  const value = one(ctx.run(args[0]));
  let i = 1;
  for (; i + 1 < args.length; i += 2) if (order(value, one(ctx.run(args[i]))) === 0) return ctx.run(args[i + 1]);
  if (i < args.length) return ctx.run(args[i]);
  throw E.NA;
});
const instead = (when) => (args, ctx) => {
  const value = ctx.run(args[0]);
  const cells = value instanceof Ref ? value.grid() : value;
  if (isGrid(cells) && (cells.length > 1 || cells[0]?.length > 1)) return cells.map((row) => row.map((v) => (isErr(v) && when(v) ? one(ctx.run(args[1])) ?? "" : v)));
  const v = isGrid(cells) ? cells[0]?.[0] : cells;
  return isErr(v) && when(v) ? (args[1] ? ctx.run(args[1]) : "") : v;
};
lazy("IFERROR(value, value_if_error)", "Another answer when the first one fails.", instead(() => true));
lazy("IFNA(value, value_if_na)", "Another answer when nothing was found.", instead((e) => e === E.NA));
whole("AND(test1, …)", "TRUE when every test is true.", (args) => yes(args).every(Boolean));
whole("OR(test1, …)", "TRUE when any test is true.", (args) => yes(args).some(Boolean));
whole("XOR(test1, …)", "TRUE when an odd number of tests are true.", (args) => yes(args).filter(Boolean).length % 2 === 1);
each("NOT(test)", "Flips TRUE and FALSE.", "b", (v) => !v);
whole("TRUE()", "The value TRUE.", () => true);
whole("FALSE()", "The value FALSE.", () => false);
lazy("LET(name1, value1, …, calculation)", "Names a value so a long formula stays readable.", (args, ctx) => {
  let scope = ctx;
  for (let i = 0; i + 1 < args.length; i += 2) {
    if (args[i].k !== "name") throw E.NAME;
    scope = scope.with(args[i].v, scope.run(args[i + 1]));
  }
  if (args.length % 2 === 0) throw E.VALUE;
  return scope.run(args[args.length - 1]);
});

/* ---------- text ---------- */
category = "Text";
whole("CONCAT(text1, …)", "Joins text together.", (args) => args.flatMap(flat).map(toText).join(""));
alias("CONCATENATE", "CONCAT");
whole("TEXTJOIN(separator, skip_empty, text1, …)", "Joins text with something in between.", ([by, skip, ...rest]) => { const list = rest.flatMap(flat).map(toText); return (B(skip) ? list.filter(Boolean) : list).join(T(by)); });
each("LEFT(text, [count])", "The first characters.", "tn", (t, n = 1) => { if (n < 0) throw E.VALUE; return t.slice(0, n); });
each("RIGHT(text, [count])", "The last characters.", "tn", (t, n = 1) => { if (n < 0) throw E.VALUE; return n ? t.slice(-n) : ""; });
each("MID(text, start, count)", "Characters from the middle.", "tnn", (t, s, n) => { if (s < 1 || n < 0) throw E.VALUE; return t.substr(s - 1, n); });
each("LEN(text)", "How many characters.", "t", (t) => t.length);
each("UPPER(text)", "Text in capitals.", "t", (t) => t.toUpperCase());
each("LOWER(text)", "Text in lowercase.", "t", (t) => t.toLowerCase());
each("PROPER(text)", "Capitalises Each Word.", "t", (t) => t.toLowerCase().replace(/(^|[^\p{L}])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()));
each("TRIM(text)", "Removes extra spaces.", "t", (t) => t.replace(/ +/g, " ").replace(/^ | $/g, ""));
// eslint-disable-next-line no-control-regex
each("CLEAN(text)", "Removes characters that can't be printed.", "t", (t) => t.replace(/[\u0000-\u001f]/g, ""));
each("SUBSTITUTE(text, old, new, [which])", "Swaps some text for other text.", "tttn", (t, a, b, which) => { if (!a) return t; if (which === undefined) return t.split(a).join(b); const parts = t.split(a); return parts.length <= which ? t : parts.slice(0, which).join(a) + b + parts.slice(which).join(a); });
each("REPLACE(text, start, count, new)", "Swaps characters at a position.", "tnnt", (t, s, n, b) => t.slice(0, s - 1) + b + t.slice(s - 1 + n));
each("FIND(find, within, [start])", "Where text begins, matching capitals.", "ttn", (a, t, s = 1) => { const i = t.indexOf(a, s - 1); if (i < 0) throw E.VALUE; return i + 1; });
each("SEARCH(find, within, [start])", "Where text begins, ignoring capitals.", "ttn", (a, t, s = 1) => { const i = t.slice(s - 1).search(wildcard(a, false)); if (i < 0) throw E.VALUE; return i + s; });
whole("TEXT(value, format)", "A number or date written in a format.", ([value, format], ctx) => spread([value, format], ([v, f]) => { if (isErr(v)) throw v; const n = typeof v === "string" ? numberFrom(v, ctx.region) ?? v : v ?? 0; return formatValue(n, toText(f), ctx.region).text; }));
each("VALUE(text)", "Text that looks like a number, as a number.", "v", (t) => toNum(t));
each("REPT(text, times)", "Repeats text.", "tn", (t, n) => { if (n < 0 || t.length * n > 32767) throw E.VALUE; return t.repeat(n); });
each("EXACT(text1, text2)", "TRUE when two texts match exactly.", "t", (a, b) => a === b);
each("CHAR(number)", "The character for a code.", "n", (n) => String.fromCharCode(n));
each("CODE(text)", "The code of the first character.", "t", (t) => { if (!t) throw E.VALUE; return t.charCodeAt(0); });
each("DOLLAR(number, [digits])", "A number as currency text.", "n", (n, d = 2) => formatValue(n, `$#,##0${d > 0 ? `.${"0".repeat(d)}` : ""};($#,##0${d > 0 ? `.${"0".repeat(d)}` : ""})`).text);
each("FIXED(number, [digits])", "A number as text with set decimals.", "n", (n, d = 2) => formatValue(n, `#,##0${d > 0 ? `.${"0".repeat(d)}` : ""}`).text);
each("TEXTBEFORE(text, separator)", "The text before a separator.", "t", (t, by) => { const i = t.indexOf(by); if (i < 0) throw E.NA; return t.slice(0, i); });
each("TEXTAFTER(text, separator)", "The text after a separator.", "t", (t, by) => { const i = t.indexOf(by); if (i < 0) throw E.NA; return t.slice(i + by.length); });
whole("TEXTSPLIT(text, column_separator, [row_separator])", "Splits text across cells.", ([t, by, rows]) => { const lines = rows === undefined ? [T(t)] : T(t).split(T(rows)); const grid = lines.map((line) => line.split(T(by))); const wide = Math.max(...grid.map((row) => row.length)); return grid.map((row) => Array.from({ length: wide }, (_, i) => row[i] ?? E.NA)); });

/* ---------- dates ---------- */
category = "Dates";
const dateFrom = (y, m, d) => { const base = new Date(Date.UTC(2000, 0, 1)); base.setUTCFullYear(y < 1900 ? y + 1900 : y, m - 1, d); return finite(serialOf(base.getUTCFullYear(), base.getUTCMonth() + 1, base.getUTCDate())); };
const months = (serial, by, end) => { const p = partsOf(Math.floor(serial)); const last = new Date(Date.UTC(p.y, p.m + Math.trunc(by), 0)); const [y, m, d] = [last.getUTCFullYear(), last.getUTCMonth() + 1, last.getUTCDate()]; return serialOf(y, m, end ? d : Math.min(p.d, d)); };
whole("TODAY()", "Today's date.", () => Math.floor(nowSerial()));
whole("NOW()", "Today's date and time.", () => nowSerial());
each("DATE(year, month, day)", "A date from its parts.", "n", (y, m, d) => dateFrom(Math.trunc(y), Math.trunc(m), Math.trunc(d)));
each("TIME(hour, minute, second)", "A time from its parts.", "n", (h, m, s) => ((h * 3600 + m * 60 + s) / 86400) % 1);
const part = (name, hint, run) => each(`${name}(date)`, hint, "n", (n) => { if (n < 0) throw E.NUM; return run(partsOf(n)); });
part("YEAR", "The year of a date.", (p) => p.y);
part("MONTH", "The month of a date, 1 to 12.", (p) => p.m);
part("DAY", "The day of the month.", (p) => p.d);
part("HOUR", "The hour of a time.", (p) => p.h);
part("MINUTE", "The minute of a time.", (p) => p.min);
part("SECOND", "The second of a time.", (p) => p.s);
each("WEEKDAY(date, [type])", "The day of the week. Type 2 starts on Monday.", "n", (n, type = 1) => { const { wd } = partsOf(n); return type === 1 ? wd + 1 : type === 2 ? wd || 7 : type === 3 ? (wd + 6) % 7 : wd + 1; });
each("WEEKNUM(date, [type])", "The week of the year.", "n", (n, type = 1) => { const p = partsOf(n); const jan = serialOf(p.y, 1, 1); const start = (partsOf(jan).wd + (type === 2 ? 6 : 0)) % 7; return Math.floor((Math.floor(n) - jan + start) / 7) + 1; });
each("ISOWEEKNUM(date)", "The ISO week of the year.", "n", (n) => { const day = Math.floor(n); const thursday = day - ((partsOf(day).wd + 6) % 7) + 3; return Math.floor((thursday - serialOf(partsOf(thursday).y, 1, 1)) / 7) + 1; });
each("EDATE(date, months)", "The same day, months away.", "n", (n, by) => months(n, by, false));
each("EOMONTH(date, months)", "The last day of a month.", "n", (n, by) => months(n, by, true));
whole("DATEVALUE(text)", "Text that looks like a date, as a date.", ([text], ctx) => spread([text], ([t]) => { const { v, format } = parseInput(toText(t), ctx.region); if (typeof v !== "number" || !format) throw E.VALUE; return Math.floor(v); }));
whole("TIMEVALUE(text)", "Text that looks like a time, as a time.", ([text], ctx) => { const { v } = parseInput(T(text), ctx.region); if (typeof v !== "number") throw E.VALUE; return v % 1; });
each("DAYS(end, start)", "How many days between two dates.", "n", (a, b) => Math.floor(a) - Math.floor(b));
each("DATEDIF(start, end, unit)", "The gap between dates: \"D\", \"M\", \"Y\", \"MD\", \"YM\" or \"YD\".", "nnt", (a, b, unit) => {
  if (a > b) throw E.NUM;
  const [p, q] = [partsOf(Math.floor(a)), partsOf(Math.floor(b))];
  const all = (q.y - p.y) * 12 + q.m - p.m - (q.d < p.d ? 1 : 0);
  switch (unit.toUpperCase()) {
    case "D": return Math.floor(b) - Math.floor(a);
    case "M": return all;
    case "Y": return Math.floor(all / 12);
    case "YM": return all % 12;
    case "MD": return Math.floor(b) - months(a, all, false);
    case "YD": return Math.floor(b) - months(a, Math.floor(all / 12) * 12, false);
    default: throw E.NUM;
  }
});
const daysOff = (list) => new Set(list === undefined ? [] : flat(list).filter((v) => typeof v === "number").map(Math.floor));
const works = (day, off) => ![0, 6].includes(partsOf(day).wd) && !off.has(day);
whole("NETWORKDAYS(start, end, [holidays])", "Working days between two dates.", ([a, b, holidays]) => { const off = daysOff(holidays); const [x, y] = [Math.floor(N(a)), Math.floor(N(b))]; if (Math.abs(y - x) > 200000) throw E.NUM; let count = 0; for (let d = Math.min(x, y); d <= Math.max(x, y); d += 1) if (works(d, off)) count += 1; return y < x ? -count : count; });
whole("WORKDAY(start, days, [holidays])", "The date a number of working days away.", ([a, n, holidays]) => { const off = daysOff(holidays); let day = Math.floor(N(a)); let left = Math.abs(Math.trunc(N(n))); if (left > 100000) throw E.NUM; const step = N(n) < 0 ? -1 : 1; while (left) { day += step; if (works(day, off)) left -= 1; } return day; });
each("YEARFRAC(start, end, [basis])", "The share of a year between two dates.", "n", (a, b, basis = 0) => {
  const [x, y] = a < b ? [Math.floor(a), Math.floor(b)] : [Math.floor(b), Math.floor(a)];
  if (basis === 3) return (y - x) / 365;
  if (basis === 2) return (y - x) / 360;
  const [p, q] = [partsOf(x), partsOf(y)];
  if (basis === 1) { const years = q.y - p.y + 1; return (y - x) / ((serialOf(q.y + 1, 1, 1) - serialOf(p.y, 1, 1)) / years); }
  const d1 = Math.min(p.d, 30);
  const d2 = basis === 4 ? Math.min(q.d, 30) : q.d === 31 && d1 === 30 ? 30 : q.d;
  return ((q.y - p.y) * 360 + (q.m - p.m) * 30 + d2 - d1) / 360;
});

/* ---------- finding things ---------- */
category = "Lookup";
const sameAs = (value) => { const like = typeof value === "string" && /[*?~]/.test(value) ? wildcard(value) : null; return (v) => (like ? typeof v === "string" && like.test(v) : filled(v) && !isErr(v) && typeof v === typeof value && order(v, value) === 0); };
const lastUpTo = (list, value) => { let [low, high] = [0, list.length - 1]; let best = -1; while (low <= high) { const mid = (low + high) >> 1; let at = mid; while (at >= low && (typeof list[at] !== typeof value)) at -= 1; if (at < low) { low = mid + 1; continue; } if (order(list[at], value) <= 0) { best = at; low = mid + 1; } else high = at - 1; } return best; };
const lookup = (across) => ([value, table, index, approx]) => {
  const rows = gridOf(table);
  const grid = across ? rows[0].map((_, i) => rows.map((row) => row[i])) : rows;
  const col = Math.trunc(N(index)) - 1;
  if (col < 0) throw E.VALUE;
  if (col >= (grid[0]?.length || 0)) throw E.REF;
  const keys = grid.map((row) => row[0]);
  return spread([value], ([v]) => {
    if (isErr(v)) throw v;
    const key = v ?? 0;
    const at = B(approx, true) ? lastUpTo(keys, key) : keys.findIndex(sameAs(key));
    if (at < 0) throw E.NA;
    return grid[at][col] ?? 0;
  });
};
whole("VLOOKUP(value, table, column, [approximate])", "Finds a value in the first column and returns another column of that row. End with FALSE for an exact match.", lookup(false));
whole("HLOOKUP(value, table, row, [approximate])", "Finds a value in the first row and returns another row of that column.", lookup(true));
function position(list, value, mode, search) {
  const key = value ?? 0;
  const back = search < 0;
  const find = (test) => { if (back) { for (let i = list.length - 1; i >= 0; i -= 1) if (test(list[i])) return i; return -1; } return list.findIndex(test); };
  const exact = typeof key === "string" && mode !== 2 ? (v) => typeof v === "string" && v.toLowerCase() === key.toLowerCase() : sameAs(key);
  const hit = find(exact);
  if (hit >= 0 || mode === 0 || mode === 2) return hit;
  let best = -1;
  list.forEach((v, i) => { if (!filled(v) || isErr(v) || typeof v !== typeof key) return; const rank = order(v, key); if ((mode < 0 ? rank < 0 : rank > 0) && (best < 0 || (mode < 0 ? order(v, list[best]) > 0 : order(v, list[best]) < 0))) best = i; });
  return best;
}
whole("XLOOKUP(value, lookup_range, return_range, [if_not_found], [match], [search])", "Finds a value in one range and returns the matching cell of another.", ([value, where, back, missing, mode, search]) => {
  const list = flat(where);
  const down = gridOf(where)[0].length === 1 || gridOf(where).length > 1;
  const from = gridOf(back);
  const [m, s] = [N(mode, 0), N(search, 1)];
  const pick = (at) => (down ? from[at] : from.map((row) => row[at]));
  if ((value instanceof Ref && value.single) || !(value instanceof Ref || isGrid(value))) {
    const at = position(list, one(value), m, s);
    if (at < 0) { if (missing === undefined) throw E.NA; return missing; }
    const row = pick(at);
    if (!row) throw E.VALUE;
    return row.length === 1 ? row[0] ?? 0 : down ? [row] : column(row);
  }
  return spread([value], ([v]) => { const at = position(list, v, m, s); if (at < 0) { if (missing === undefined) throw E.NA; return one(missing); } return pick(at)?.[0] ?? 0; });
});
whole("MATCH(value, range, [type])", "Where a value sits in a range. 0 looks for an exact match.", ([value, range, type]) => {
  const list = flat(range);
  const mode = N(type, 1);
  return spread([value], ([v]) => {
    if (isErr(v)) throw v;
    let at;
    if (mode === 0) at = list.findIndex(sameAs(v ?? 0));
    else if (mode > 0) at = lastUpTo(list, v ?? 0);
    else { at = -1; for (let i = 0; i < list.length && filled(list[i]) && order(list[i], v) >= 0; i += 1) at = i; }
    if (at < 0) throw E.NA;
    return at + 1;
  });
});
whole("XMATCH(value, range, [match], [search])", "Where a value sits in a range, exact by default.", ([value, range, mode, search]) => spread([value], ([v]) => { const at = position(flat(range), v, N(mode, 0), N(search, 1)); if (at < 0) throw E.NA; return at + 1; }));
whole("INDEX(range, row, [column])", "The cell at a row and column of a range.", ([range, row, col], ctx) => {
  const grid = gridOf(range);
  let [r, c] = [Math.trunc(N(row, 0)), Math.trunc(N(col, 0))];
  if (col === undefined && grid.length === 1) [r, c] = [1, r];
  if (r < 0 || c < 0 || r > grid.length || c > grid[0].length) throw E.REF;
  if (range instanceof Ref) return new Ref(ctx.calc, range.sheet, range.r1 + (r ? r - 1 : 0), range.c1 + (c ? c - 1 : 0), r ? range.r1 + r - 1 : range.r2, c ? range.c1 + c - 1 : range.c2);
  const rows = r ? [grid[r - 1]] : grid;
  return c ? rows.map((line) => [line[c - 1]]) : rows;
});
lazy("CHOOSE(index, value1, …)", "Picks a value by its number.", (args, ctx) => { const at = Math.trunc(N(ctx.run(args[0]))); if (at < 1 || at >= args.length) throw E.VALUE; return ctx.run(args[at]); });
const needRef = (value) => { if (!(value instanceof Ref)) throw E.VALUE; return value; };
whole("ROW([cell])", "The row number.", ([ref], ctx) => { if (ref === undefined) return ctx.r + 1; const { r1, r2 } = needRef(ref); return r1 === r2 ? r1 + 1 : column(Array.from({ length: Math.min(r2 - r1 + 1, 100000) }, (_, i) => r1 + i + 1)); });
whole("COLUMN([cell])", "The column number.", ([ref], ctx) => { if (ref === undefined) return ctx.c + 1; const { c1, c2 } = needRef(ref); return c1 === c2 ? c1 + 1 : [Array.from({ length: c2 - c1 + 1 }, (_, i) => c1 + i + 1)]; });
whole("ROWS(range)", "How many rows a range has.", ([range]) => (range instanceof Ref ? range.r2 - range.r1 + 1 : gridOf(range).length));
whole("COLUMNS(range)", "How many columns a range has.", ([range]) => (range instanceof Ref ? range.c2 - range.c1 + 1 : gridOf(range)[0].length));
whole("OFFSET(cell, rows, columns, [height], [width])", "A range some distance from a cell.", ([ref, dr, dc, h, w], ctx) => {
  const { sheet, r1, c1, r2, c2 } = needRef(ref);
  const [r, c] = [r1 + Math.trunc(N(dr)), c1 + Math.trunc(N(dc))];
  const [height, width] = [Math.trunc(N(h, r2 - r1 + 1)), Math.trunc(N(w, c2 - c1 + 1))];
  if (r < 0 || c < 0 || height < 1 || width < 1) throw E.REF;
  return new Ref(ctx.calc, sheet, r, c, r + height - 1, c + width - 1);
});
whole("INDIRECT(text)", "The cell a text names, such as \"B\" & 4.", ([text], ctx) => ctx.refFrom(T(text)));
whole("ADDRESS(row, column, [type], , [sheet])", "A cell's name as text.", ([r, c, type, , sheet]) => { const kind = N(type, 1); return refText({ kind: "cell", sheet: sheet === undefined ? null : T(sheet), a: { r: N(r) - 1, c: N(c) - 1, ar: kind < 3, ac: kind === 1 || kind === 3 } }); });
whole("FORMULATEXT(cell)", "The formula inside a cell, as text.", ([ref], ctx) => { const raw = ctx.calc.raw(needRef(ref).sheet, ref.r1, ref.c1); if (typeof raw !== "string" || raw[0] !== "=") throw E.NA; return raw; });
whole("HYPERLINK(address, [text])", "A link with its own words.", ([url, text]) => (text === undefined ? T(url) : one(text)));
const keep = (grid) => { if (!grid.length || !grid[0].length) throw E.CALC; return grid; };
const turned = (grid) => grid[0].map((_, c) => grid.map((row) => row[c] ?? null));
whole("TRANSPOSE(range)", "Turns rows into columns.", ([range]) => turned(gridOf(range)));
whole("FILTER(range, include, [if_empty])", "Only the rows that pass a test.", ([range, include, none]) => {
  const grid = gridOf(range);
  const test = gridOf(include);
  const hit = (v) => toBool(v);
  let out;
  if (test.length === grid.length && test[0].length === 1) out = grid.filter((_, i) => hit(test[i][0]));
  else if (test.length === 1 && test[0].length === grid[0].length) { out = grid.map((row) => row.filter((_, i) => hit(test[0][i]))); if (!out[0].length) out = []; }
  else throw E.VALUE;
  if (!out.length) { if (none === undefined) throw E.CALC; return none; }
  return out;
});
const ranked = (a, b, by) => { const [x, y] = [filled(a) && a !== "", filled(b) && b !== ""]; if (!x || !y) return x === y ? 0 : x ? -1 : 1; return order(a, b) * by; };
whole("SORT(range, [column], [direction])", "The rows in order. Direction -1 sorts downwards.", ([range, index, way]) => { const at = N(index, 1) - 1; const grid = gridOf(range); if (at < 0 || at >= grid[0].length) throw E.VALUE; return [...grid].sort((a, b) => ranked(a[at], b[at], N(way, 1))); });
whole("SORTBY(range, by1, [direction1], …)", "The rows in the order of another range.", ([range, ...keys]) => { const grid = gridOf(range); const by = []; for (let i = 0; i < keys.length; i += 2) by.push([flat(keys[i]), N(keys[i + 1], 1)]); if (by.some(([list]) => list.length !== grid.length)) throw E.VALUE; return grid.map((_, i) => i).sort((a, b) => by.reduce((done, [list, way]) => done || ranked(list[a], list[b], way), 0)).map((i) => grid[i]); });
whole("UNIQUE(range, [by_column], [once_only])", "The rows with repeats removed.", ([range, by, once]) => {
  const grid = B(by, false) ? turned(gridOf(range)) : gridOf(range);
  const seen = new Map();
  grid.forEach((row) => { const key = JSON.stringify(row.map((v) => (typeof v === "string" ? v.toLowerCase() : isErr(v) ? v.code : v ?? null))); if (seen.has(key)) seen.get(key).n += 1; else seen.set(key, { row, n: 1 }); });
  const out = keep([...seen.values()].filter(({ n }) => !B(once, false) || n === 1).map(({ row }) => row));
  return B(by, false) ? turned(out) : out;
});
const slice = (list, n, drop) => (n === undefined ? list : drop ? (n >= 0 ? list.slice(n) : list.slice(0, n)) : n >= 0 ? list.slice(0, n) : list.slice(n));
const cut = (drop) => ([range, rows, cols]) => keep(slice(gridOf(range), rows === undefined ? undefined : N(rows), drop).map((row) => slice(row, cols === undefined ? undefined : N(cols), drop)));
whole("TAKE(range, rows, [columns])", "The first rows, or the last with a minus.", cut(false));
whole("DROP(range, rows, [columns])", "Everything but the first rows.", cut(true));
whole("VSTACK(range1, …)", "Puts ranges on top of each other.", (args) => { const all = args.flatMap(gridOf); const wide = Math.max(...all.map((row) => row.length)); return all.map((row) => Array.from({ length: wide }, (_, i) => (i < row.length ? row[i] : E.NA))); });
whole("HSTACK(range1, …)", "Puts ranges side by side.", (args) => { const all = args.map(gridOf); const tall = Math.max(...all.map((grid) => grid.length)); return Array.from({ length: tall }, (_, r) => all.flatMap((grid) => grid[r] || grid[0].map(() => E.NA))); });

/* ---------- money ---------- */
category = "Finance";
const pmt = (rate, n, pv, fv, type) => { if (!n) throw E.NUM; if (!rate) return -(pv + fv) / n; const g = (1 + rate) ** n; return -(rate * (pv * g + fv)) / ((g - 1) * (1 + rate * type)); };
const fvOf = (rate, n, p, pv, type) => (rate ? -(pv * (1 + rate) ** n + (p * (1 + rate * type) * ((1 + rate) ** n - 1)) / rate) : -(pv + p * n));
each("PMT(rate, periods, amount, [future], [type])", "The payment for a loan at a fixed rate.", "n", (r, n, pv, fv = 0, type = 0) => pmt(r, n, pv, fv, type ? 1 : 0));
each("FV(rate, periods, payment, [present], [type])", "What savings grow to.", "n", (r, n, p, pv = 0, type = 0) => fvOf(r, n, p, pv, type ? 1 : 0));
each("PV(rate, periods, payment, [future], [type])", "What future payments are worth today.", "n", (r, n, p, fv = 0, type = 0) => (r ? -(fv + (p * (1 + r * (type ? 1 : 0)) * ((1 + r) ** n - 1)) / r) / (1 + r) ** n : -(fv + p * n)));
each("NPER(rate, payment, present, [future], [type])", "How many payments it takes.", "n", (r, p, pv, fv = 0, type = 0) => { if (!r) return -(pv + fv) / nonzero(p); const k = (p * (1 + r * (type ? 1 : 0))) / r; return finite(Math.log((k - fv) / (pv + k)) / Math.log(1 + r)); });
const interest = (r, per, n, pv, fv) => { if (per < 1 || per > n) throw E.NUM; return fvOf(r, per - 1, pmt(r, n, pv, fv, 0), pv, 0) * r; };
each("IPMT(rate, period, periods, amount, [future])", "The interest part of one payment.", "n", (r, per, n, pv, fv = 0) => interest(r, per, n, pv, fv));
each("PPMT(rate, period, periods, amount, [future])", "The part of one payment that pays the loan down.", "n", (r, per, n, pv, fv = 0) => pmt(r, n, pv, fv, 0) - interest(r, per, n, pv, fv));
// Finds where a smooth function crosses zero: Newton first, halving if it strays.
function solve(f, guess) {
  let x = guess;
  for (let i = 0; i < 60; i += 1) {
    const y = f(x);
    if (Math.abs(y) < 1e-9) return x;
    const slope = (f(x + 1e-6) - y) / 1e-6;
    const next = x - y / slope;
    if (!Number.isFinite(next) || next <= -1) break;
    if (Math.abs(next - x) < 1e-12) return next;
    x = next;
  }
  let [low, high] = [-0.9999, 10];
  if (f(low) * f(high) > 0) throw E.NUM;
  for (let i = 0; i < 200; i += 1) { const mid = (low + high) / 2; if (f(low) * f(mid) <= 0) high = mid; else low = mid; }
  return (low + high) / 2;
}
whole("RATE(periods, payment, present, [future], [type], [guess])", "The interest rate of a loan.", ([n, p, pv, fv, type, guess]) => { const [a, b, c, d, t] = [N(n), N(p), N(pv), N(fv, 0), N(type, 0) ? 1 : 0]; return solve((r) => fvOf(r, a, b, c, t) - d, N(guess, 0.1)); });
whole("NPV(rate, value1, …)", "What a run of payments is worth today.", ([rate, ...rest]) => { const r = N(rate); return sum(numbers(rest).map((v, i) => v / (1 + r) ** (i + 1))); });
whole("IRR(values, [guess])", "The return on a run of payments.", ([range, guess]) => { const list = numbers([range]); if (!list.some((v) => v > 0) || !list.some((v) => v < 0)) throw E.NUM; return solve((r) => sum(list.map((v, i) => v / (1 + r) ** i)), N(guess, 0.1)); });
const dated = (values, dates) => { const [v, d] = [numbers([values]), numbers([dates])]; if (v.length !== d.length) throw E.NUM; return v.map((x, i) => [x, (d[i] - d[0]) / 365]); };
whole("XNPV(rate, values, dates)", "What dated payments are worth today.", ([rate, values, dates]) => { const r = N(rate); return sum(dated(values, dates).map(([v, t]) => v / (1 + r) ** t)); });
whole("XIRR(values, dates, [guess])", "The yearly return on dated payments.", ([values, dates, guess]) => { const list = dated(values, dates); if (!list.some(([v]) => v > 0) || !list.some(([v]) => v < 0)) throw E.NUM; return solve((r) => sum(list.map(([v, t]) => v / (1 + r) ** t)), N(guess, 0.1)); });
each("SLN(cost, salvage, life)", "The same depreciation every year.", "n", (cost, salvage, life) => (cost - salvage) / nonzero(life));
each("SYD(cost, salvage, life, period)", "Depreciation that shrinks each year.", "n", (cost, salvage, life, per) => { if (per < 1 || per > life) throw E.NUM; return ((cost - salvage) * (life - per + 1) * 2) / (life * (life + 1)); });
each("DDB(cost, salvage, life, period, [factor])", "Fast depreciation, double by default.", "n", (cost, salvage, life, per, factor = 2) => { let left = cost; let out = 0; for (let i = 1; i <= per; i += 1) { out = Math.max(0, Math.min((left * factor) / life, left - salvage)); left -= out; } return out; });
each("EFFECT(rate, periods)", "The real yearly rate after compounding.", "n", (r, n) => { if (r <= 0 || n < 1) throw E.NUM; return (1 + r / Math.trunc(n)) ** Math.trunc(n) - 1; });
each("NOMINAL(rate, periods)", "The stated yearly rate.", "n", (r, n) => { if (r <= 0 || n < 1) throw E.NUM; return Math.trunc(n) * ((1 + r) ** (1 / Math.trunc(n)) - 1); });

/* ---------- checks ---------- */
category = "Checks";
const check = (name, hint, test) => whole(`${name}(value)`, hint, ([value]) => spread([value], ([v]) => test(v)));
check("ISBLANK", "TRUE for an empty cell.", (v) => !filled(v));
check("ISNUMBER", "TRUE for a number.", (v) => typeof v === "number");
check("ISTEXT", "TRUE for text.", (v) => typeof v === "string");
check("ISNONTEXT", "TRUE for anything but text.", (v) => typeof v !== "string");
check("ISLOGICAL", "TRUE for TRUE or FALSE.", (v) => typeof v === "boolean");
check("ISERROR", "TRUE for any error.", (v) => isErr(v));
check("ISERR", "TRUE for any error but #N/A.", (v) => isErr(v) && v !== E.NA);
check("ISNA", "TRUE for #N/A.", (v) => v === E.NA);
check("ISEVEN", "TRUE for an even number.", (v) => Math.trunc(toNum(v)) % 2 === 0);
check("ISODD", "TRUE for an odd number.", (v) => Math.trunc(toNum(v)) % 2 !== 0);
check("N", "A value as a number.", (v) => { if (isErr(v)) throw v; return typeof v === "number" ? v : v === true ? 1 : 0; });
whole("ISFORMULA(cell)", "TRUE when a cell holds a formula.", ([ref], ctx) => String(ctx.calc.raw(needRef(ref).sheet, ref.r1, ref.c1) ?? "")[0] === "=");
whole("NA()", "The #N/A error.", () => { throw E.NA; });

export const FUNCTIONS = Object.values(REGISTRY).filter((item) => !item.hidden).sort((a, b) => (a.name < b.name ? -1 : 1));
export const CATEGORIES = [...new Set(FUNCTIONS.map((item) => item.category))].sort();
// Names that resolve to a cell address are never functions.
export const isFunction = (name) => Boolean(REGISTRY[String(name).toUpperCase()]) && !parseRef(name);
