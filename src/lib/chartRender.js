// Real charts for the document editor: the user's own numbers drawn as a clean,
// labelled SVG. The page holds pictures, so the SVG is handed over as a data URL.

export const CHART_TYPES = [
  { id: "column", label: "Column" },
  { id: "bar", label: "Bar" },
  { id: "line", label: "Line" },
  { id: "area", label: "Area" },
  { id: "pie", label: "Pie" },
  { id: "donut", label: "Donut" },
  { id: "radar", label: "Radar" },
  { id: "scatter", label: "Scatter" },
];

export const PALETTES = {
  Violet: ["#6d4aff", "#ec4899", "#0ea5e9", "#f59e0b", "#10b981", "#ef4444"],
  Ocean: ["#0ea5e9", "#2563eb", "#14b8a6", "#6366f1", "#22d3ee", "#0f766e"],
  Sunset: ["#f97316", "#ef4444", "#f59e0b", "#ec4899", "#a855f7", "#eab308"],
  Mono: ["#111827", "#4b5563", "#9ca3af", "#1f2937", "#6b7280", "#d1d5db"],
};

export const DEFAULT_CHART = {
  type: "column",
  title: "Quarterly revenue",
  series: ["2025", "2026"],
  rows: [
    { label: "Q1", values: [42, 55] },
    { label: "Q2", values: [58, 64] },
    { label: "Q3", values: [51, 72] },
    { label: "Q4", values: [69, 88] },
  ],
  palette: "Violet",
  legend: true,
  labels: true,
  grid: true,
};

const W = 720;
const H = 420;
const FONT = "Inter, 'Segoe UI', Helvetica, Arial, sans-serif";
const INK = "#1f2430";
const MUTED = "#6b7280";
const GRID = "#e5e7eb";

const esc = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const fmt = (value) => {
  const n = Number(value) || 0;
  return Math.abs(n) >= 1000 ? `${Math.round(n / 100) / 10}k` : String(Math.round(n * 10) / 10);
};

function niceMax(max) {
  if (max <= 0) return 10;
  const power = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 2.5, 5, 10].find((m) => m * power >= max / 5) * power;
  return Math.ceil(max / step) * step;
}

const text = (x, y, value, { size = 12, anchor = "middle", fill = MUTED, weight = 400 } = {}) =>
  `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}">${esc(value)}</text>`;

export function chartSvg(config) {
  const c = { ...DEFAULT_CHART, ...config };
  const colors = PALETTES[c.palette] || PALETTES.Violet;
  const rows = c.rows.length ? c.rows : DEFAULT_CHART.rows;
  const nSeries = Math.max(1, c.series.length);
  const series = c.series.slice(0, nSeries);
  const value = (row, s) => Math.max(0, Number(row.values[s]) || 0);

  const hasTitle = Boolean(c.title);
  const legendOn = c.legend && (nSeries > 1 || ["pie", "donut"].includes(c.type));
  const top = hasTitle ? 56 : 24;
  const bottom = legendOn ? 52 : 28;
  let body = "";

  const legendItems = ["pie", "donut"].includes(c.type) ? rows.map((r) => r.label) : series;
  const legend = () => {
    if (!legendOn) return "";
    const widths = legendItems.map((name) => 26 + String(name).length * 7);
    const total = widths.reduce((a, b) => a + b, 0);
    let x = (W - total) / 2;
    return legendItems
      .map((name, i) => {
        const out = `<rect x="${x.toFixed(1)}" y="${H - 30}" width="12" height="12" rx="3" fill="${colors[i % colors.length]}"/>${text(x + 18, H - 20, name, { anchor: "start", fill: INK, size: 12 })}`;
        x += widths[i];
        return out;
      })
      .join("");
  };

  if (["pie", "donut"].includes(c.type)) {
    const cx = W / 2;
    const cy = top + (H - top - bottom) / 2;
    const r = Math.min(W / 2 - 60, (H - top - bottom) / 2 - 6);
    const total = rows.reduce((s, row) => s + value(row, 0), 0) || 1;
    let angle = -Math.PI / 2;
    rows.forEach((row, i) => {
      const v = value(row, 0);
      if (!v) return;
      const sweep = (v / total) * Math.PI * 2;
      const a2 = angle + sweep;
      const large = sweep > Math.PI ? 1 : 0;
      const p = (a, rad) => `${(cx + rad * Math.cos(a)).toFixed(1)} ${(cy + rad * Math.sin(a)).toFixed(1)}`;
      const inner = c.type === "donut" ? r * 0.58 : 0;
      const d =
        sweep >= Math.PI * 2 - 0.001
          ? `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0`
          : inner
            ? `M${p(angle, r)} A${r} ${r} 0 ${large} 1 ${p(a2, r)} L${p(a2, inner)} A${inner} ${inner} 0 ${large} 0 ${p(angle, inner)} Z`
            : `M${cx} ${cy} L${p(angle, r)} A${r} ${r} 0 ${large} 1 ${p(a2, r)} Z`;
      body += `<path d="${d}" fill="${colors[i % colors.length]}" stroke="#fff" stroke-width="2"/>`;
      if (c.labels && sweep > 0.18) {
        const mid = angle + sweep / 2;
        const lr = inner ? (r + inner) / 2 : r * 0.66;
        body += text(cx + lr * Math.cos(mid), cy + lr * Math.sin(mid) + 4, `${Math.round((v / total) * 100)}%`, { fill: "#fff", weight: 700, size: 13 });
      }
      angle = a2;
    });
    if (c.type === "donut") body += text(cx, cy - 2, fmt(total), { size: 26, weight: 700, fill: INK }) + text(cx, cy + 18, "Total", { size: 12 });
  } else if (c.type === "radar") {
    const cx = W / 2;
    const cy = top + (H - top - bottom) / 2;
    const r = Math.min(W / 2 - 100, (H - top - bottom) / 2 - 22);
    const max = niceMax(Math.max(1, ...rows.flatMap((row) => series.map((_, s) => value(row, s)))));
    const at = (i, rad) => {
      const a = (Math.PI * 2 * i) / rows.length - Math.PI / 2;
      return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)];
    };
    [0.25, 0.5, 0.75, 1].forEach((k) => {
      body += `<polygon points="${rows.map((_, i) => at(i, r * k).map((n) => n.toFixed(1)).join(",")).join(" ")}" fill="none" stroke="${GRID}"/>`;
    });
    rows.forEach((row, i) => {
      const [x, y] = at(i, r);
      body += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${GRID}"/>`;
      const [lx, ly] = at(i, r + 16);
      body += text(lx, ly + 4, row.label, { fill: INK });
    });
    series.forEach((_, s) => {
      const pts = rows.map((row, i) => at(i, (value(row, s) / max) * r).map((n) => n.toFixed(1)).join(",")).join(" ");
      body += `<polygon points="${pts}" fill="${colors[s % colors.length]}" fill-opacity="0.22" stroke="${colors[s % colors.length]}" stroke-width="2.5"/>`;
    });
  } else {
    const horizontal = c.type === "bar";
    const left = horizontal ? 80 : 56;
    const right = 28;
    const pw = W - left - right;
    const ph = H - top - bottom - 24;
    const py = top;
    const max = niceMax(Math.max(1, ...rows.flatMap((row) => series.map((_, s) => value(row, s)))));
    const ticks = 5;
    const scatter = c.type === "scatter";

    for (let t = 0; t <= ticks; t += 1) {
      const v = (max / ticks) * t;
      if (horizontal) {
        const x = left + (pw * t) / ticks;
        if (c.grid) body += `<line x1="${x.toFixed(1)}" y1="${py}" x2="${x.toFixed(1)}" y2="${py + ph}" stroke="${GRID}"/>`;
        body += text(x, py + ph + 18, fmt(v), { size: 11 });
      } else {
        const y = py + ph - (ph * t) / ticks;
        if (c.grid) body += `<line x1="${left}" y1="${y.toFixed(1)}" x2="${left + pw}" y2="${y.toFixed(1)}" stroke="${GRID}"/>`;
        body += text(left - 10, y + 4, fmt(v), { anchor: "end", size: 11 });
      }
    }
    body += horizontal
      ? `<line x1="${left}" y1="${py}" x2="${left}" y2="${py + ph}" stroke="#9ca3af"/>`
      : `<line x1="${left}" y1="${py + ph}" x2="${left + pw}" y2="${py + ph}" stroke="#9ca3af"/>`;

    const slot = (horizontal ? ph : pw) / rows.length;
    rows.forEach((row, i) => {
      const mid = slot * (i + 0.5);
      body += horizontal
        ? text(left - 10, py + mid + 4, row.label, { anchor: "end", fill: INK })
        : text(left + mid, py + ph + 18, row.label, { fill: INK });
    });

    if (c.type === "column" || c.type === "bar") {
      const group = slot * 0.7;
      const barW = group / nSeries;
      rows.forEach((row, i) => {
        series.forEach((_, s) => {
          const v = value(row, s);
          const len = ((horizontal ? pw : ph) * v) / max;
          const off = slot * i + (slot - group) / 2 + barW * s;
          const fill = colors[s % colors.length];
          if (horizontal) {
            body += `<rect x="${left}" y="${(py + off).toFixed(1)}" width="${len.toFixed(1)}" height="${(barW - 3).toFixed(1)}" rx="4" fill="${fill}"/>`;
            if (c.labels) body += text(left + len + 6, py + off + barW / 2 + 3, fmt(v), { anchor: "start", fill: INK, size: 11, weight: 600 });
          } else {
            body += `<rect x="${(left + off).toFixed(1)}" y="${(py + ph - len).toFixed(1)}" width="${(barW - 3).toFixed(1)}" height="${len.toFixed(1)}" rx="4" fill="${fill}"/>`;
            if (c.labels) body += text(left + off + (barW - 3) / 2, py + ph - len - 6, fmt(v), { fill: INK, size: 11, weight: 600 });
          }
        });
      });
    } else {
      series.forEach((_, s) => {
        const fill = colors[s % colors.length];
        const pts = rows.map((row, i) => [left + slot * (i + 0.5), py + ph - (ph * value(row, s)) / max, value(row, s)]);
        if (scatter) {
          pts.forEach(([x, y, v]) => {
            body += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="${fill}" fill-opacity="0.8" stroke="#fff" stroke-width="1.5"/>`;
            if (c.labels) body += text(x, y - 12, fmt(v), { fill: INK, size: 11, weight: 600 });
          });
          return;
        }
        const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
        if (c.type === "area") {
          body += `<path d="${d} L${pts[pts.length - 1][0].toFixed(1)} ${py + ph} L${pts[0][0].toFixed(1)} ${py + ph} Z" fill="${fill}" fill-opacity="0.2"/>`;
        }
        body += `<path d="${d}" fill="none" stroke="${fill}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
        pts.forEach(([x, y, v]) => {
          body += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="#fff" stroke="${fill}" stroke-width="2.5"/>`;
          if (c.labels) body += text(x, y - 11, fmt(v), { fill: INK, size: 11, weight: 600 });
        });
      });
    }
  }

  const heading = hasTitle ? text(W / 2, 34, c.title, { size: 20, weight: 700, fill: INK }) : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" rx="14" fill="#ffffff"/>${heading}${body}${legend()}</svg>`;
}

export const svgUrl = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
