// SmartArt for documents. A diagram is its list of points plus a layout, a
// palette and a style, so the words stay editable and the same points can be
// poured into any other layout. Everything is drawn as one SVG string, which is
// what the page, the gallery, the print view and the exports all show.
import { SHAPES } from "@/lib/deck/shapes";
import { COLOR_SCHEMES } from "@/lib/deck/themes";

const W = 960;
const INK = "#1f2430";
const FONT = "Inter, 'Segoe UI', Arial, sans-serif";

export const SMART_PALETTES = COLOR_SCHEMES.map(({ id, name, accents }) => ({ id, name, colors: accents }));
export const SMART_STYLES = [
  { id: "solid", name: "Solid" },
  { id: "soft", name: "Soft" },
  { id: "outline", name: "Outline" },
];

const esc = (value) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const rgb = (hex) => [1, 3, 5].map((at) => parseInt(String(hex).slice(at, at + 2), 16) || 0);
const tint = (hex, by) => `#${rgb(hex).map((c) => Math.round(c + (255 - c) * by).toString(16).padStart(2, "0")).join("")}`;
const inkOn = (hex) => {
  const [r, g, b] = rgb(hex);
  return (r * 299 + g * 587 + b * 114) / 1000 > 165 ? INK : "#ffffff";
};
const n = (value) => Number(value.toFixed(1));

/* ---------- text ---------- */

// Average glyph widths, so words wrap the same on the server and in the browser.
const measure = (text, size) => {
  let units = 0;
  for (const char of text) units += /[ilj.,'|!:;]/.test(char) ? 0.3 : /[mwMW@]/.test(char) ? 0.9 : /[A-Z0-9]/.test(char) ? 0.68 : char.charCodeAt(0) > 0x2e7f ? 1 : 0.55;
  return units * size;
};

function wrap(text, width, size) {
  const lines = [];
  String(text || "").split("\n").forEach((part) => {
    let line = "";
    part.split(/\s+/).filter(Boolean).forEach((word) => {
      const next = line ? `${line} ${word}` : word;
      if (measure(next, size) <= width) { line = next; return; }
      if (line) lines.push(line);
      line = word;
      while (measure(line, size) > width && line.length > 1) {
        let cut = line.length - 1;
        while (cut > 1 && measure(line.slice(0, cut), size) > width) cut -= 1;
        lines.push(line.slice(0, cut));
        line = line.slice(cut);
      }
    });
    if (line) lines.push(line);
  });
  return lines;
}

// A point's title and detail inside a box, shrunk until both fit.
export function svgWords(item, x, y, w, h, { color = INK, size = 24, align = "middle" } = {}) {
  let at = size;
  let title = [];
  let detail = [];
  let height = 0;
  for (; at >= 9; at -= 1) {
    title = wrap(item.t, w, at);
    detail = wrap(item.d, w, at * 0.72);
    height = title.length * at * 1.2 + detail.length * at * 0.72 * 1.3;
    if (height <= h) break;
  }
  const left = align === "start" ? x : x + w / 2;
  let top = y + Math.max(0, (h - height) / 2);
  const line = (text, px, weight, lead) => {
    top += px * lead;
    return `<text x="${n(left)}" y="${n(top - px * (lead - 0.95))}" font-size="${n(px)}" font-weight="${weight}" text-anchor="${align}" fill="${color}">${esc(text)}</text>`;
  };
  return title.map((text) => line(text, at, 600, 1.2)).join("") + detail.map((text) => line(text, at * 0.72, 400, 1.3)).join("");
}

const words = svgWords;

/* ---------- pieces ---------- */

function painter({ palette, style }) {
  const colors = (SMART_PALETTES.find((item) => item.id === palette) || SMART_PALETTES[0]).colors;
  return (i) => {
    const color = colors[i % colors.length];
    if (style === "soft") return { color, fill: tint(color, 0.82), line: color, text: INK };
    if (style === "outline") return { color, fill: "#ffffff", line: color, text: INK };
    return { color, fill: color, line: "#ffffff", text: inkOn(color) };
  };
}

const shape = (id, x, y, w, h, look, extra = "") =>
  `<path transform="translate(${n(x)} ${n(y)})" d="${SHAPES[id].d(w, h)}" fill="${look.fill}" stroke="${look.line}" stroke-width="2.5" stroke-linejoin="round" ${extra}/>`;
const path = (d, color, width = 3) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
// One point: its shape and words together, so a click on either finds the point.
const point = (i, body) => `<g data-point="${i}">${body}</g>`;
const box = (id, item, i, look, x, y, w, h, { pad = 14, ...text } = {}) =>
  point(i, shape(id, x, y, w, h, look) + words(item, x + pad, y + 6, w - pad * 2, h - 12, { color: look.text, ...text }));

// Rows of equal cells, used by every layout that wraps when it gets long.
const rowsOf = (items, most) => {
  const cols = Math.min(most, items.length <= most ? items.length : Math.ceil(items.length / Math.ceil(items.length / most)));
  return { cols: Math.max(1, cols), rows: Math.ceil(items.length / Math.max(1, cols)) };
};

/* ---------- layouts: each returns [height, body] ---------- */

const blockList = (items, look) => [items.length * 84, items.map((item, i) => box("round", item, i, look(i), 0, i * 84 + 4, W, 74, { pad: 28 })).join("")];

const numberedList = (items, look) => [items.length * 88, items.map((item, i) => {
  const now = look(i);
  const y = i * 88 + 4;
  return point(i, shape("round", 40, y + 6, W - 40, 68, { fill: tint(now.color, 0.88), line: tint(now.color, 0.6) }) + shape("ellipse", 0, y, 80, 80, now) +
    words({ t: String(i + 1) }, 0, y, 80, 80, { color: now.text, size: 30 }) + words(item, 100, y + 10, W - 130, 60, { align: "start" }));
}).join("")];

function cardGrid(items, look) {
  const { cols, rows } = rowsOf(items, 3);
  const w = (W - (cols - 1) * 20) / cols;
  return [rows * 170, items.map((item, i) => box("round", item, i, look(i), (i % cols) * (w + 20), Math.floor(i / cols) * 170 + 5, w, 150)).join("")];
}

function columnList(items, look) {
  const { cols, rows } = rowsOf(items, 4);
  const w = (W - (cols - 1) * 18) / cols;
  return [rows * 270, items.map((item, i) => {
    const now = look(i);
    const x = (i % cols) * (w + 18);
    const y = Math.floor(i / cols) * 270 + 5;
    return point(i, shape("rect", x, y, w, 250, { fill: tint(now.color, 0.9), line: tint(now.color, 0.6) }) + shape("rect", x, y, w, 76, now) +
      words({ t: item.t }, x + 10, y + 4, w - 20, 68, { color: now.text }) + words({ t: "", d: item.d }, x + 14, y + 88, w - 28, 150, { size: 26 }));
  }).join("")];
}

function process(items, look) {
  const { cols, rows } = rowsOf(items, 5);
  const w = (W + (cols - 1) * 22) / cols;
  return [rows * 150, items.map((item, i) => box(i % cols ? "chevron" : "home", item, i, look(i), (i % cols) * (w - 22), Math.floor(i / cols) * 150 + 10, w, 126, { pad: w * 0.24, size: 22 })).join("")];
}

function boxProcess(items, look) {
  const { cols, rows } = rowsOf(items, 4);
  const w = (W - (cols - 1) * 56) / cols;
  return [rows * 160, items.map((item, i) => {
    const x = (i % cols) * (w + 56);
    const y = Math.floor(i / cols) * 160 + 10;
    const arrow = i % cols < cols - 1 && i < items.length - 1 ? shape("arrowRight", x + w + 10, y + 50, 36, 36, { fill: tint(look(i).color, 0.45), line: "none" }) : "";
    return box("round", item, i, look(i), x, y, w, 136) + arrow;
  }).join("")];
}

function verticalProcess(items, look) {
  return [items.length * 112 - 32, items.map((item, i) => box("round", item, i, look(i), 180, i * 112 + 2, 600, 76) +
    (i < items.length - 1 ? shape("arrowDown", 464, i * 112 + 82, 32, 28, { fill: tint(look(i).color, 0.45), line: "none" }) : "")).join("")];
}

function steps(items, look) {
  const count = items.length;
  const w = W / count;
  const rise = Math.min(64, 260 / count);
  const h = 130 + rise * (count - 1);
  return [h, items.map((item, i) => { const top = rise * (count - 1 - i); return point(i, shape("rect", i * w, top, w - 6, h - top, look(i)) + words(item, i * w + 10, top + 8, w - 26, 114, { color: look(i).text })); }).join("")];
}

function timeline(items, look) {
  const w = W / items.length;
  return [330, path(`M10 165H${W - 10}`, tint(look(0).color, 0.4), 6) + items.map((item, i) => {
    const x = i * w + w / 2;
    const up = i % 2 === 0;
    return point(i, path(`M${n(x)} ${up ? 128 : 165}V${up ? 165 : 202}`, look(i).color) + shape("ellipse", x - 15, 150, 30, 30, { fill: look(i).color, line: "#ffffff" }) +
      words(item, i * w + 4 - w * 0.2, up ? 6 : 206, w * 1.4 - 8, 118, { size: 22 }));
  }).join("")];
}

function funnel(items, look) {
  const h = 78;
  const half = (i) => 440 - (i * 300) / items.length;
  return [items.length * h, items.map((item, i) => {
    const [a, b, y] = [half(i), half(i + 1), i * h];
    return point(i, `<path d="M${n(W / 2 - a)} ${y + 3}H${n(W / 2 + a)}L${n(W / 2 + b)} ${y + h - 3}H${n(W / 2 - b)}Z" fill="${look(i).fill}" stroke="${look(i).line}" stroke-width="2.5"/>` + words(item, W / 2 - b + 10, y + 8, b * 2 - 20, h - 16, { color: look(i).text }));
  }).join("")];
}

const around = (i, count, turn = 0) => (-90 + (360 / count) * (i + turn)) * (Math.PI / 180);

function cycle(items, look) {
  const count = items.length;
  const size = Math.min(150, 620 / count + 20);
  const [rx, ry, cy] = [300, 185, 185 + size / 2 + 4];
  return [cy * 2, items.map((item, i) => {
    const a = around(i, count);
    const b = around(i, count, 0.5);
    const turn = (Math.atan2(ry * Math.cos(b), -rx * Math.sin(b)) * 180) / Math.PI;
    const [x, y] = [W / 2 + rx * Math.cos(b), cy + ry * Math.sin(b)];
    const arrow = count > 1 ? `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)})">${shape("arrowRight", -17, -13, 34, 26, { fill: tint(look(i).color, 0.45), line: "none" })}</g>` : "";
    return arrow + box("ellipse", item, i, look(i), W / 2 + rx * Math.cos(a) - size * 0.62, cy + ry * Math.sin(a) - size / 2, size * 1.24, size, { pad: size * 0.2, size: 20 });
  }).join("")];
}

function ring(items, look) {
  const [cx, cy, out, inner] = [W / 2, 215, 205, 95];
  const step = (Math.PI * 2) / items.length;
  const at = (a, r) => `${n(cx + r * Math.cos(a))} ${n(cy + r * Math.sin(a))}`;
  return [430, items.map((item, i) => {
    const a = -Math.PI / 2 + step * i;
    const b = a + Math.min(step, Math.PI * 1.999);
    const big = b - a > Math.PI ? 1 : 0;
    const mid = (a + b) / 2;
    const room = Math.min(120, 2 * 150 * Math.sin(Math.min(step, Math.PI) / 2) - 8);
    return point(i, `<path d="M${at(a, out)}A${out} ${out} 0 ${big} 1 ${at(b, out)}L${at(b, inner)}A${inner} ${inner} 0 ${big} 0 ${at(a, inner)}Z" fill="${look(i).fill}" stroke="${look(i).line}" stroke-width="3"/>` +
      words(item, cx + 150 * Math.cos(mid) - room / 2, cy + 150 * Math.sin(mid) - 40, room, 80, { color: look(i).text, size: 19 }));
  }).join("")];
}

function radial(items, look) {
  const [hub, ...rest] = items;
  const count = Math.max(1, rest.length);
  const cy = 245;
  const spots = rest.map((_, i) => [W / 2 + 330 * Math.cos(around(i, count)), cy + 178 * Math.sin(around(i, count))]);
  return [490, spots.map(([x, y], i) => path(`M${W / 2} ${cy}L${n(x)} ${n(y)}`, tint(look(i + 1).color, 0.45))).join("") +
    rest.map((item, i) => box("ellipse", item, i + 1, look(i + 1), spots[i][0] - 82, spots[i][1] - 60, 164, 120, { pad: 26, size: 20 })).join("") + box("ellipse", hub, 0, look(0), W / 2 - 105, cy - 76, 210, 152, { pad: 34 })];
}

// Points carry a level; each one hangs from the nearest shallower point above it.
function treeOf(items) {
  const root = { kids: [], level: -1 };
  const trail = [root];
  items.forEach((item, i) => {
    const level = Math.max(0, Math.min(3, Number(item.l) || 0));
    while (trail.length > 1 && trail[trail.length - 1].level >= level) trail.pop();
    const node = { item, i, level, kids: [] };
    trail[trail.length - 1].kids.push(node);
    trail.push(node);
  });
  return root.kids;
}
const leaves = (node) => (node.kids.length ? node.kids.reduce((sum, kid) => sum + leaves(kid), 0) : 1);
const depth = (nodes) => (nodes.length ? 1 + Math.max(...nodes.map((node) => depth(node.kids))) : 0);

function orgChart(items, look) {
  const roots = treeOf(items);
  const slot = W / roots.reduce((sum, node) => sum + leaves(node), 0);
  const w = Math.min(230, slot - 14);
  let lines = "";
  let boxes = "";
  const place = (nodes, left, row) => {
    let x = left;
    return nodes.map((node) => {
      const span = leaves(node) * slot;
      const mid = x + span / 2;
      const y = row * 134 + 4;
      const kids = place(node.kids, x, row + 1);
      if (kids.length) {
        const bar = y + 110;
        lines += path(`M${n(mid)} ${y + 88}V${bar}${kids.map((kid) => `M${n(mid)} ${bar}H${n(kid)}V${y + 134}`).join("")}`, tint(look(0).color, 0.35));
      }
      boxes += box("round", node.item, node.i, look(row), mid - w / 2, y, w, 88, { pad: 8, size: 21 });
      x += span;
      return mid;
    });
  };
  place(roots, 0, 0);
  return [depth(roots) * 134 - 36, lines + boxes];
}

function sideTree(items, look) {
  const roots = treeOf(items);
  const cols = depth(roots);
  const w = (W - (cols - 1) * 50) / cols;
  const slot = 78;
  let out = "";
  const place = (nodes, top, col) => {
    let y = top;
    return nodes.map((node) => {
      const span = leaves(node) * slot;
      const mid = y + span / 2;
      const x = col * (w + 50);
      place(node.kids, y, col + 1).forEach((kid) => { out += path(`M${n(x + w)} ${n(mid)}H${n(x + w + 25)}V${n(kid)}H${n(x + w + 50)}`, tint(look(0).color, 0.35)); });
      out += box("round", node.item, node.i, look(col), x, mid - 31, w, 62, { size: 21 });
      y += span;
      return mid;
    });
  };
  place(roots, 0, 0);
  return [roots.reduce((sum, node) => sum + leaves(node), 0) * slot, out];
}

function venn(items, look) {
  const count = items.length;
  const r = count > 4 ? 105 : 130;
  const reach = count === 1 ? 0 : count === 2 ? 85 : 105;
  const cy = count === 2 ? r + 8 : reach + r + 6;
  const spot = (i) => (count === 2 ? [W / 2 + (i ? reach : -reach), cy] : [W / 2 + reach * 1.15 * Math.cos(around(i, count)), cy + reach * Math.sin(around(i, count))]);
  const push = (value, middle) => middle + (value - middle) * 1.42;
  return [cy * 2, items.map((_, i) => { const [x, y] = spot(i); return `<circle data-point="${i}" cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${look(i).color}" fill-opacity="0.32" stroke="${look(i).color}" stroke-width="2.5"/>`; }).join("") +
    items.map((item, i) => { const [x, y] = spot(i); return point(i, words(item, push(x, W / 2) - 65, push(y, cy) - 45, 130, 90, { size: 21 })); }).join("")];
}

function target(items, look) {
  const count = items.length;
  const h = Math.max(320, count * 76);
  const r = h / 2 - 6;
  return [h, items.map((_, i) => { const k = r * (1 - i / count); return `<circle data-point="${i}" cx="260" cy="${h / 2}" r="${n(k)}" fill="${look(i).fill}" stroke="${look(i).line}" stroke-width="3"/>`; }).join("") +
    items.map((item, i) => {
      const y = (h / count) * (i + 0.5);
      return point(i, path(`M260 ${n(h / 2 - r * (1 - (i + 0.5) / count))}L540 ${n(y)}H570`, "#8a90a0", 2) + words(item, 584, y - 34, W - 590, 68, { align: "start" }));
    }).join("")];
}

function equation(items, look) {
  const count = items.length;
  const size = Math.min(210, (W - (count - 1) * 50) / count);
  const left = (W - count * size - (count - 1) * 50) / 2;
  return [size + 10, items.map((item, i) => {
    const x = left + i * (size + 50);
    const sign = i < count - 1 ? words({ t: i === count - 2 ? "=" : "+" }, x + size, 5, 50, size, { size: 44, color: look(0).color }) : "";
    return box("ellipse", item, i, look(i), x, 5, size, size, { pad: size * 0.16 }) + sign;
  }).join("")];
}

function versus(items, look) {
  const { rows } = rowsOf(items, 2);
  return [rows * 160, items.map((item, i) => {
    const right = i % 2;
    return box(right ? "arrowRight" : "arrowLeft", item, i, look(i), right ? W / 2 + 8 : 0, Math.floor(i / 2) * 160 + 5, W / 2 - 8, 150, { pad: 100, size: 21 });
  }).join("")];
}

function matrix(items, look) {
  const { cols, rows } = rowsOf(items, items.length > 4 ? 3 : 2);
  const w = (W - (cols - 1) * 16) / cols;
  return [rows * 166, items.map((item, i) => box("round", item, i, look(i), (i % cols) * (w + 16), Math.floor(i / cols) * 166 + 4, w, 150)).join("")];
}

function centredMatrix(items, look) {
  const [middle, ...rest] = items;
  const [h, body] = matrix(rest.length ? rest : [{ t: "" }], (i) => look(i + 1));
  const moved = body.replace(/data-point="(\d+)"/g, (_, i) => `data-point="${Number(i) + 1}"`);
  return [h, moved + box("pill", middle, 0, { ...look(0), line: "#ffffff" }, W / 2 - 130, h / 2 - 40, 260, 76, { size: 22 })];
}

const pyramidWith = (flip) => (items, look) => {
  const count = items.length;
  const h = Math.max(300, count * 82);
  const half = (y) => 330 * (flip ? 1 - y / h : y / h);
  return [h, items.map((item, i) => {
    const [a, b] = [(h / count) * i + 2, (h / count) * (i + 1) - 2];
    const narrow = Math.min(half(a), half(b));
    const tight = narrow < 60;
    const body = `<path d="M${n(330 - half(a))} ${n(a)}H${n(330 + half(a))}L${n(330 + half(b))} ${n(b)}H${n(330 - half(b))}Z" fill="${look(i).fill}" stroke="${look(i).line}" stroke-width="2.5" stroke-linejoin="round"/>`;
    const mid = (a + b) / 2;
    // The tip is too thin for words, so its point is read beside it.
    const text = tight
      ? path(`M${n(330 + half(mid))} ${n(mid)}H680`, "#8a90a0", 2) + words(item, 692, a, W - 700, b - a, { align: "start" })
      : words(item, 330 - (narrow + half(mid)) / 2 + 12, a + 4, narrow + half(mid) - 24, b - a - 8, { color: look(i).text });
    return point(i, body + text);
  }).join("")];
};

const list = (...titles) => titles.map((t) => ({ t }));
const tree = (...pairs) => pairs.map(([t, l]) => ({ t, l }));

export const SMART_LAYOUTS = [
  { id: "block-list", name: "Block list", group: "List", draw: blockList, start: list("First point", "Second point", "Third point") },
  { id: "numbered-list", name: "Numbered list", group: "List", draw: numberedList, start: list("First point", "Second point", "Third point") },
  { id: "card-grid", name: "Card grid", group: "List", draw: cardGrid, start: list("Idea one", "Idea two", "Idea three", "Idea four", "Idea five", "Idea six") },
  { id: "column-list", name: "Titled columns", group: "List", draw: columnList, start: [{ t: "Plan", d: "What we will do" }, { t: "Build", d: "How we will do it" }, { t: "Launch", d: "When it goes out" }] },
  { id: "process", name: "Chevron process", group: "Process", draw: process, start: list("Step 1", "Step 2", "Step 3", "Step 4") },
  { id: "box-process", name: "Box process", group: "Process", draw: boxProcess, start: list("Research", "Design", "Deliver") },
  { id: "vertical-process", name: "Vertical process", group: "Process", draw: verticalProcess, start: list("Start", "Review", "Finish") },
  { id: "steps", name: "Step up", group: "Process", draw: steps, start: list("Foundation", "Growth", "Scale", "Lead") },
  { id: "timeline", name: "Timeline", group: "Process", draw: timeline, start: [{ t: "January", d: "Kick-off" }, { t: "March", d: "First release" }, { t: "June", d: "Expansion" }, { t: "September", d: "Review" }] },
  { id: "funnel", name: "Funnel", group: "Process", draw: funnel, start: list("Awareness", "Interest", "Decision", "Purchase") },
  { id: "cycle", name: "Basic cycle", group: "Cycle", draw: cycle, start: list("Plan", "Do", "Check", "Act") },
  { id: "ring", name: "Segmented ring", group: "Cycle", draw: ring, start: list("Listen", "Learn", "Build", "Measure") },
  { id: "radial", name: "Hub and spokes", group: "Cycle", draw: radial, start: list("Core idea", "Branch one", "Branch two", "Branch three", "Branch four") },
  { id: "org-chart", name: "Organisation chart", group: "Hierarchy", draw: orgChart, levels: true, start: tree(["Director", 0], ["Operations", 1], ["Finance", 1], ["Marketing", 1]) },
  { id: "side-tree", name: "Horizontal tree", group: "Hierarchy", draw: sideTree, levels: true, start: tree(["Main topic", 0], ["Topic one", 1], ["Detail", 2], ["Detail", 2], ["Topic two", 1], ["Topic three", 1]) },
  { id: "venn", name: "Venn", group: "Relationship", draw: venn, start: list("Desirable", "Feasible", "Viable") },
  { id: "target", name: "Target", group: "Relationship", draw: target, start: list("Market", "Audience", "Customer") },
  { id: "equation", name: "Equation", group: "Relationship", draw: equation, start: list("People", "Process", "Results") },
  { id: "versus", name: "Opposing arrows", group: "Relationship", draw: versus, start: list("For", "Against") },
  { id: "matrix", name: "Matrix", group: "Matrix", draw: matrix, start: list("Strengths", "Weaknesses", "Opportunities", "Threats") },
  { id: "centred-matrix", name: "Titled matrix", group: "Matrix", draw: centredMatrix, start: list("Strategy", "Strengths", "Weaknesses", "Opportunities", "Threats") },
  { id: "pyramid", name: "Pyramid", group: "Pyramid", draw: pyramidWith(false), start: list("Vision", "Strategy", "Tactics", "Daily work") },
  { id: "inverted-pyramid", name: "Inverted pyramid", group: "Pyramid", draw: pyramidWith(true), start: list("Everyone", "Interested", "Ready", "Customer") },
];
export const SMART_GROUPS = [...new Set(SMART_LAYOUTS.map((item) => item.group))];
export const SMART_MAX = 12;

export const smartLayout = (id) => SMART_LAYOUTS.find((item) => item.id === id) || SMART_LAYOUTS[0];

// A new diagram: the author's own lines when some were selected, else samples.
export function newSmartArt(layout, lines = []) {
  const found = smartLayout(layout);
  const items = lines.length ? lines.slice(0, SMART_MAX).map((t, i) => ({ t, ...(found.levels && i ? { l: 1 } : {}) })) : found.start.map((item) => ({ ...item }));
  return { layout: found.id, palette: SMART_PALETTES[0].id, style: "solid", items };
}

export function smartArtSvg(data = {}) {
  const layout = smartLayout(data.layout);
  const items = (Array.isArray(data.items) && data.items.length ? data.items : [{ t: "" }]).slice(0, SMART_MAX);
  const [height, body] = layout.draw(items, painter(data));
  const label = `${layout.name}: ${items.map((item) => item.t).filter(Boolean).join(", ")}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Math.ceil(height)}" viewBox="0 0 ${W} ${Math.ceil(height)}" font-family="${FONT}" role="img" aria-label="${esc(label)}">${body}</svg>`;
}
