// How a sheet falls on paper: size, margins, scale, and where each page ends.
export const PAPERS = [["A4", "A4", 210, 297], ["A3", "A3", 297, 420], ["A5", "A5", 148, 210], ["Letter", "US Letter", 215.9, 279.4], ["Legal", "US Legal", 215.9, 355.6], ["Tabloid", "Tabloid", 279.4, 431.8]];
export const MARGINS = { normal: ["Normal", [19, 18, 19, 18]], narrow: ["Narrow", [10, 8, 10, 8]], wide: ["Wide", [25, 25, 25, 25]] };
const PX = 96 / 25.4;

export function pageOf(print = {}) {
  const [, , w, h] = PAPERS.find(([id]) => id === print.size) || PAPERS[0];
  const margins = Array.isArray(print.margins) ? print.margins : (MARGINS[print.margins] || MARGINS.normal)[1];
  const [pw, ph] = print.portrait ? [w, h] : [h, w];
  return { pw, ph, margins, w: (pw - margins[1] - margins[3]) * PX, h: (ph - margins[0] - margins[2]) * PX };
}

export function printArea(sheet, calc, index, geo) {
  if (sheet.print?.area) return { ...sheet.print.area };
  const used = calc.extent(index);
  const area = { r1: 0, c1: 0, r2: Math.max(0, used.rows - 1), c2: Math.max(0, used.cols - 1) };
  sheet.objects.forEach((item) => {
    while (area.c2 < sheet.cols - 1 && geo.x[area.c2 + 1] < (item.x + item.w) * geo.zoom) area.c2 += 1;
    while (area.r2 < sheet.rows - 1 && geo.y[area.r2 + 1] < (item.y + item.h) * geo.zoom) area.r2 += 1;
  });
  return area;
}

// Splits an area into pages. Fit is { w, h } in pages, 0 for "as many as needed";
// without it the sheet prints at its own scale.
export function paginate(sheet, geo, area) {
  const { print = {}, breaks = {} } = sheet;
  const page = pageOf(print);
  const k = 1 / geo.zoom;
  const wide = (geo.x[area.c2 + 1] - geo.x[area.c1]) * k;
  const high = (geo.y[area.r2 + 1] - geo.y[area.r1]) * k;
  const fit = print.scale ? null : { w: 1, h: 0, ...print.fit };
  const scale = fit ? Math.min(1, fit.w ? (page.w * fit.w) / Math.max(1, wide) : 1, fit.h ? (page.h * fit.h) / Math.max(1, high) : 1) : print.scale / 100;
  const titles = print.titles?.rows ? (geo.y[print.titles.rows[1] + 1] - geo.y[print.titles.rows[0]]) * k : 0;
  const cut = (edges, from, to, room, hand = []) => {
    const out = [[from]];
    let start = edges[from];
    for (let i = from; i <= to; i += 1) {
      const over = (edges[i + 1] - start) * k * scale > (out.length > 1 && edges === geo.y ? room - titles * scale : room) + 0.5;
      if (i > out[out.length - 1][0] && (over || hand.includes(i))) { out[out.length - 1].push(i - 1); out.push([i]); start = edges[i]; }
    }
    out[out.length - 1].push(to);
    return out;
  };
  return { scale, page, rows: cut(geo.y, area.r1, area.r2, page.h, breaks.rows), cols: cut(geo.x, area.c1, area.c2, page.w, breaks.cols) };
}

const quote = (text) => `"${String(text).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/[\r\n<]+/g, " ")}"`;
// Header text with codes, as the CSS a printed page understands.
export function marginText(text, { title, sheet, now = new Date() }) {
  const words = { page: "counter(page)", pages: "counter(pages)", date: quote(now.toLocaleDateString("en-GB")), time: quote(now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })), file: quote(title), tab: quote(sheet) };
  return String(text || "").split(/(&\[\w+\])/).filter(Boolean).map((part) => { const code = /^&\[(\w+)\]$/.exec(part)?.[1].toLowerCase(); return code && words[code] ? words[code] : quote(part); }).join(" ") || '""';
}
