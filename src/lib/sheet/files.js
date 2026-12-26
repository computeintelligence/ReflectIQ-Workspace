// Getting a workbook in and out: Excel, CSV and the printed page.
import { readTable, ruleStyles, writeTable } from "./data.js";
import { boxOf, layout, FONT, sizeOf } from "./geometry.js";
import { blankSheet, freeName, mergeAt, normalizeSheetDoc, renameSheet, setCells, typed } from "./model.js";
import { objectPng, objectSvg, readPicture } from "./objects.js";
import { overlaps, refOf, sameName } from "./refs.js";
import { readXlsx } from "./xlsx-read.js";
import { writeXlsx } from "./xlsx-write.js";

export const OPENS = ".xlsx,.xlsm,.csv,.tsv,.txt";
const clean = (title) => String(title || "Spreadsheet").replace(/[\\/:*?"<>|]+/g, " ").trim().slice(0, 80) || "Spreadsheet";
export const bareName = (name) => String(name || "").replace(/\.[^.]+$/, "") || "Spreadsheet";

function save(blob, name) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

export async function openWorkbook(file, region) {
  if (file.size > 25 * 1024 * 1024) throw new Error("Choose a file under 25 MB.");
  if (/\.xls$/i.test(file.name)) throw new Error("That is the old .xls format. Save it as .xlsx in Excel, then open it here.");
  const data = new Uint8Array(await file.arrayBuffer());
  if (/\.xls[xm]$/i.test(file.name)) {
    const image = async (bytes, path) => { if (!bytes || !/\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(path)) return null; try { return (await readPicture(new Blob([bytes], { type: /svg$/i.test(path) ? "image/svg+xml" : "" }))).src; } catch { return null; } };
    const out = await readXlsx(data, { image });
    return { ...out, doc: { ...out.doc, region: region || out.doc.region } };
  }
  let text;
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(data); } catch { text = new TextDecoder("windows-1252").decode(data); }
  const rows = readTable(text, /\.tsv$/i.test(file.name) ? "\t" : undefined);
  const sheet = setCells(blankSheet(bareName(file.name).replace(/[\\/?*[\]:]/g, " ").slice(0, 31).trim() || "Sheet1"), rows.flatMap((row, r) => row.map((value, c) => [r, c, value === "" ? {} : typed({}, value.length > 1 && /^0\d+$/.test(value) ? `'${value}` : value, region)])));
  return { doc: normalizeSheetDoc({ version: 2, sheets: [sheet], region }), lost: [] };
}

// Adds another workbook's sheets after the ones already here.
export function joinWorkbooks(doc, extra) {
  let more = extra;
  extra.sheets.forEach((sheet, i) => { if (doc.sheets.some((item) => sameName(item.name, sheet.name))) more = renameSheet(more, i, freeName({ sheets: [...doc.sheets, ...more.sheets] }, sheet.name)); });
  const names = { ...more.names, ...doc.names };
  return { ...doc, sheets: [...doc.sheets, ...more.sheets], names, active: doc.sheets.length };
}

export async function downloadXlsx(calc, title) {
  const bytes = await writeXlsx(calc, { title, picture: async (item) => { try { return await objectPng(item, calc, 0); } catch { return null; } } });
  save(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `${clean(title)}.xlsx`);
}
export function tableText(calc, index, area, by) {
  const rows = [];
  for (let r = area.r1; r <= area.r2; r += 1) { const line = []; for (let c = area.c1; c <= area.c2; c += 1) line.push(calc.text(index, r, c)); rows.push(line); }
  return writeTable(rows, by);
}
export function downloadCsv(calc, index, title) {
  const { rows, cols } = calc.extent(index);
  save(new Blob(["\ufeff", tableText(calc, index, { r1: 0, c1: 0, r2: Math.max(0, rows - 1), c2: Math.max(0, cols - 1) }, ",")], { type: "text/csv;charset=utf-8" }), `${clean(title)}${calc.doc.sheets.length > 1 ? ` - ${clean(calc.doc.sheets[index].name)}` : ""}.csv`);
}
export async function downloadObject(item, calc, index) {
  save(new Blob([await objectPng(item, calc, index)], { type: "image/png" }), `${clean(item.data.title || "Chart")}.png`);
}

/* ---------- the printed page ---------- */

const esc = (value) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const css = (value) => String(value ?? "").replace(/[<>"&;{}]/g, "");

export function sheetHtml(calc, index, { title, heights, area: chosen }) {
  const sheet = calc.sheets[index].sheet;
  const { print = {} } = sheet;
  const geo = layout(sheet, heights, 1);
  const used = calc.extent(index);
  let area = chosen;
  if (!area) {
    area = { r1: 0, c1: 0, r2: Math.max(0, used.rows - 1), c2: Math.max(0, used.cols - 1) };
    sheet.objects.forEach((item) => { while (area.c2 < sheet.cols - 1 && geo.x[area.c2 + 1] < item.x + item.w) area.c2 += 1; while (area.r2 < sheet.rows - 1 && geo.y[area.r2 + 1] < item.y + item.h) area.r2 += 1; });
  }
  area.r2 = Math.min(area.r2, area.r1 + 4999);
  const look = ruleStyles(calc, index);
  const box = boxOf(geo, area);
  const page = print.portrait ? { w: 718, name: "portrait" } : { w: 1047, name: "landscape" };
  const scale = Math.min(1, page.w / Math.max(1, box.width));
  const cols = [];
  for (let c = area.c1; c <= area.c2; c += 1) if (geo.x[c + 1] > geo.x[c]) cols.push(c);
  const line = print.lines === false ? "" : "border:1px solid #d5dae3;";
  const row = (r) => {
    const high = geo.y[r + 1] - geo.y[r];
    if (!high) return "";
    return `<tr style="height:${high}px">${cols.map((c) => {
      const merged = mergeAt(sheet, r, c);
      if (merged && (merged.r1 !== r || merged.c1 !== c)) return "";
      const s = { ...sheet.cells[refOf(r, c)]?.s, ...look(r, c) };
      const value = calc.read(index, r, c);
      const { text, colour } = calc.show(index, r, c);
      const side = s.align || (typeof value === "number" ? "right" : "left");
      const style = `${line}${[["top", s.bt], ["bottom", s.bb], ["left", s.bl], ["right", s.br]].map(([edge, at]) => (at ? `border-${edge}:${css(at)};` : "")).join("")}text-align:${css(side)};vertical-align:${css(s.va || "bottom")};${s.bg ? `background:${css(s.bg)};` : ""}${s.color || colour ? `color:${css(s.color || colour)};` : ""}${s.b ? "font-weight:700;" : ""}${s.i ? "font-style:italic;" : ""}${s.u || s.st ? `text-decoration:${s.u ? "underline " : ""}${s.st ? "line-through" : ""};` : ""}font-size:${sizeOf(s).toFixed(1)}px;${s.font ? `font-family:'${css(s.font)}',${FONT};` : ""}${s.wrap || text.includes("\n") ? "white-space:pre-wrap;overflow-wrap:anywhere;" : ""}`;
      const span = merged ? ` colspan="${cols.filter((at) => at >= c && at <= merged.c2).length}" rowspan="${merged.r2 - merged.r1 + 1}"` : "";
      return `<td${span} style="${style}">${s.icon ? `<span style="color:${css(s.iconColor)}">${s.icon}</span> ` : ""}${esc(text)}</td>`;
    }).join("")}</tr>`;
  };
  const head = area.r1 === 0 ? Math.min(sheet.freeze?.r || 0, area.r2) : 0;
  const rows = [];
  for (let r = area.r1 + head; r <= area.r2; r += 1) rows.push(row(r));
  const drawn = sheet.objects.filter((item) => overlaps({ r1: item.y, c1: item.x, r2: item.y + item.h, c2: item.x + item.w }, { r1: box.top, c1: box.left, r2: box.top + box.height, c2: box.left + box.width }))
    .map((item) => `<div style="position:absolute;left:${item.x - box.left}px;top:${item.y - box.top}px;width:${item.w}px;height:${item.h}px">${item.kind === "image" ? `<img src="${esc(item.data.src)}" alt="${esc(item.data.alt)}" style="width:100%;height:100%">` : objectSvg(item, calc, index).replace("<svg ", '<svg style="width:100%;height:100%" ')}</div>`).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><style>@page{size:A4 ${page.name};margin:14mm 10mm;@bottom-right{content:counter(page) " / " counter(pages);font:8pt Arial;color:#6b7280}@bottom-left{content:"${css(title)} – ${css(sheet.name)}";font:8pt Arial;color:#6b7280}}*{box-sizing:border-box}body{margin:0;font-family:${FONT};color:#1f2430;-webkit-print-color-adjust:exact;print-color-adjust:exact}.page{position:relative;zoom:${scale.toFixed(4)};width:${box.width}px}table{border-collapse:collapse;table-layout:fixed;width:${box.width}px}td{padding:2px 4px;overflow:hidden;white-space:nowrap}tr{break-inside:avoid}</style></head><body><div class="page"><table><colgroup>${cols.map((c) => `<col style="width:${geo.x[c + 1] - geo.x[c]}px">`).join("")}</colgroup>${head ? `<thead>${Array.from({ length: head }, (_, i) => row(i)).join("")}</thead>` : ""}<tbody>${rows.join("")}</tbody></table>${drawn}</div></body></html>`;
}
export async function printSheet(...args) {
  const frame = document.createElement("iframe");
  frame.title = "Print";
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0";
  await new Promise((resolve) => { frame.onload = resolve; frame.srcdoc = sheetHtml(...args); document.body.appendChild(frame); });
  frame.contentWindow.focus();
  frame.contentWindow.print();
  setTimeout(() => frame.remove(), 120000);
}
