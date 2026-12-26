// Getting a workbook in and out: Excel, CSV and the printed page.
import { readTable, ruleStyles, writeTable } from "./data.js";
import { boxOf, layout, FONT, sizeOf } from "./geometry.js";
import { blankSheet, freeName, mergeAt, normalizeSheetDoc, renameSheet, setCells, typed } from "./model.js";
import { objectPng, objectSvg, readPicture } from "./objects.js";
import { marginText, paginate, printArea } from "./pages.js";
import { colName, overlaps, refOf, sameName } from "./refs.js";
import { sparkSvg, sparkValues } from "./sparkline.js";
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

// One block of paper after another, each holding exactly the rows and columns
// that fit it, so what prints is what Page Break Preview shows.
export function sheetHtml(calc, index, { title, heights, area: chosen, single }) {
  const sheet = calc.sheets[index].sheet;
  const { print = {} } = sheet;
  const geo = layout(sheet, heights, 1);
  const area = chosen || printArea(sheet, calc, index, geo);
  area.r2 = Math.min(area.r2, area.r1 + 4999, sheet.rows - 1);
  const { scale, page, ...cut } = paginate(sheet, geo, area);
  // On screen the sheet is one long page; on paper it is cut to fit.
  const [rows, cols] = single ? [[[area.r1, area.r2]], [[area.c1, area.c2]]] : [cut.rows, cut.cols];
  const look = ruleStyles(calc, index);
  const line = print.lines ? "border:1px solid #c4c4c4;" : "";
  const heads = print.heads ? 'background:#f1f1f1;border:1px solid #c4c4c4;text-align:center;font-size:9px;color:#444' : "";
  const spread = (from, to, edges) => { const out = []; for (let i = from; i <= to; i += 1) if (edges[i + 1] > edges[i]) out.push(i); return out; };
  const row = (r, list) => {
    const high = geo.y[r + 1] - geo.y[r];
    if (!high) return "";
    return `<tr style="height:${high}px">${heads ? `<td style="${heads}">${r + 1}</td>` : ""}${list.map((c) => {
      const merged = mergeAt(sheet, r, c);
      if (merged && (merged.r1 !== r || (merged.c1 !== c && c !== list[0]))) return "";
      const s = { ...sheet.cells[refOf(r, c)]?.s, ...look(r, c) };
      const value = calc.read(index, r, c);
      const { text, colour } = calc.show(index, r, c);
      const spark = sheet.cells[refOf(r, c)]?.sp;
      const side = s.align || (typeof value === "number" ? "right" : sheet.rtl || s.dir === "rtl" ? "right" : "left");
      const free = !s.wrap && typeof value === "string" && calc.read(index, r, c + 1) === null;
      const style = `${line}${[["top", s.bt], ["bottom", s.bb], ["left", s.bl], ["right", s.br]].map(([edge, at]) => (at ? `border-${edge}:${css(at)};` : "")).join("")}text-align:${css(side)};vertical-align:${css(s.va || "bottom")};${s.bg ? `background:${css(s.bg)};` : ""}${s.color || colour ? `color:${css(s.color || colour)};` : ""}${s.b ? "font-weight:700;" : ""}${s.i ? "font-style:italic;" : ""}${s.u || s.st ? `text-decoration:${s.u ? "underline " : ""}${s.st ? "line-through" : ""};` : ""}font-size:${sizeOf(s).toFixed(1)}px;${s.font ? `font-family:'${css(s.font)}',${FONT};` : ""}${free ? "overflow:visible;" : ""}${s.dir ? `direction:${css(s.dir)};` : ""}${s.wrap || text.includes("\n") ? "white-space:pre-wrap;overflow-wrap:anywhere;" : ""}`;
      const span = merged ? ` colspan="${list.filter((at) => at >= merged.c1 && at <= merged.c2).length}" rowspan="${merged.r2 - merged.r1 + 1}"` : "";
      const words = sheet.zeros === false && value === 0 ? "" : esc(text);
      const drawn = spark ? sparkSvg(sparkValues(calc, index, spark.source), spark, geo.x[c + 1] - geo.x[c] - 8, high - 4) : "";
      return `<td${span} style="${style}">${s.icon ? `<span style="color:${css(s.iconColor)}">${s.icon}</span> ` : ""}${s.pos ? `<${s.pos}>${words}</${s.pos}>` : words}${drawn}</td>`;
    }).join("")}</tr>`;
  };
  const picture = (item) => (item.kind === "image" ? `<img src="${esc(item.data.src)}" alt="${esc(item.data.alt)}" style="width:100%;height:100%">` : objectSvg(item, calc, index).replace("<svg ", '<svg style="width:100%;height:100%" '));
  const titles = print.titles?.rows || (sheet.freeze?.r && area.r1 === 0 && !chosen ? [0, sheet.freeze.r - 1] : null);
  const sides = heads ? 34 : 0;
  const pages = cols.flatMap(([c1, c2]) => rows.map(([r1, r2]) => {
    const mine = spread(c1, c2, geo.x);
    const side = print.titles?.cols && c1 > print.titles.cols[1] ? spread(...print.titles.cols, geo.x) : [];
    const list = [...side, ...mine];
    const top = titles && r1 > titles[1] ? Array.from({ length: titles[1] - titles[0] + 1 }, (_, i) => row(titles[0] + i, list)).join("") : "";
    const [down, across] = [top ? geo.y[titles[1] + 1] - geo.y[titles[0]] : 0, side.reduce((sum, c) => sum + geo.x[c + 1] - geo.x[c], 0) + sides];
    const box = boxOf(geo, { r1, c1, r2, c2 });
    const body = Array.from({ length: r2 - r1 + 1 }, (_, i) => row(r1 + i, list)).join("");
    const drawn = sheet.objects.filter((item) => item.kind !== "slicer" && overlaps({ r1: item.y, c1: item.x, r2: item.y + item.h, c2: item.x + item.w }, { r1: box.top, c1: box.left, r2: box.top + box.height, c2: box.left + box.width }))
      .map((item) => `<div style="position:absolute;left:${item.x - box.left}px;top:${item.y - box.top}px;width:${item.w}px;height:${item.h}px">${picture(item)}</div>`).join("");
    const headRow = heads ? `<tr style="height:18px"><td style="${heads}"></td>${list.map((c) => `<td style="${heads}">${colName(c)}</td>`).join("")}</tr>` : "";
    return `<section style="zoom:${scale.toFixed(4)};width:${box.width + across}px;height:${box.height + down + (heads ? 18 : 0)}px"><table dir="${sheet.rtl ? "rtl" : "ltr"}" style="width:${box.width + across}px"><colgroup>${heads ? `<col style="width:${sides}px">` : ""}${list.map((c) => `<col style="width:${geo.x[c + 1] - geo.x[c]}px">`).join("")}</colgroup>${headRow}${top}${body}</table>${drawn ? `<div style="position:absolute;overflow:hidden;left:${across}px;top:${down + (heads ? 18 : 0)}px;width:${box.width}px;height:${box.height}px">${drawn}</div>` : ""}</section>`;
  }));
  const [t, r, b, l] = page.margins;
  const box = (at, text) => (text ? `@${at}{content:${marginText(text, { title, sheet: sheet.name })};font:8pt Calibri,Arial;color:#444}` : "");
  const foot = print.footer || (print.header ? {} : { l: "&[File] - &[Tab]", r: "&[Page] / &[Pages]" });
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><style>@page{size:${page.pw}mm ${page.ph}mm;margin:${t}mm ${r}mm ${b}mm ${l}mm;${box("top-left", print.header?.l)}${box("top-center", print.header?.c)}${box("top-right", print.header?.r)}${box("bottom-left", foot.l)}${box("bottom-center", foot.c)}${box("bottom-right", foot.r)}}*{box-sizing:border-box}body{margin:0;font-family:${FONT};color:#1f2430;-webkit-print-color-adjust:exact;print-color-adjust:exact}section{position:relative;overflow:hidden;break-after:page}section:last-child{break-after:auto}table{border-collapse:collapse;table-layout:fixed}td{padding:0 3px;overflow:hidden;white-space:nowrap;line-height:1.2}sub,sup{font-size:.7em}td{position:relative}td>svg{position:absolute;left:4px;top:2px}</style></head><body>${pages.join("")}</body></html>`;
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
