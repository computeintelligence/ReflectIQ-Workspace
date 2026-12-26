// Downloads and prints a document from the editor's own structure, so SmartArt,
// charts, fonts and colours leave the app looking the way they do on the page.
import { figureHtml, figureSvg } from "@/lib/doc-figures";
import { LOOK_CSS } from "@/lib/doc-looks";
import { fontStack } from "@/lib/docs-editor";
import { pageSizeOf } from "@/lib/page-sizes";
import { shapeHtml } from "@/lib/shapes";
import { buildDocx } from "@/lib/export/docx";

const esc = (value) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const cssText = (value) => `"${String(value || "").replace(/[\\"<>\n\r]/g, " ")}"`;
const fileName = (title) => (title || "document").replace(/[^\p{L}\p{N}\s_-]/gu, "").trim() || "document";

function save(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function pageOf(prefs) {
  const size = pageSizeOf(prefs.pageSize);
  const wide = prefs.orientation === "landscape";
  return { width: wide ? size.h : size.w, height: wide ? size.w : size.h, margin: Math.max(12, Number(prefs.margin) || 56) };
}

const parseAttr = (element, name) => {
  try {
    return JSON.parse(element.getAttribute(name));
  } catch {
    return {};
  }
};

// The whole document as one self-contained web page.
export function documentHtml({ html, title, prefs, contents }) {
  const dom = new DOMParser().parseFromString(html, "text/html");
  dom.querySelectorAll("[data-figure]").forEach((el) => { el.innerHTML = figureHtml(parseAttr(el, "data-figure")); el.className = "figure"; el.removeAttribute("data-figure"); });
  dom.querySelectorAll("[data-shape]").forEach((el) => { el.innerHTML = shapeHtml(parseAttr(el, "data-shape")); el.className = "figure"; el.removeAttribute("data-shape"); });
  dom.querySelectorAll("[data-toc]").forEach((el) => { el.className = "toc"; el.innerHTML = `<b>Contents</b>${contents.map((item) => `<p style="padding-left:${(item.level - 1) * 20}px">${esc(item.text)}</p>`).join("")}`; });
  dom.querySelectorAll("del[data-change]").forEach((el) => el.remove());
  // Comments and accepted wording leave as plain words, never with the notes on them.
  dom.querySelectorAll("[data-comment],ins[data-change]").forEach((el) => el.replaceWith(...el.childNodes));

  const page = pageOf(prefs);
  const head = prefs.headerTemplate === "none" ? "" : prefs.header || title;
  const foot = prefs.footerTemplate === "none" ? "" : prefs.footer;
  const small = "font:9pt Arial,sans-serif;color:#6b7280";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>
@page{size:${page.width}px ${page.height}px;margin:${Math.max(48, page.margin)}px ${page.margin}px;@top-center{content:${cssText(head)};${small}}@bottom-center{content:${cssText(foot)};${small}}${prefs.pageNumbers === false ? "" : `@bottom-right{content:counter(page);${small}}`}}
*{box-sizing:border-box}
body{margin:0 auto;max-width:${page.width - page.margin * 2}px;font-family:${fontStack(prefs.font).replace(/</g, "")};font-size:${Number(prefs.size) || 16}px;line-height:${Number(prefs.lineHeight) || 1.6};color:#1f2430;overflow-wrap:break-word;-webkit-print-color-adjust:exact;print-color-adjust:exact;${Number(prefs.columns) > 1 ? `column-count:${Number(prefs.columns)};column-gap:28px` : ""}}
@media screen{body{padding:40px 20px}}
p{margin:0 0 .9em}h1{font-size:1.6em}h2{font-size:1.32em}h3{font-size:1.12em}h1,h2,h3{line-height:1.3;margin:1em 0 .45em;break-after:avoid}
blockquote{margin:.9em 0;padding-left:14px;border-left:2px solid #a99af5;color:#6b7280;font-style:italic}
table{border-collapse:collapse;width:100%;margin:1em 0}td,th{border:1px solid #bfc5d2;padding:6px 9px;text-align:left;vertical-align:top}th{background:#eaf0fb}td p,th p{margin:0}
table[data-style=striped] tr:nth-child(odd) td{background:#f5f6f9}table[data-style=minimal] td,table[data-style=minimal] th{border-width:0 0 1px;background:none}
img{max-width:100%;height:auto}img[data-wrap=left]{float:left;margin:4px 18px 8px 0;max-width:70%}img[data-wrap=right]{float:right;margin:4px 0 8px 18px;max-width:70%}
pre{background:#f3f4f7;padding:12px;white-space:pre-wrap}a{color:#2f5fb8}.figure{margin:1em 0;break-inside:avoid}.toc{border:solid #d9dce3;border-width:1px 0;padding:.7em 0;margin:1em 0}.toc p{margin:.2em 0}
[data-page-break]{break-after:page}tr{break-inside:avoid}[data-n]::before{content:attr(data-n) ". ";font-weight:600}
.watermark{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;transform:rotate(-32deg);font:800 64px Arial,sans-serif;text-transform:uppercase;color:rgba(0,0,0,.07);pointer-events:none}
${prefs.pageColor ? `html{background:${prefs.pageColor}}` : ""}.border{position:fixed;inset:0;pointer-events:none}
ul[data-type=taskList]{list-style:none;padding-left:4px}ul[data-type=taskList] li{display:flex;gap:9px}ul[data-type=taskList] p{margin:0}
${LOOK_CSS}</style></head><body>${prefs.pageBorder ? `<div class="border" style="border:${prefs.pageBorder};inset:-14px"></div>` : ""}${prefs.watermark ? `<div class="watermark">${esc(prefs.watermark)}</div>` : ""}${dom.body.innerHTML}</body></html>`;
}

export function downloadHtml(input) {
  save(new Blob([documentHtml(input)], { type: "text/html;charset=utf-8" }), `${fileName(input.title)}.html`);
}

// Prints the document alone, without the editor around it. The browser's print
// window is also where it becomes a PDF.
export async function printDocument(input) {
  const frame = document.createElement("iframe");
  frame.title = "Print";
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0";
  await new Promise((resolve) => {
    frame.onload = resolve;
    frame.srcdoc = documentHtml(input);
    document.body.appendChild(frame);
  });
  await frame.contentDocument.fonts?.ready;
  frame.contentWindow.focus();
  frame.contentWindow.print();
  setTimeout(() => frame.remove(), 120000);
}

/* ---------- Word ---------- */

async function svgPicture(svg, alt) {
  const [, width, height] = /width="(\d+)" height="(\d+)"/.exec(svg) || [0, 720, 420];
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = width * 2;
  canvas.height = height * 2;
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvasPicture(canvas, Number(width), Number(height), alt);
}

async function canvasPicture(canvas, width, height, alt) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  return { bytes: new Uint8Array(await blob.arrayBuffer()), type: "png", width, height, alt };
}

async function shapePicture(attrs) {
  const { default: html2canvas } = await import("html2canvas");
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-20000px;top:0;width:680px;background:#fff;font:600 16px Arial,sans-serif";
  host.innerHTML = shapeHtml({ ...attrs, width: 0 });
  document.body.appendChild(host);
  try {
    const canvas = await html2canvas(host, { scale: 2, backgroundColor: "#ffffff", logging: false });
    return await canvasPicture(canvas, 680, Math.max(4, host.offsetHeight), attrs.label || "Shape");
  } finally {
    host.remove();
  }
}

async function photo({ src, alt }) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = src;
  await image.decode();
  const width = image.naturalWidth || 720;
  const height = image.naturalHeight || 420;
  const k = Math.min(1, 1800 / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * k);
  canvas.height = Math.round(height * k);
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvasPicture(canvas, width, height, alt);
}

// Returns how many pictures had to be left out, because their website does not
// let them be copied.
export async function downloadDocx({ json, title, prefs, contents }) {
  let missing = 0;
  const picture = async (node) => {
    try {
      if (node.type === "figure") return await svgPicture(figureSvg(node.attrs), `${title} figure`);
      if (node.type === "shape") return await shapePicture(node.attrs);
      return await photo(node.attrs);
    } catch {
      missing += 1;
      return null;
    }
  };
  const bytes = await buildDocx({ doc: json, title, prefs, page: pageOf(prefs), font: fontStack(prefs.font), picture, contents });
  save(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }), `${fileName(title)}.docx`);
  return missing;
}
