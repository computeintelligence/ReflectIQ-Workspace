// Charts drawn from cells. A chart keeps the range it reads, never a copy of the
// numbers, so it always shows what the sheet says now.
import { codeOf, formatValue, general } from "./format.js";
import { isErr } from "./values.js";

export const CHART_KINDS = [
  { id: "column", name: "Column" }, { id: "stacked", name: "Stacked column" }, { id: "bar", name: "Bar" }, { id: "line", name: "Line" }, { id: "area", name: "Area" },
  { id: "combo", name: "Column and line" }, { id: "pie", name: "Pie" }, { id: "donut", name: "Donut" }, { id: "scatter", name: "Scatter" }, { id: "radar", name: "Radar" },
];
export const CHART_COLOURS = [
  { id: "blue", name: "Blue", colors: ["#2f5fb8", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899", "#84cc16"] },
  { id: "violet", name: "Violet", colors: ["#6d4aff", "#ec4899", "#0ea5e9", "#f59e0b", "#10b981", "#ef4444", "#14b8a6", "#a855f7"] },
  { id: "warm", name: "Warm", colors: ["#ea580c", "#dc2626", "#f59e0b", "#be185d", "#a16207", "#7c2d12", "#fb7185", "#facc15"] },
  { id: "calm", name: "Calm", colors: ["#0f766e", "#0284c7", "#4f46e5", "#65a30d", "#0891b2", "#475569", "#7dd3fc", "#5eead4"] },
  { id: "ink", name: "Grey", colors: ["#1f2937", "#6b7280", "#9ca3af", "#374151", "#4b5563", "#d1d5db", "#111827", "#e5e7eb"] },
];
export const coloursOf = (id) => (CHART_COLOURS.find((item) => item.id === id) || CHART_COLOURS[0]).colors;

// Reads the chart's range. The first row and column are names when they look
// like names; everything else is a list of numbers.
export function chartData(calc, index, data) {
  let ref;
  try { ref = calc.refFrom(data.source, index); } catch { return { labels: [], series: [], problem: "This chart's cells are gone. Choose a new range." }; }
  const used = calc.extent(ref.sheet);
  const [r2, c2] = [Math.min(ref.r2, Math.max(ref.r1, used.rows - 1)), Math.min(ref.c2, Math.max(ref.c1, used.cols - 1))];
  const turned = data.byRow;
  const [down, across] = turned ? [c2 - ref.c1 + 1, r2 - ref.r1 + 1] : [r2 - ref.r1 + 1, c2 - ref.c1 + 1];
  const pos = (i, j) => (turned ? [ref.r1 + j, ref.c1 + i] : [ref.r1 + i, ref.c1 + j]);
  const value = (i, j) => calc.read(ref.sheet, ...pos(i, j));
  const text = (i, j) => calc.text(ref.sheet, ...pos(i, j));
  const isNumber = (i, j) => typeof value(i, j) === "number";
  const dated = (j) => { const format = codeOf(calc.format(ref.sheet, ...pos(1, j)), calc.region); return /[dy]/i.test(format) && format !== "General"; };
  const head = data.header ?? (down > 1 && Array.from({ length: across }, (_, j) => j).slice(across > 1 ? 1 : 0).every((j) => !isNumber(0, j)));
  const first = head ? 1 : 0;
  const names = data.labels ?? (across > 1 && (Array.from({ length: Math.min(6, down - first) }, (_, i) => i + first).some((i) => typeof value(i, 0) === "string") || dated(0) || data.type === "scatter"));
  const start = names ? 1 : 0;
  const rows = Array.from({ length: Math.min(down - first, 500) }, (_, i) => i + first).filter((i) => Array.from({ length: across }, (_, j) => j).some((j) => value(i, j) !== null));
  const cols = Array.from({ length: Math.min(across - start, 24) }, (_, j) => j + start);
  return {
    labels: rows.map((i, n) => (names ? text(i, 0) : String(n + 1))),
    xs: rows.map((i, n) => (names && isNumber(i, 0) ? value(i, 0) : n + 1)),
    series: cols.map((j, n) => ({ name: head ? text(0, j) || `Series ${n + 1}` : `Series ${n + 1}`, values: rows.map((i) => (isNumber(i, j) && !isErr(value(i, j)) ? value(i, j) : null)) })),
    format: rows.length && cols.length ? calc.format(ref.sheet, ...pos(rows[0], cols[0])) : undefined,
    region: calc.region,
    head, names, ref, first, start, turned, count: rows.length,
  };
}

const esc = (value) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const f1 = (n) => Number(n.toFixed(1));
const FONT = "Inter, 'Segoe UI', Arial, sans-serif";
const say = (x, y, value, { size = 11, anchor = "middle", fill = "#5b6475", weight = 400, extra = "" } = {}) => `<text x="${f1(x)}" y="${f1(y)}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}" ${extra}>${esc(value)}</text>`;
const wide = (text, size = 11) => String(text).length * size * 0.56;
const short = (text, room, size = 11) => { const most = Math.max(2, Math.floor(room / (size * 0.56))); const t = String(text); return t.length > most ? `${t.slice(0, most - 1)}…` : t; };

function scale(low, high, ticks = 5) {
  let [a, b] = [low, high];
  if (a === b) { if (a > 0) a = 0; else if (b < 0) b = 0; else b = 1; }
  const raw = (b - a) / ticks;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((m) => m >= raw * 0.999);
  const from = Math.floor(a / step + 1e-9) * step;
  const to = Math.ceil(b / step - 1e-9) * step;
  return { from, to, step, list: Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => Number((from + i * step).toPrecision(12))) };
}
const compact = (value, format, region) => {
  const size = Math.abs(value);
  const code = codeOf(format, region);
  if (code.includes("%")) return `${general(Number((value * 100).toPrecision(6)))}%`;
  const [n, unit] = size >= 1e9 ? [value / 1e9, "B"] : size >= 1e6 ? [value / 1e6, "M"] : size >= 1e4 ? [value / 1e3, "K"] : [value, ""];
  const mark = code.match(/^(?:\[\$([^\]-]+)[^\]]*\]|([$£€¥₦₹]))/);
  return `${n < 0 ? "-" : ""}${mark ? mark[1] || mark[2] : ""}${Math.abs(Number(n.toPrecision(4))).toLocaleString("en-US")}${unit}`;
};

export function chartSvg(info, data, W = 560, H = 340) {
  const colours = data.colors || coloursOf(data.palette);
  const { labels } = info;
  const series = info.series.filter((item) => item.values.some((v) => v !== null));
  const type = data.type || "column";
  const round = type === "pie" || type === "donut";
  const shell = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="${FONT}" role="img" aria-label="${esc(`${data.title || "Chart"}: ${series.map((item) => item.name).join(", ")}`)}"><rect width="${W}" height="${H}" fill="#ffffff"/>${body}</svg>`;
  const title = data.title ? say(W / 2, 26, short(data.title, W - 30, 16), { size: 16, weight: 600, fill: "#1f2430" }) : "";
  const numbers = series.flatMap((item) => item.values).filter((v) => v !== null);
  if (info.problem || !numbers.length) return shell(title + say(W / 2, H / 2, info.problem || "There are no numbers in this range yet.", { size: 13 }));
  const label = (v) => (data.fullLabels ? formatValue(v, info.format, info.region).text : compact(v, info.format, info.region));

  const top = data.title ? 42 : 16;
  const keys = round ? labels : series.map((item) => item.name);
  const legend = data.legend !== false && keys.length > (round ? 0 : 1);
  let foot = 10;
  let body = "";
  if (legend) {
    const lines = [[]];
    let x = 0;
    keys.slice(0, 24).forEach((name, i) => {
      const shown = short(name || "(empty)", 150);
      const room = wide(shown) + 28;
      if (x + room > W - 24 && lines[lines.length - 1].length) { lines.push([]); x = 0; }
      lines[lines.length - 1].push({ shown, room, i });
      x += room;
    });
    const kept = lines.slice(0, 3);
    foot = kept.length * 18 + 10;
    kept.forEach((line, row) => {
      let left = (W - line.reduce((sum, item) => sum + item.room, 0)) / 2;
      line.forEach(({ shown, room, i }) => { const y = H - foot + 10 + row * 18; body += `<rect x="${f1(left)}" y="${y - 9}" width="10" height="10" rx="2" fill="${colours[i % colours.length]}"/>${say(left + 15, y, shown, { anchor: "start", fill: "#1f2430" })}`; left += room; });
    });
  }

  if (round) {
    const values = series[0].values.map((v) => Math.max(0, v || 0));
    const sum = values.reduce((a, b) => a + b, 0) || 1;
    const [cx, cy, r] = [W / 2, top + (H - top - foot) / 2, Math.max(20, Math.min(W / 2 - 40, (H - top - foot) / 2 - 8))];
    const inner = type === "donut" ? r * 0.58 : 0;
    const at = (a, k) => `${f1(cx + k * Math.cos(a))} ${f1(cy + k * Math.sin(a))}`;
    let angle = -Math.PI / 2;
    values.forEach((v, i) => {
      if (!v) return;
      const next = angle + Math.min((v / sum) * Math.PI * 2, Math.PI * 1.99999);
      const big = next - angle > Math.PI ? 1 : 0;
      const hint = `<title>${esc(`${labels[i]}: ${formatValue(v, info.format, info.region).text}`)}</title>`;
      body += `<path d="M${at(angle, r)}A${f1(r)} ${f1(r)} 0 ${big} 1 ${at(next, r)}L${inner ? `${at(next, inner)}A${f1(inner)} ${f1(inner)} 0 ${big} 0 ${at(angle, inner)}` : `${f1(cx)} ${f1(cy)}`}Z" fill="${colours[i % colours.length]}" stroke="#fff" stroke-width="2">${hint}</path>`;
      if (data.labels2 !== false && next - angle > 0.25) { const mid = (angle + next) / 2; const k = inner ? (r + inner) / 2 : r * 0.68; body += say(cx + k * Math.cos(mid), cy + k * Math.sin(mid) + 4, `${Math.round((v / sum) * 100)}%`, { fill: "#fff", weight: 600, size: 12 }); }
      angle = next;
    });
    if (inner) body += say(cx, cy + 6, label(sum), { size: 20, weight: 600, fill: "#1f2430" });
    return shell(title + body);
  }

  if (type === "radar") {
    const axis = scale(Math.min(0, ...numbers), Math.max(...numbers), 4);
    const [cx, cy, r] = [W / 2, top + (H - top - foot) / 2, Math.max(20, Math.min(W / 2 - 90, (H - top - foot) / 2 - 22))];
    const at = (i, k) => { const a = (Math.PI * 2 * i) / labels.length - Math.PI / 2; return [cx + k * Math.cos(a), cy + k * Math.sin(a)]; };
    const poly = (list) => list.map((p) => p.map(f1).join(",")).join(" ");
    axis.list.slice(1).forEach((v) => { body += `<polygon points="${poly(labels.map((_, i) => at(i, (r * (v - axis.from)) / (axis.to - axis.from))))}" fill="none" stroke="#e5e7eb"/>`; });
    labels.forEach((name, i) => { const [x, y] = at(i, r); const [lx, ly] = at(i, r + 14); body += `<line x1="${f1(cx)}" y1="${f1(cy)}" x2="${f1(x)}" y2="${f1(y)}" stroke="#e5e7eb"/>${say(lx, ly + 4, short(name, 84), { anchor: Math.abs(lx - cx) < 8 ? "middle" : lx > cx ? "start" : "end" })}`; });
    series.forEach((item, s) => { body += `<polygon points="${poly(item.values.map((v, i) => at(i, (r * ((v ?? axis.from) - axis.from)) / (axis.to - axis.from))))}" fill="${colours[s % colours.length]}" fill-opacity="0.18" stroke="${colours[s % colours.length]}" stroke-width="2"/>`; });
    return shell(title + body);
  }

  const flat = type === "bar";
  const stacked = type === "stacked";
  const scatter = type === "scatter";
  const sums = stacked ? labels.map((_, i) => series.reduce(([a, b], item) => { const v = item.values[i] || 0; return v < 0 ? [a + v, b] : [a, b + v]; }, [0, 0])).flat() : numbers;
  const barred = ["column", "bar", "stacked", "combo", "area"].includes(type);
  const [least, most] = [sums.reduce((a, b) => Math.min(a, b)), sums.reduce((a, b) => Math.max(a, b))];
  // A line may start above zero; a bar's length only means something from zero.
  const axis = scale(barred || (least > 0 && least < most * 0.7) ? Math.min(0, least) : least, barred ? Math.max(0, most) : most, Math.max(3, Math.round((flat ? W : H) / 65)));
  const ticks = axis.list.map((v) => label(v));
  const left = flat ? Math.min(W * 0.3, Math.max(...labels.map((name) => wide(name))) + 16) : Math.max(...ticks.map((t) => wide(t))) + 16;
  const [px, py, pw, ph] = [left, top, W - left - 18, H - top - foot - 24];
  const along = (v) => (v - axis.from) / (axis.to - axis.from);
  const Y = (v) => py + ph - ph * along(v);
  const X = (v) => px + pw * along(v);
  axis.list.forEach((v, i) => {
    if (flat) body += `<line x1="${f1(X(v))}" y1="${py}" x2="${f1(X(v))}" y2="${f1(py + ph)}" stroke="${v ? "#eceff4" : "#8b93a3"}"/>${say(X(v), py + ph + 16, ticks[i])}`;
    else body += `<line x1="${f1(px)}" y1="${f1(Y(v))}" x2="${f1(px + pw)}" y2="${f1(Y(v))}" stroke="${v ? "#eceff4" : "#8b93a3"}"/>${say(px - 7, Y(v) + 4, ticks[i], { anchor: "end" })}`;
  });
  const hint = (name, i, v) => `<title>${esc(`${name}, ${labels[i]}: ${formatValue(v, info.format, info.region).text}`)}</title>`;
  if (scatter) {
    const xs = scale(info.xs.reduce((a, b) => Math.min(a, b)), info.xs.reduce((a, b) => Math.max(a, b)), Math.max(3, Math.round(W / 90)));
    const at = (v) => px + (pw * (v - xs.from)) / (xs.to - xs.from);
    xs.list.forEach((v) => { body += say(at(v), py + ph + 16, compact(v)); });
    series.forEach((item, s) => item.values.forEach((v, i) => { if (v !== null) body += `<circle cx="${f1(at(info.xs[i]))}" cy="${f1(Y(v))}" r="4.5" fill="${colours[s % colours.length]}" fill-opacity="0.8">${hint(item.name, i, v)}</circle>`; }));
    return shell(title + body);
  }
  const slot = (flat ? ph : pw) / labels.length;
  const every = Math.max(1, Math.ceil((flat ? 14 : 34) / slot));
  labels.forEach((name, i) => {
    if (i % every) return;
    body += flat ? say(px - 7, py + slot * (i + 0.5) + 4, short(name, px - 12), { anchor: "end" }) : say(px + slot * (i + 0.5), py + ph + 16, short(name, slot * every - 4));
  });
  const lines = type === "line" || type === "area" ? series.map((_, s) => s) : type === "combo" ? [series.length - 1].filter((s) => s > 0) : [];
  const bars = series.map((_, s) => s).filter((s) => !lines.includes(s));
  const showLabels = data.values && slot > (flat ? 12 : 24);
  if (bars.length) {
    const group = slot * 0.72;
    const each = stacked ? group : group / bars.length;
    labels.forEach((_, i) => {
      let [up, dn] = [0, 0];
      bars.forEach((s, k) => {
        const v = series[s].values[i];
        if (v === null) return;
        const base = stacked ? (v < 0 ? dn : up) : 0;
        if (stacked) { if (v < 0) dn += v; else up += v; }
        const across = (flat ? py : px) + slot * i + (slot - group) / 2 + (stacked ? 0 : each * k);
        const [a, b] = [Math.min(base, base + v), Math.max(base, base + v)];
        const size = Math.max(1, each - (each > 6 ? 2 : 0));
        body += flat ? `<rect x="${f1(X(a))}" y="${f1(across)}" width="${f1(X(b) - X(a))}" height="${f1(size)}" fill="${colours[s % colours.length]}">${hint(series[s].name, i, v)}</rect>` : `<rect x="${f1(across)}" y="${f1(Y(b))}" width="${f1(size)}" height="${f1(Y(a) - Y(b))}" fill="${colours[s % colours.length]}">${hint(series[s].name, i, v)}</rect>`;
        if (showLabels) body += stacked ? say(across + size / 2, (Y(a) + Y(b)) / 2 + 4, label(v), { fill: "#fff", size: 10 }) : flat ? say(X(v) + (v < 0 ? -4 : 4), across + size / 2 + 4, label(v), { anchor: v < 0 ? "end" : "start", size: 10 }) : say(across + size / 2, v < 0 ? Y(v) + 12 : Y(v) - 4, label(v), { size: 10 });
      });
    });
  }
  lines.forEach((s) => {
    const colour = colours[s % colours.length];
    const runs = [[]];
    series[s].values.forEach((v, i) => { if (v === null) { if (runs[runs.length - 1].length) runs.push([]); } else runs[runs.length - 1].push([px + slot * (i + 0.5), Y(v), v, i]); });
    runs.filter((run) => run.length).forEach((run) => {
      const d = run.map(([x, y], i) => `${i ? "L" : "M"}${f1(x)} ${f1(y)}`).join("");
      if (type === "area") body += `<path d="${d}L${f1(run[run.length - 1][0])} ${f1(Y(0))}L${f1(run[0][0])} ${f1(Y(0))}Z" fill="${colour}" fill-opacity="0.18"/>`;
      body += `<path d="${d}" fill="none" stroke="${colour}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
      run.forEach(([x, y, v, i]) => { if (labels.length < 60) body += `<circle cx="${f1(x)}" cy="${f1(y)}" r="3.2" fill="${colour}">${hint(series[s].name, i, v)}</circle>`; if (showLabels) body += say(x, y - 8, label(v), { size: 10 }); });
    });
  });
  return shell(title + body);
}
