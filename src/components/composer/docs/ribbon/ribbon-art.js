// The artwork the Insert tab puts on the page: charts and diagrams are drawn as
// SVG here, so a chart is a real picture in the document rather than a placeholder.

const INK = "#404040";
const LINE = "#C9C9C9";
const SERIES = ["#3572B0", "#2E9E6B", "#E2A03F", "#C0504D", "#8064A2"];
const DATA = [38, 62, 45, 78, 55, 70];
const W = 360;
const H = 220;
const PAD = { top: 16, right: 16, bottom: 26, left: 30 };
const PLOT = { w: W - PAD.left - PAD.right, h: H - PAD.top - PAD.bottom };

const rotate = (data, by) => data.map((_, index) => data[(index + by) % data.length]);

const rect = (x, y, w, h, fill, extra = "") =>
  `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(0, w).toFixed(1)}" height="${Math.max(0, h).toFixed(1)}" fill="${fill}" ${extra}/>`;

const frame = () => `<rect width="${W}" height="${H}" fill="#FFFFFF"/>`;

function axes() {
  const lines = [0, 0.25, 0.5, 0.75, 1]
    .map((step) => {
      const y = PAD.top + PLOT.h * step;
      return `<line x1="${PAD.left}" y1="${y.toFixed(1)}" x2="${PAD.left + PLOT.w}" y2="${y.toFixed(1)}" stroke="${LINE}" stroke-width="0.7"/>`;
    })
    .join("");
  return `${lines}<line x1="${PAD.left}" y1="${PAD.top}" x2="${PAD.left}" y2="${PAD.top + PLOT.h}" stroke="${INK}" stroke-width="1"/>`;
}

function columnChart(data) {
  const slot = PLOT.w / data.length;
  const bars = data
    .map((value, index) => {
      const h = (value / 100) * PLOT.h;
      return rect(PAD.left + slot * index + slot * 0.18, PAD.top + PLOT.h - h, slot * 0.64, h, SERIES[index % SERIES.length], 'rx="1"');
    })
    .join("");
  return frame() + axes() + bars;
}

function barChart(data) {
  const slot = PLOT.h / data.length;
  const bars = data
    .map((value, index) => {
      const w = (value / 100) * PLOT.w;
      return rect(PAD.left, PAD.top + slot * index + slot * 0.2, w, slot * 0.6, SERIES[index % SERIES.length], 'rx="1"');
    })
    .join("");
  return `${frame()}<line x1="${PAD.left}" y1="${PAD.top}" x2="${PAD.left}" y2="${PAD.top + PLOT.h}" stroke="${INK}" stroke-width="1"/>${bars}`;
}

function points(data) {
  const slot = PLOT.w / (data.length - 1);
  return data.map((value, index) => [PAD.left + slot * index, PAD.top + PLOT.h - (value / 100) * PLOT.h]);
}

function lineChart(data) {
  const path = points(data)
    .map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(" ");
  return `${frame()}${axes()}<path d="${path}" fill="none" stroke="${SERIES[0]}" stroke-width="2"/>${points(data)
    .map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" fill="${SERIES[0]}"/>`)
    .join("")}`;
}

function areaChart(data) {
  const pts = points(data);
  const path = pts.map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const base = PAD.top + PLOT.h;
  return `${frame()}${axes()}<path d="${path} L${(PAD.left + PLOT.w).toFixed(1)} ${base} L${PAD.left} ${base} Z" fill="${SERIES[0]}" fill-opacity="0.28" stroke="${SERIES[0]}" stroke-width="2"/>`;
}

function pieChart(data) {
  const cx = W / 2;
  const cy = H / 2;
  const r = Math.min(W, H) / 2 - 18;
  const slice = data.slice(0, 3);
  const total = slice.reduce((sum, value) => sum + value, 0);
  let angle = -Math.PI / 2;
  const slices = slice
    .map((value, index) => {
      const sweep = (value / total) * Math.PI * 2;
      const x1 = cx + r * Math.cos(angle);
      const y1 = cy + r * Math.sin(angle);
      angle += sweep;
      const x2 = cx + r * Math.cos(angle);
      const y2 = cy + r * Math.sin(angle);
      const large = sweep > Math.PI ? 1 : 0;
      return `<path d="M${cx} ${cy} L${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${SERIES[index]}" stroke="#FFFFFF" stroke-width="1.5"/>`;
    })
    .join("");
  return `${frame()}${slices}`;
}

function stockChart(data) {
  const slot = PLOT.w / data.length;
  const candles = data
    .map((value, index) => {
      const open = PAD.top + PLOT.h - ((value - 8) / 100) * PLOT.h;
      const close = PAD.top + PLOT.h - ((value + 6) / 100) * PLOT.h;
      const top = Math.min(open, close);
      const height = Math.abs(close - open);
      const x = PAD.left + slot * index + slot / 2;
      const colour = close < open ? "#C0504D" : "#2E9E6B";
      return `<line x1="${x.toFixed(1)}" y1="${(top - 8).toFixed(1)}" x2="${x.toFixed(1)}" y2="${(top + height + 8).toFixed(1)}" stroke="${colour}" stroke-width="1"/>${rect(x - slot * 0.22, top, slot * 0.44, Math.max(2, height), colour)}`;
    })
    .join("");
  return frame() + axes() + candles;
}

function scatterChart(data) {
  const dots = data
    .map((value, index) => {
      const x = PAD.left + (PLOT.w / data.length) * (index + 0.5);
      const y = PAD.top + PLOT.h - (value / 100) * PLOT.h;
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4" fill="${SERIES[index % SERIES.length]}" fill-opacity="0.85"/>`;
    })
    .join("");
  return frame() + axes() + dots;
}

function radarChart(data) {
  const cx = W / 2;
  const cy = H / 2;
  const r = Math.min(W, H) / 2 - 24;
  const count = data.length;
  const at = (index, radius) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  };
  const rings = [0.33, 0.66, 1]
    .map((scale) => {
      const pts = data.map((_, index) => at(index, r * scale).map((value) => value.toFixed(1)).join(",")).join(" ");
      return `<polygon points="${pts}" fill="none" stroke="${LINE}" stroke-width="0.8"/>`;
    })
    .join("");
  const spokes = data
    .map((_, index) => {
      const [x, y] = at(index, r);
      return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${LINE}" stroke-width="0.8"/>`;
    })
    .join("");
  const shape = data.map((value, index) => at(index, (value / 100) * r).map((v) => v.toFixed(1)).join(",")).join(" ");
  return `${frame()}${rings}${spokes}<polygon points="${shape}" fill="${SERIES[0]}" fill-opacity="0.3" stroke="${SERIES[0]}" stroke-width="2"/>`;
}

const CHARTS = {
  column: columnChart,
  line: lineChart,
  pie: pieChart,
  bar: barChart,
  area: areaChart,
  stock: stockChart,
  scatter: scatterChart,
  radar: radarChart,
};

// Each gallery tile shows the same chart drawn from a different set of numbers,
// so the tiles read as variants of one chart type.
export function chartSvg(kind, variant = 0) {
  const draw = CHARTS[kind] || columnChart;
  return draw(rotate(DATA, variant % DATA.length));
}

// ---------------------------------------------------------------------------
// SmartArt: the diagram shapes the gallery offers, drawn as line art.
// ---------------------------------------------------------------------------

const box = (x, y, w, h, extra = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#FFFFFF" stroke="${INK}" stroke-width="4" ${extra}/>`;

const DIAGRAMS = {
  list: (count) =>
    Array.from({ length: count })
      .map((_, row) => box(14, 8 + row * (72 / count), 172, Math.max(8, 72 / count - 6)) + `<circle cx="8" cy="${12 + row * (72 / count)}" r="4" fill="${INK}"/>`)
      .join(""),
  process: (count) => {
    const width = (176 - (count - 1) * 10) / count;
    return Array.from({ length: count })
      .map((_, step) => box(8 + step * (width + 10), 30, width, 26))
      .join("");
  },
  cycle: (count) => {
    const nodes = Math.max(3, Math.min(5, count));
    return Array.from({ length: nodes })
      .map((_, index) => {
        const angle = (Math.PI * 2 * index) / nodes - Math.PI / 2;
        const x = 96 + 58 * Math.cos(angle) - 22;
        const y = 44 + 30 * Math.sin(angle) - 10;
        return box(x, y, 44, 20);
      })
      .join("");
  },
  hierarchy: () => box(72, 4, 48, 18) + box(10, 44, 44, 18) + box(70, 44, 44, 18) + box(130, 44, 44, 18) + `<path d="M96 22 v10 h-64 v10 M96 32 h-4 M96 32 h44 v12" stroke="${INK}" stroke-width="3.5" fill="none"/>`,
  relationship: () =>
    `<circle cx="72" cy="42" r="30" fill="#FFFFFF" stroke="${INK}" stroke-width="4"/><circle cx="108" cy="42" r="30" fill="#FFFFFF" stroke="${INK}" stroke-width="4" fill-opacity="0.9"/>`,
  matrix: (count) => {
    const size = count > 4 ? 3 : 2;
    const cell = 168 / size;
    return Array.from({ length: size })
      .map((_, row) =>
        Array.from({ length: size })
          .map((__, col) => box(12 + col * cell, 8 + row * (72 / size), cell - 8, 72 / size - 8))
          .join("")
      )
      .join("");
  },
  pyramid: () =>
    `<path d="M96 6 L176 78 H16 Z" fill="#FFFFFF" stroke="${INK}" stroke-width="4"/><path d="M56 44 h80 M36 60 h120" stroke="${INK}" stroke-width="3.5"/>`,
  picture: () =>
    box(12, 8, 168, 72) +
    `<path d="M20 68 l34 -30 l26 22 l20 -16 l40 24" stroke="${INK}" stroke-width="4" fill="none"/><circle cx="46" cy="28" r="8" fill="none" stroke="${INK}" stroke-width="4"/>`,
  other: () =>
    box(10, 10, 76, 30) + box(106, 10, 76, 30) + box(58, 52, 76, 30) + `<path d="M48 40 v12 h48 M144 40 v12 h-48" stroke="${INK}" stroke-width="3.5" fill="none"/>`,
};

export function diagramSvg(layout, variant = 0) {
  const draw = DIAGRAMS[layout] || DIAGRAMS.list;
  const count = 2 + (variant % 6);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="88" viewBox="0 0 192 88"><rect width="192" height="88" fill="#FFFFFF"/>${draw(count)}</svg>`;
}

// The page only ever holds a picture, so an SVG is handed over as a data URL.
export function svgDataUrl(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function chartImage(kind) {
  return svgDataUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${chartSvg(kind)}</svg>`
  );
}

export function diagramImage(layout) {
  return svgDataUrl(diagramSvg(layout));
}

// The gallery groups, in the reference's order and with its counts.
export const CHART_GROUPS = [
  { id: "column", label: "Column", count: 6 },
  { id: "line", label: "Line", count: 7 },
  { id: "pie", label: "Pie", count: 3 },
  { id: "bar", label: "Bar", count: 6 },
  { id: "area", label: "Area", count: 3 },
  { id: "stock", label: "Stock", count: 1 },
  { id: "scatter", label: "XY (Scatter)", count: 5 },
  { id: "radar", label: "Radar", count: 3 },
];

export const SMARTART_GROUPS = [
  "List",
  "Process",
  "Cycle",
  "Hierarchy",
  "Relationship",
  "Matrix",
  "Pyramid",
  "Picture",
  "Other",
];
