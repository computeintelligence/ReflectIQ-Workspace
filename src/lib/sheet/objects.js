// The things that float over the cells: charts, SmartArt, shapes and pictures.
import { SHAPES } from "@/lib/deck/shapes";
import { newSmartArt, smartArtSvg, svgWords } from "@/lib/smart-art";
import { chartData, chartSvg } from "./charts.js";
import { newId } from "./model.js";

export const SHEET_SHAPES = Object.entries(SHAPES).filter(([, shape]) => shape.g !== "Lines").map(([id, shape]) => ({ id, name: shape.name, group: shape.g }));
export const OBJECT_NAMES = { chart: "Chart", smartart: "SmartArt", shape: "Shape", image: "Picture" };

export function newObject(kind, data, spot) {
  // A diagram's frame takes the proportions of what is drawn in it.
  const tall = kind === "smartart" ? Number(/ height="(\d+)"/.exec(smartArtSvg(data))?.[1]) / 2 : 0;
  const [w, h] = { chart: [480, 290], smartart: [480, tall], shape: [180, 100], image: [320, 220] }[kind];
  return { id: newId("o"), kind, x: spot.x, y: spot.y, w: spot.w || w, h: spot.h || h, data };
}
export const smartArtData = (layout, lines) => newSmartArt(layout, lines);

function shapeSvg({ shape = "rect", fill = "#2f5fb8", line = "#1e3a8a", color = "#ffffff", text = "", size = 16, align = "middle" }, w, h) {
  const path = `<path transform="translate(1.5 1.5)" d="${(SHAPES[shape] || SHAPES.rect).d(Math.max(1, w - 3), Math.max(1, h - 3))}" fill="${fill}" stroke="${line}" stroke-width="1.5" stroke-linejoin="round"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Arial, sans-serif" role="img" aria-label="${(SHAPES[shape] || SHAPES.rect).name}">${path}${text ? svgWords({ t: text }, 10, 6, w - 20, h - 12, { color, size, align }) : ""}</svg>`;
}
export function objectSvg(item, calc, index) {
  if (item.kind === "chart") return chartSvg(chartData(calc, index, item.data), item.data, item.w, item.h);
  if (item.kind === "smartart") return smartArtSvg(item.data);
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
