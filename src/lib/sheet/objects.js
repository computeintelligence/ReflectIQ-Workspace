// The things that float over the cells: charts, SmartArt, shapes and pictures.
import { SHAPES } from "@/lib/deck/shapes";
import { newSmartArt, smartArtSvg, svgWords } from "@/lib/smart-art";
import { chartData, chartSvg } from "./charts.js";
import { newId } from "./model.js";

export const SHEET_SHAPES = Object.entries(SHAPES).filter(([, shape]) => shape.g !== "Lines").map(([id, shape]) => ({ id, name: shape.name, group: shape.g }));
export const OBJECT_NAMES = { chart: "Chart", smartart: "SmartArt", shape: "Shape", image: "Picture", ink: "Drawing", slicer: "Slicer" };

export function newObject(kind, data, spot) {
  // A diagram's frame takes the proportions of what is drawn in it.
  const tall = kind === "smartart" ? Number(/ height="(\d+)"/.exec(smartArtSvg(data))?.[1]) / 2 : 0;
  const [w, h] = { chart: [480, 290], smartart: [480, tall], shape: [180, 100], image: [320, 220], slicer: [170, 210] }[kind];
  return { id: newId("o"), kind, x: spot.x, y: spot.y, w: spot.w || w, h: spot.h || h, data };
}
export const smartArtData = (layout, lines) => newSmartArt(layout, lines);

const plain = (value) => String(value).replace(/[<>&"]/g, "");
function shapeSvg({ shape = "rect", fill = "#4472c4", line = "#2f528f", color = "#ffffff", text = "", size = 16, align = "middle", font, b, i, outline, glow, merged }, w, h) {
  const [fw, fh] = [Math.max(1, w - 3), Math.max(1, h - 3)];
  const paint = `fill="${fill}" stroke="${line}" stroke-width="${line === "none" ? 0 : 1.5}" stroke-linejoin="round"`;
  const body = merged ? mergedSvg(merged, w, h, fill, line) : `<path transform="translate(1.5 1.5)" d="${(SHAPES[shape] || SHAPES.rect).d(fw, fh)}" ${paint}/>`;
  const words = text ? svgWords({ t: text }, 10, 6, w - 20, h - 12, { color, size, align }) : "";
  const dress = `${font ? ` font-family="${plain(font)}"` : ""}${b ? ' font-weight="700"' : ""}${i ? ' font-style="italic"' : ""}${outline ? ` stroke="${plain(outline)}" stroke-width="1.2" paint-order="stroke"` : ""}${glow ? ` style="filter:drop-shadow(0 1px 3px ${plain(glow)})"` : ""}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Calibri, Carlito, Arial, sans-serif" role="img" aria-label="${plain(text) || (SHAPES[shape] || SHAPES.rect).name}">${body}${words ? `<g${dress}>${words}</g>` : ""}</svg>`;
}

// Shapes joined into one: together, with the overlap cut out, only the overlap,
// or the first with the others taken away.
function mergedSvg({ op, parts }, w, h, fill, line) {
  const spots = parts.map((part) => ({ d: (SHAPES[part.shape] || SHAPES.rect).d(Math.max(1, part.w * w - 3), Math.max(1, part.h * h - 3)), at: `translate(${(part.x * w + 1.5).toFixed(1)} ${(part.y * h + 1.5).toFixed(1)})` }));
  const id = `m${newId("")}`;
  const path = ({ d, at }, look) => `<path d="${d}" transform="${at}" ${look}/>`;
  const edge = `fill="none" stroke="${line}" stroke-width="1.5"`;
  const full = `<rect width="${w}" height="${h}" fill="#fff"/>`;
  if (op === "union") return spots.map((spot) => path(spot, `fill="${line}" stroke="${line}" stroke-width="2.5"`)).join("") + spots.map((spot) => path(spot, `fill="${fill}"`)).join("");
  if (op === "subtract") return `<mask id="${id}">${full}${spots.slice(1).map((spot) => path(spot, 'fill="#000"')).join("")}</mask><clipPath id="${id}c">${path(spots[0], "")}</clipPath><g mask="url(#${id})">${path(spots[0], `fill="${fill}" stroke="${line}" stroke-width="1.5"`)}</g><g clip-path="url(#${id}c)">${spots.slice(1).map((spot) => path(spot, edge)).join("")}</g>`;
  if (op === "intersect") { const clips = spots.map((spot, i) => `<clipPath id="${id}${i}">${path(spot, "")}</clipPath>`).join(""); const wrap = (inner, skip) => spots.reduce((out, _, i) => (i === skip ? out : `<g clip-path="url(#${id}${i})">${out}</g>`), inner); return clips + wrap(path(spots[0], `fill="${fill}"`), 0) + spots.map((spot, i) => wrap(path(spot, edge), i)).join(""); }
  // "Combine": where two overlap there is a hole.
  return `<mask id="${id}"><rect width="${w}" height="${h}" fill="#000"/><g style="isolation:isolate">${spots.map((spot) => path(spot, 'fill="#fff" style="mix-blend-mode:difference"')).join("")}</g></mask><rect width="${w}" height="${h}" fill="${fill}" mask="url(#${id})"/>${spots.map((spot) => path(spot, edge)).join("")}`;
}

/* ---------- drawing by hand ---------- */

export const boundsOf = (items) => { const x = Math.min(...items.map((item) => item.x)); const y = Math.min(...items.map((item) => item.y)); return { x, y, w: Math.max(...items.map((item) => item.x + item.w)) - x, h: Math.max(...items.map((item) => item.y + item.h)) - y }; };
export function inkPath(points) {
  if (points.length < 3) return `M${points.map((point) => point.join(" ")).join("L")}${points.length === 1 ? "l.1 .1" : ""}`;
  let d = `M${points[0].join(" ")}`;
  for (let i = 1; i < points.length - 1; i += 1) d += `Q${points[i].join(" ")} ${((points[i][0] + points[i + 1][0]) / 2).toFixed(1)} ${((points[i][1] + points[i + 1][1]) / 2).toFixed(1)}`;
  return `${d}L${points[points.length - 1].join(" ")}`;
}
export function inkObject(points, { color, width, opacity = 1 }) {
  const pad = width / 2 + 2;
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  const [x, y] = [Math.max(0, Math.round(Math.min(...xs) - pad)), Math.max(0, Math.round(Math.min(...ys) - pad))];
  const [w, h] = [Math.max(6, Math.ceil(Math.max(...xs) + pad - x)), Math.max(6, Math.ceil(Math.max(...ys) + pad - y))];
  return { id: newId("o"), kind: "ink", x, y, w, h, data: { points: points.map(([px, py]) => [Number((px - x).toFixed(1)), Number((py - y).toFixed(1))]), color, width, opacity, w, h } };
}
const inkSvg = ({ points, color, width, opacity = 1, w, h }) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Drawing"><path d="${inkPath(points)}" fill="none" stroke="${plain(color)}" stroke-width="${Number(width)}" stroke-opacity="${Number(opacity)}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export function objectNear(item, x, y) {
  const { points, width, w, h } = item.data;
  const [kx, ky] = [item.w / w, item.h / h];
  const reach = width / 2 + 7;
  return points.some(([px, py], i) => {
    const [ax, ay] = [item.x + px * kx, item.y + py * ky];
    const next = points[i + 1] || points[i];
    const [bx, by] = [item.x + next[0] * kx, item.y + next[1] * ky];
    const long = (bx - ax) ** 2 + (by - ay) ** 2;
    const t = long ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / long)) : 0;
    return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) <= reach;
  });
}
export function objectSvg(item, calc, index) {
  if (item.kind === "chart") return chartSvg(chartData(calc, index, item.data), item.data, item.w, item.h);
  if (item.kind === "smartart") return smartArtSvg(item.data);
  if (item.kind === "ink") return inkSvg(item.data);
  if (item.kind === "shape") return shapeSvg(item.data, item.w, item.h);
  return "";
}

const load = async (src) => { const image = new Image(); image.src = src; await image.decode(); return image; };
const blobOf = (canvas, type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));
const urlOf = (blob) => new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(blob); });

export async function objectPng(item, calc, index) {
  const image = await load(item.kind === "image" ? item.data.src : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(objectSvg(item, calc, index))}`);
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [Math.round(item.w * 2), Math.round(item.h * 2)];
  const fit = item.kind === "smartart" ? Math.min(canvas.width / image.width, canvas.height / image.height) : 0;
  const [w, h] = fit ? [image.width * fit, image.height * fit] : [canvas.width, canvas.height];
  canvas.getContext("2d").drawImage(image, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  return new Uint8Array(await (await blobOf(canvas, "image/png")).arrayBuffer());
}

// A picture is made small and kept inside the spreadsheet itself, so only the
// people who can open the file can see it.
export async function readPicture(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const image = await load(url);
    const [iw, ih] = [image.naturalWidth || 640, image.naturalHeight || 400];
    const k = Math.min(1, 1000 / Math.max(iw, ih));
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [Math.max(1, Math.round(iw * k)), Math.max(1, Math.round(ih * k))];
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    const small = await blobOf(canvas, "image/webp", 0.82);
    const show = Math.min(1, 360 / canvas.width);
    return { src: await urlOf(small), w: Math.round(canvas.width * show), h: Math.round(canvas.height * show) };
  } finally {
    URL.revokeObjectURL(url);
  }
}
