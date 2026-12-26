// Goal Seek and Solver: they try values in the cells and read the answers back
// from the calculation engine, so any formula the sheet can work out will do.
import { calculate } from "./engine.js";
import { setCells, withSheet } from "./model.js";

function tester(doc, index, cells) {
  return (values) => calculate(withSheet(doc, index, (sheet) => setCells(sheet, cells.map(([r, c], i) => [r, c, (cell) => ({ ...cell, v: values[i] })]))));
}
const num = (value) => (typeof value === "number" && Number.isFinite(value) ? value : typeof value === "boolean" ? Number(value) : NaN);

export function goalSeek(doc, index, { set, to, by }) {
  const run = tester(doc, index, [[by.r, by.c]]);
  const f = (x) => num(run([x]).read(index, set.r, set.c)) - to;
  const start = Number(calculate(doc).read(index, by.r, by.c)) || 0;
  const near = Math.max(1e-9, Math.abs(to) * 1e-10);
  let best = { x: start, miss: f(start) };
  const look = (x) => { const miss = f(x); if (Number.isFinite(miss) && (!Number.isFinite(best.miss) || Math.abs(miss) < Math.abs(best.miss))) best = { x, miss }; return miss; };
  // Newton steps first: most sheets are close to a straight line.
  let x = start;
  for (let i = 0; i < 60 && Math.abs(best.miss) > near; i += 1) {
    const step = Math.max(1e-6, Math.abs(x) * 1e-6);
    const [a, b] = [look(x), look(x + step)];
    const slope = (b - a) / step;
    if (!Number.isFinite(slope) || Math.abs(slope) < 1e-14) break;
    const next = x - a / slope;
    if (!Number.isFinite(next) || Math.abs(next - x) < 1e-15 * Math.max(1, Math.abs(x))) break;
    x = next;
  }
  // Then a wide search for a change of sign, halved until it closes.
  if (!(Math.abs(best.miss) <= near)) {
    const spots = [start];
    for (let k = -3; k <= 12; k += 0.5) spots.push(start + 10 ** k, start - 10 ** k);
    const tried = spots.sort((a, b) => a - b).map((at) => [at, look(at)]).filter(([, miss]) => Number.isFinite(miss));
    for (let i = 1; i < tried.length && Math.abs(best.miss) > near; i += 1) {
      let [[a, fa], [b, fb]] = [tried[i - 1], tried[i]];
      if (fa * fb > 0) continue;
      for (let n = 0; n < 200 && Math.abs(best.miss) > near; n += 1) { const mid = (a + b) / 2; const fm = look(mid); if (!Number.isFinite(fm)) break; if (fa * fm <= 0) [b, fb] = [mid, fm]; else [a, fa] = [mid, fm]; }
    }
  }
  const x2 = Number(best.x.toPrecision(12));
  const value = Math.abs(f(x2)) <= Math.max(near * 10, 1e-7 * Math.max(1, Math.abs(to))) ? x2 : best.x;
  return { x: value, got: f(value) + to, found: Math.abs(f(value)) <= Math.max(1e-6, Math.abs(to) * 1e-6) };
}

/* ---------- Solver ---------- */

// Straight-line problems: the simplex method on "maximise c·x, A·x ≤ b, x ≥ 0",
// with Bland's rule so it always stops. Returns null when nothing fits.
function simplex(c, A, b) {
  const [m, n] = [A.length, c.length];
  const T = A.map((row, i) => [...row, ...Array.from({ length: m }, (_, j) => (i === j ? 1 : 0)), b[i]]);
  const base = A.map((_, i) => n + i);
  const pivot = (r, k) => {
    const p = T[r][k];
    T[r] = T[r].map((v) => v / p);
    T.forEach((row, i) => { if (i !== r && row[k]) { const q = row[k]; T[i] = row.map((v, j) => v - q * T[r][j]); } });
    base[r] = k;
  };
  // Rows with a negative limit are repaired first.
  for (let guard = 0; guard < 2000; guard += 1) {
    const r = T.findIndex((row) => row[n + m] < -1e-9);
    if (r < 0) break;
    const k = T[r].slice(0, n + m).findIndex((v) => v < -1e-9);
    if (k < 0) return { none: true };
    let [best, at] = [T[r][n + m] / T[r][k], r];
    T.forEach((row, i) => { if (row[n + m] >= -1e-9 && row[k] > 1e-9 && row[n + m] / row[k] < best - 1e-12) { best = row[n + m] / row[k]; at = i; } });
    pivot(at, k);
    if (guard === 1999) return { none: true };
  }
  for (let guard = 0; guard < 5000; guard += 1) {
    const cost = (j) => (j < n ? c[j] : 0) - base.reduce((sum, item, i) => sum + (item < n ? c[item] : 0) * T[i][j], 0);
    let k = -1;
    for (let j = 0; j < n + m; j += 1) if (!base.includes(j) && cost(j) > 1e-9) { k = j; break; }
    if (k < 0) { const x = Array(n).fill(0); base.forEach((item, i) => { if (item < n) x[item] = T[i][n + m]; }); return { x }; }
    let [best, r] = [Infinity, -1];
    T.forEach((row, i) => { if (row[k] > 1e-9) { const q = row[n + m] / row[k]; if (q < best - 1e-12 || (Math.abs(q - best) <= 1e-12 && base[i] < base[r])) { best = q; r = i; } } });
    if (r < 0) return { endless: true };
    pivot(r, k);
  }
  return { none: true };
}

function whole(c, A, b, ints) {
  let best = null;
  const value = (x) => x.reduce((sum, v, i) => sum + v * c[i], 0);
  const todo = [[]];
  for (let guard = 0; todo.length && guard < 800; guard += 1) {
    const extra = todo.pop();
    const out = simplex(c, [...A, ...extra.map(([row]) => row)], [...b, ...extra.map(([, limit]) => limit)]);
    if (out.endless) return out;
    if (!out.x || (best && value(out.x) <= value(best) + 1e-9)) continue;
    const i = out.x.findIndex((v, at) => ints[at] && Math.abs(v - Math.round(v)) > 1e-6);
    if (i < 0) { best = out.x.map((v, at) => (ints[at] ? Math.round(v) : v)); continue; }
    const row = (sign) => c.map((_, at) => (at === i ? sign : 0));
    todo.push([...extra, [row(1), Math.floor(out.x[i])]], [...extra, [row(-1), -Math.ceil(out.x[i])]]);
  }
  return best ? { x: best } : { none: true };
}

// Anything curved: a Nelder–Mead search from several starts, where breaking a
// limit costs more the further it goes.
function search(score, start, ints) {
  let best = { x: start, s: score(start) };
  const n = start.length;
  const seeds = [start, start.map(() => 1), start.map((v) => v * 2 + 1), start.map(() => 10), start.map((v, i) => (i % 2 ? 5 : 0.5) + v)];
  seeds.forEach((seed) => {
    let points = [seed, ...seed.map((v, i) => seed.map((w, j) => (i === j ? w + (Math.abs(v) * 0.25 || 1) : w)))].map((x) => ({ x, s: score(x) }));
    for (let k = 0; k < 260 * Math.min(n, 6); k += 1) {
      points.sort((a, b) => a.s - b.s);
      if (Math.abs(points[n].s - points[0].s) < 1e-13 * (1 + Math.abs(points[0].s)) && Math.max(...points[0].x.map((v, i) => Math.abs(v - points[n].x[i]))) < 1e-9) break;
      const mid = seed.map((_, i) => points.slice(0, n).reduce((sum, point) => sum + point.x[i], 0) / n);
      const go = (t) => { const x = mid.map((v, i) => v + t * (points[n].x[i] - v)); return { x, s: score(x) }; };
      const flip = go(-1);
      if (flip.s < points[0].s) { const far = go(-2); points[n] = far.s < flip.s ? far : flip; } else if (flip.s < points[n - 1].s) points[n] = flip; else {
        const close = go(flip.s < points[n].s ? -0.5 : 0.5);
        if (close.s < Math.min(flip.s, points[n].s)) points[n] = close; else points = points.map((point, i) => (i ? (() => { const x = point.x.map((v, j) => points[0].x[j] + (v - points[0].x[j]) / 2); return { x, s: score(x) }; })() : point));
      }
    }
    points.sort((a, b) => a.s - b.s);
    if (points[0].s < best.s) [best] = points;
  });
  if (ints.some(Boolean)) {
    let x = best.x.map((v, i) => (ints[i] ? Math.round(v) : v));
    let s = score(x);
    for (let again = true; again;) { again = false; x.forEach((_, i) => { if (!ints[i]) return; [-1, 1].forEach((by) => { const next = x.map((v, j) => (j === i ? v + by : v)); const t = score(next); if (t < s - 1e-12) { x = next; s = t; again = true; } }); }); }
    best = { x, s };
  }
  return best.x;
}

// limits: { r, c, op: "le" | "ge" | "eq" | "int", value } for each cell held to one.
export function solve(doc, index, { goal, aim = "max", to = 0, vars, limits = [], positive = true }) {
  const cells = vars.slice(0, 100);
  const run = tester(doc, index, cells);
  const n = cells.length;
  const ints = cells.map(([r, c]) => limits.some((limit) => limit.op === "int" && limit.r === r && limit.c === c));
  const held = limits.filter((limit) => limit.op !== "int");
  const read = (x) => { const calc = run(x); return [num(calc.read(index, goal.r, goal.c)), ...held.map((limit) => num(calc.read(index, limit.r, limit.c)))]; };
  const now = calculate(doc);
  const start = cells.map(([r, c]) => num(now.read(index, r, c)) || 0);
  const zero = read(Array(n).fill(0));
  const unit = cells.map((_, i) => read(cells.map((__, j) => (i === j ? 1 : 0))).map((v, k) => v - zero[k]));
  const probe = cells.map((_, i) => 3.7 + i * 1.9);
  const straight = [zero, ...unit].flat().every(Number.isFinite) && read(probe).every((v, k) => Math.abs(v - zero[k] - unit.reduce((sum, row, i) => sum + row[k] * probe[i], 0)) <= 1e-7 * (1 + Math.abs(v)));
  let x;
  if (straight) {
    const A = [];
    const b = [];
    const add = (row, limit) => { A.push(row); b.push(limit); };
    held.forEach((limit, k) => {
      const row = unit.map((item) => item[k + 1]);
      if (limit.op !== "ge") add(row, limit.value - zero[k + 1]);
      if (limit.op !== "le") add(row.map((v) => -v), zero[k + 1] - limit.value);
    });
    let cost = unit.map((item) => (aim === "min" ? -item[0] : item[0]));
    if (aim === "value") { const row = unit.map((item) => item[0]); add(row, to - zero[0]); add(row.map((v) => -v), zero[0] - to); cost = cost.map(() => 0); }
    // Without "keep positive", every cell is the difference of two positive ones.
    const wide = positive ? (row) => row : (row) => row.flatMap((v) => [v, -v]);
    const out = whole(wide(cost), A.map(wide), b, positive ? ints : ints.flatMap((v) => [v, v]));
    if (out.endless) return { found: false, why: "The answer has no limit. Add a constraint that holds it." };
    if (out.none) return { found: false, why: "No values meet all the constraints." };
    x = positive ? out.x : cells.map((_, i) => out.x[2 * i] - out.x[2 * i + 1]);
  } else {
    let weight = 1e3;
    const broken = (values, at) => held.reduce((sum, limit, k) => { const gap = values[k + 1] - limit.value; const miss = limit.op === "le" ? Math.max(0, gap) : limit.op === "ge" ? Math.max(0, -gap) : Math.abs(gap); return sum + miss + miss * miss; }, 0) + (positive ? at.reduce((sum, v) => sum + (v < 0 ? -v + v * v : 0), 0) : 0);
    const score = (at) => { const values = read(at); if (!values.every(Number.isFinite)) return 1e300; const main = aim === "max" ? -values[0] : aim === "min" ? values[0] : Math.abs(values[0] - to); return main + weight * broken(values, at); };
    x = search(score, start, ints);
    weight = 1e6;
    x = search(score, x, ints);
  }
  x = x.map((v) => { const near = Number(v.toPrecision(10)); return Math.abs(near) < 1e-9 ? 0 : near; });
  const got = read(x);
  const fits = held.every((limit, k) => { const gap = got[k + 1] - limit.value; const slack = 1e-4 * Math.max(1, Math.abs(limit.value)); return limit.op === "le" ? gap <= slack : limit.op === "ge" ? gap >= -slack : Math.abs(gap) <= slack; });
  const reached = aim !== "value" || Math.abs(got[0] - to) <= 1e-4 * Math.max(1, Math.abs(to));
  return { found: fits && reached && Number.isFinite(got[0]), x, got: got[0], straight, why: fits ? (reached ? "" : "The closest answer doesn't reach that value.") : "No values were found that meet all the constraints." };
}
