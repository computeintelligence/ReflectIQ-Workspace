// Reads an Excel file into a workbook: values, formulas, looks, sizes, merged
// and frozen cells, rules, checks, notes, links, pictures and simple charts.
import { SCALES } from "./data.js";
import { colOf, newId, normalizeSheetDoc } from "./model.js";
import { MAX_COLS, MAX_ROWS, inside, parseArea, parseRef, refOf, refText, shiftFormula, tokenize } from "./refs.js";

const LIMIT = 200 * 1024 * 1024;

async function unzip(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error("not a zip");
  const files = new Map();
  let at = view.getUint32(end + 16, true);
  for (let i = view.getUint16(end + 10, true); i > 0; i -= 1) {
    const [method, packed, size, nameLen, extra, note, start] = [view.getUint16(at + 10, true), view.getUint32(at + 20, true), view.getUint32(at + 24, true), view.getUint16(at + 28, true), view.getUint16(at + 30, true), view.getUint16(at + 32, true), view.getUint32(at + 42, true)];
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLen)).replace(/^\//, "");
    files.set(name, { method, packed, size, start });
    at += 46 + nameLen + extra + note;
  }
  const load = async (name) => {
    const file = files.get(name);
    if (!file) return null;
    if (file.size > LIMIT) throw new Error("too big");
    const from = file.start + 30 + view.getUint16(file.start + 26, true) + view.getUint16(file.start + 28, true);
    const data = bytes.subarray(from, from + file.packed);
    if (!file.method) return data;
    return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
  };
  return { load, names: [...files.keys()] };
}

/* ---------- a small XML reader ---------- */

const plain = (text) => (text.includes("&") ? text.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (all, code) => (code[0] === "#" ? String.fromCodePoint(code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : Number(code.slice(1))) : { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[code] ?? all)) : text);
export function readXml(source) {
  const root = { tag: "", at: {}, kids: [], text: "" };
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<\?[\s\S]*?\?>|<!(?!\[|--)[^>]*>|<\/[^>]+>|<([^\s/>]+)((?:\s+[^\s=]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
  let m;
  while ((m = re.exec(source))) {
    const top = stack[stack.length - 1];
    if (m[1] !== undefined) top.text += m[1];
    else if (m[2]) {
      const node = { tag: m[2].replace(/^.*:/, ""), at: {}, kids: [], text: "" };
      if (m[3]) for (const [, name, a, b] of m[3].matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) node.at[name.replace(/^(?!xml)[^:]*:/, "")] = plain(a ?? b);
      top.kids.push(node);
      if (!m[4]) stack.push(node);
    } else if (m[5] !== undefined) top.text += plain(m[5]);
    else if (m[0].startsWith("</") && stack.length > 1) stack.pop();
  }
  return root;
}
const kid = (node, ...path) => path.reduce((now, tag) => now?.kids.find((item) => item.tag === tag), node);
const kids = (node, tag) => node?.kids.filter((item) => item.tag === tag) || [];
const deep = (node, tag, out = []) => { node?.kids.forEach((item) => { if (item.tag === tag) out.push(item); deep(item, tag, out); }); return out; };
const on = (value) => value === "1" || value === "true";

/* ---------- looks ---------- */

const BUILT_IN = { 1: "0", 2: "0.00", 3: "#,##0", 4: "#,##0.00", 5: "$#,##0", 6: "$#,##0", 7: "$#,##0.00", 8: "$#,##0.00", 9: "0%", 10: "0.00%", 11: "0.00E+00", 12: "# ?/?", 13: "# ??/??", 14: "date", 15: "d-mmm-yy", 16: "d-mmm", 17: "mmm-yy", 18: "h:mm AM/PM", 19: "h:mm:ss AM/PM", 20: "h:mm", 21: "h:mm:ss", 22: "datetime", 37: "#,##0_);(#,##0)", 38: "#,##0_);[Red](#,##0)", 39: "#,##0.00_);(#,##0.00)", 40: "#,##0.00_);[Red](#,##0.00)", 45: "mm:ss", 46: "[h]:mm:ss", 47: "mm:ss", 48: "0.0E+0", 49: "@" };
const INDEXED = ["#000000", "#ffffff", "#ff0000", "#00ff00", "#0000ff", "#ffff00", "#ff00ff", "#00ffff", "#000000", "#ffffff", "#ff0000", "#00ff00", "#0000ff", "#ffff00", "#ff00ff", "#00ffff", "#800000", "#008000", "#000080", "#808000", "#800080", "#008080", "#c0c0c0", "#808080"];
const BORDER = { thin: "1px solid", hair: "1px dotted", dotted: "1px dotted", dashed: "1px dashed", dashDot: "1px dashed", medium: "2px solid", mediumDashed: "2px dashed", thick: "3px solid", double: "3px double" };

function colourReader(theme) {
  const scheme = kid(readXml(theme || ""), "theme", "themeElements", "clrScheme");
  const all = (scheme?.kids || []).map((node) => { const c = node.kids[0]; return `#${(c?.at.lastClr || c?.at.val || "000000").toLowerCase()}`; });
  // The file numbers light and dark the other way round from how it lists them.
  const [dk1 = "#000000", lt1 = "#ffffff", dk2 = "#1f2937", lt2 = "#f3f4f6", ...rest] = all;
  const list = [lt1, dk1, lt2, dk2, ...rest];
  return (node) => {
    if (!node) return undefined;
    let hex;
    if (node.at.rgb) hex = `#${node.at.rgb.slice(-6).toLowerCase()}`;
    else if (node.at.theme !== undefined) hex = list[Number(node.at.theme)];
    else if (node.at.indexed !== undefined) hex = INDEXED[Number(node.at.indexed)];
    if (!hex || !/^#[0-9a-f]{6}$/.test(hex)) return undefined;
    const tint = Number(node.at.tint) || 0;
    return tint ? `#${[1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16); return Math.round(tint < 0 ? c * (1 + tint) : c + (255 - c) * tint).toString(16).padStart(2, "0"); }).join("")}` : hex;
  };
}

function readStyles(source, colour) {
  const root = kid(readXml(source || ""), "styleSheet");
  const codes = { ...BUILT_IN };
  kids(kid(root, "numFmts"), "numFmt").forEach((node) => { codes[node.at.numFmtId] = node.at.formatCode; });
  const flag = (node, tag) => { const found = kid(node, tag); return found && found.at.val !== "0" && found.at.val !== "false" && found.at.val !== "none" ? true : undefined; };
  const font = (node) => ({ b: flag(node, "b"), i: flag(node, "i"), u: flag(node, "u"), st: flag(node, "strike"), pos: { superscript: "sup", subscript: "sub" }[kid(node, "vertAlign")?.at.val], size: Number(kid(node, "sz")?.at.val) || undefined, font: kid(node, "name")?.at.val, color: colour(kid(node, "color")) });
  const fonts = kids(kid(root, "fonts"), "font").map(font);
  const fill = (node, dxf) => { const p = kid(node, "patternFill"); return !p || (p.at.patternType === "none" || (!p.at.patternType && !dxf)) ? undefined : p.at.patternType === "gray125" ? undefined : colour(kid(p, dxf ? "bgColor" : "fgColor")) || colour(kid(p, "fgColor")); };
  const fills = kids(kid(root, "fills"), "fill").map((node) => fill(node));
  const line = (node) => (node?.at.style && BORDER[node.at.style] ? `${BORDER[node.at.style]} ${colour(kid(node, "color")) || "#000000"}` : undefined);
  const borders = kids(kid(root, "borders"), "border").map((node) => ({ bl: line(kid(node, "left")), br: line(kid(node, "right")), bt: line(kid(node, "top")), bb: line(kid(node, "bottom")) }));
  const base = fonts[0] || {};
  const clean = (s) => { const out = Object.fromEntries(Object.entries(s).filter(([, v]) => v !== undefined && v !== false && v !== "")); return Object.keys(out).length ? out : undefined; };
  const list = kids(kid(root, "cellXfs"), "xf").map((xf) => {
    const f = fonts[Number(xf.at.fontId)] || {};
    const a = kid(xf, "alignment")?.at || {};
    const code = codes[xf.at.numFmtId];
    const turn = Number(a.textRotation) || 0;
    return clean({
      ...f, size: f.size === base.size ? undefined : f.size, font: f.font === base.font ? undefined : f.font, color: f.color === base.color || f.color === "#000000" ? undefined : f.color,
      bg: fills[Number(xf.at.fillId)], ...(borders[Number(xf.at.borderId)] || {}),
      align: ["left", "center", "right", "justify"].includes(a.horizontal) ? a.horizontal : a.horizontal === "centerContinuous" ? "center" : undefined, va: { top: "top", center: "middle" }[a.vertical], wrap: on(a.wrapText) || undefined, indent: Number(a.indent) || undefined, rot: turn > 90 && turn <= 180 ? 90 - turn : turn && turn <= 90 ? turn : undefined,
      format: code && code !== "General" ? code : undefined, open: kid(xf, "protection")?.at.locked === "0" || undefined, hide: on(kid(xf, "protection")?.at.hidden) || undefined, dir: { 1: "ltr", 2: "rtl" }[a.readingOrder],
    });
  });
  const looks = kids(kid(root, "dxfs"), "dxf").map((node) => ({ ...font(kid(node, "font")), bg: fill(kid(node, "fill"), true) }));
  return { list, looks };
}

const nearest = (look = {}) => { const hex = look.bg || look.color; if (!hex) return look.b ? "bold" : "amber"; const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); if (r > b && g > b && Math.abs(r - g) < 40) return "amber"; if (g > r && g >= b) return "green"; if (b > r && b > g) return r > g ? "violet" : "blue"; return "red"; };

// Drops the prefixes Excel hides from people, and links into other files.
function tidyFormula(text) {
  let formula = text.replace(/_xlfn\.|_xlws\.|_xlpm\./g, "").replace(/ANCHORARRAY\(([^()]+)\)/g, "$1#");
  if (/\[\d+\]/.test(formula)) return null;
  formula = `=${formula.replace(/(^|[^\w.])@(?=[A-Za-z$'])/g, "$1")}`;
  return tokenize(formula.slice(1)) ? formula : null;
}

export async function readXlsx(input, { image } = {}) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new Error("This file is password-protected or in the old .xls format. Save it as .xlsx without a password and try again.");
  let zip;
  try { zip = await unzip(bytes); } catch { throw new Error("That file isn't an Excel workbook, or it is damaged."); }
  const text = async (name) => { const data = await zip.load(name); return data ? new TextDecoder().decode(data) : ""; };
  const relsOf = async (name) => { const cut = name.lastIndexOf("/"); const source = await text(`${name.slice(0, cut)}/_rels/${name.slice(cut + 1)}.rels`); const base = name.slice(0, cut); return Object.fromEntries(kids(kid(readXml(source), "Relationships"), "Relationship").map(({ at }) => [at.Id, { type: at.Type.split("/").pop(), url: at.Target, path: at.TargetMode === "External" ? null : at.Target[0] === "/" ? at.Target.slice(1) : `${base}/${at.Target}`.split("/").reduce((out, part) => (part === ".." ? out.slice(0, -1) : [...out, part]), []).join("/") }])); };
  const book = kid(readXml(await text("xl/workbook.xml")), "workbook");
  if (!book) throw new Error("That file isn't an Excel workbook, or it is damaged.");
  const bookRels = await relsOf("xl/workbook.xml");
  const find = (type) => Object.values(bookRels).find((item) => item.type === type)?.path;
  const colour = colourReader(await text(find("theme") || ""));
  const { list: styles, looks } = readStyles(await text(find("styles") || "xl/styles.xml"), colour);
  const rich = (node) => (kids(node, "r").length ? kids(node, "r").map((run) => kid(run, "t")?.text || "").join("") : kid(node, "t")?.text || "");
  const strings = kids(kid(readXml(await text(find("sharedStrings") || "xl/sharedStrings.xml")), "sst"), "si").map(rich);
  const since1904 = on(kid(book, "workbookPr")?.at.date1904) ? 1462 : 0;
  const lost = new Set();
  const sheets = [];

  for (const entry of kids(kid(book, "sheets"), "sheet")) {
    const rel = bookRels[entry.at.id];
    if (!rel?.path || rel.type !== "worksheet") { lost.add("chart and macro sheets"); continue; }
    const root = kid(readXml(await text(rel.path)), "worksheet");
    const own = await relsOf(rel.path);
    const cells = {};
    const sheet = { id: newId("s"), name: entry.at.name, rows: 100, cols: 26, cells, merges: [], rules: [], checks: [], objects: [], colW: {}, rowH: {}, hiddenRows: {}, hiddenCols: {}, ...(entry.at.state && entry.at.state !== "visible" ? { hidden: true } : {}) };
    let [maxR, maxC, next] = [0, 0, 0];
    const shared = {};
    const arrays = [];
    kids(kid(root, "sheetData"), "row").forEach((row) => {
      const r = row.at.r ? Number(row.at.r) - 1 : next;
      next = r + 1;
      if (r >= MAX_ROWS) { lost.add(`rows past ${MAX_ROWS.toLocaleString("en-US")}`); return; }
      if (on(row.at.customHeight) && row.at.ht) sheet.rowH[r] = Math.round(Number(row.at.ht) / 0.75);
      if (on(row.at.hidden)) sheet.hiddenRows[r] = 1;
      let col = 0;
      kids(row, "c").forEach((node) => {
        const at = node.at.r ? parseRef(node.at.r) : { row: r, col };
        if (!at) return;
        col = at.col + 1;
        if (at.col >= MAX_COLS) { lost.add("columns past ZZ"); return; }
        const s = styles[Number(node.at.s) || 0];
        const raw = kid(node, "v")?.text;
        const f = kid(node, "f");
        let v;
        const type = node.at.t;
        if (type === "s") v = strings[Number(raw)] ?? "";
        else if (type === "inlineStr") v = rich(kid(node, "is"));
        else if (type === "b") v = raw === "1";
        else if (type === "str" || type === "e" || type === "d") v = raw;
        else if (raw !== undefined && raw !== "") { v = Number(raw); if (since1904 && /[dy]/i.test(s?.format || "")) v += since1904; }
        if (typeof v === "string" && /^[=']/.test(v)) v = `'${v}`;
        if (f && !arrays.some((area) => inside(area, at.row, at.col))) {
          let formula = null;
          if (f.at.t === "shared" && !f.text) { const from = shared[f.at.si]; formula = from ? shiftFormula(from.formula, at.row - from.row, at.col - from.col) : null; }
          else if (f.text) {
            formula = tidyFormula(f.text);
            if (f.at.t === "shared" && formula) shared[f.at.si] = { formula, ...at };
            if (f.at.t === "array" && f.at.ref) { const area = parseArea(f.at.ref); if (area) arrays.push(area); }
          }
          if (formula) v = formula; else lost.add("formulas that read other files (their last values were kept)");
        } else if (arrays.some((area) => inside(area, at.row, at.col))) v = undefined;
        if (v === undefined && !s) return;
        cells[refOf(at.row, at.col)] = { ...(v === undefined || v === "" ? {} : { v }), ...(s ? { s } : {}) };
        maxR = Math.max(maxR, at.row);
        maxC = Math.max(maxC, at.col);
      });
    });
    sheet.rows = Math.min(MAX_ROWS, Math.max(100, maxR + 20));
    sheet.cols = Math.min(MAX_COLS, Math.max(26, maxC + 4));
    const base = Number(kid(root, "sheetFormatPr")?.at.defaultColWidth) || 0;
    kids(kid(root, "cols"), "col").forEach(({ at }) => { for (let c = Number(at.min) - 1; c < Math.min(Number(at.max), sheet.cols); c += 1) { if (at.width && Number(at.width) !== base) sheet.colW[c] = Math.max(16, Math.round(Number(at.width) * 7 + 5)); if (on(at.hidden)) sheet.hiddenCols[c] = 1; } });
    const view = kid(root, "sheetViews", "sheetView");
    if (view?.at.showGridLines === "0") sheet.gridlines = false;
    if (on(view?.at.rightToLeft)) sheet.rtl = true;
    if (view?.at.showZeros === "0") sheet.zeros = false;
    const setup = kid(root, "pageSetup")?.at;
    if (setup) sheet.print = { portrait: setup.orientation === "portrait", size: { 1: "Letter", 3: "Tabloid", 5: "Legal", 8: "A3", 11: "A5" }[setup.paperSize] || "A4", ...(on(kid(root, "sheetPr", "pageSetUpPr")?.at.fitToPage) ? { fit: { w: Number(setup.fitToWidth ?? 1), h: Number(setup.fitToHeight ?? 1) } } : { scale: Number(setup.scale) || 100 }), lines: on(kid(root, "printOptions")?.at.gridLines), heads: on(kid(root, "printOptions")?.at.headings) };
    const cuts = (tag) => kids(kid(root, tag), "brk").map((node) => Number(node.at.id)).filter((line) => line > 0);
    if (cuts("rowBreaks").length || cuts("colBreaks").length) sheet.breaks = { rows: cuts("rowBreaks"), cols: cuts("colBreaks") };
    const outline = (levels) => { const out = []; for (let level = 1; level <= 7; level += 1) { let a = -1; const last = Math.max(-1, ...levels.keys()) + 1; for (let i = 0; i <= last; i += 1) { const inIt = (levels.get(i) || 0) >= level; if (inIt && a < 0) a = i; if (!inIt && a >= 0) { if (!out.some((group) => group.a === a && group.b === i - 1)) out.push({ a, b: i - 1, ...((levels.hidden?.[a]) ? { shut: true } : {}) }); a = -1; } } } return out; };
    const [byRow, byCol] = [new Map(), new Map()];
    kids(kid(root, "sheetData"), "row").forEach((node) => { if (Number(node.at.outlineLevel)) byRow.set(Number(node.at.r) - 1, Number(node.at.outlineLevel)); });
    kids(kid(root, "cols"), "col").forEach(({ at }) => { if (Number(at.outlineLevel)) for (let c = Number(at.min) - 1; c < Math.min(Number(at.max), sheet.cols); c += 1) byCol.set(c, Number(at.outlineLevel)); });
    byRow.hidden = sheet.hiddenRows; byCol.hidden = sheet.hiddenCols;
    if (byRow.size || byCol.size) sheet.outline = { row: outline(byRow), col: outline(byCol) };
    const pane = kid(view, "pane");
    if (pane && /frozen/i.test(pane.at.state || "")) sheet.freeze = { r: Number(pane.at.ySplit) || 0, c: Number(pane.at.xSplit) || 0 };
    const tab = colour(kid(root, "sheetPr", "tabColor"));
    if (tab) sheet.tab = tab;
    if (on(kid(root, "sheetProtection")?.at.sheet)) sheet.locked = true;
    sheet.merges = kids(kid(root, "mergeCells"), "mergeCell").map((node) => parseArea(node.at.ref)).filter(Boolean);
    const filter = parseArea(kid(root, "autoFilter")?.at.ref);
    if (filter) sheet.filter = { area: filter, cols: {} };
    kids(kid(root, "hyperlinks"), "hyperlink").forEach(({ at }) => { const key = String(at.ref).split(":")[0]; const url = own[at.id]?.url || (at.location ? `#${at.location}` : ""); if (/^(https?:|mailto:|#)/i.test(url)) cells[key] = { ...cells[key], l: url }; });

    const areas = (node) => String(node.at.sqref || "").split(" ").map(parseArea).filter(Boolean);
    kids(root, "conditionalFormatting").forEach((node) => kids(node, "cfRule").forEach((rule) => {
      const [a, b] = kids(rule, "formula").map((item) => item.text);
      const value = (t) => (t === undefined ? "" : /^-?[\d.]+$/.test(t) ? t : /^"[^"]*"$/.test(t) ? t.slice(1, -1) : `=${t}`);
      const look = nearest(looks[Number(rule.at.dxfId)]);
      const kind = { cellIs: { greaterThan: "gt", lessThan: "lt", equal: "eq", between: "between" }[rule.at.operator], containsText: "contains", duplicateValues: "duplicate", uniqueValues: "unique", top10: on(rule.at.bottom) ? "bottom" : "top", aboveAverage: rule.at.aboveAverage === "0" ? "below" : "above", containsBlanks: "blank", containsErrors: "error", expression: "formula", dataBar: "bar", colorScale: "scale", iconSet: "icons" }[rule.at.type];
      const formula = kind === "formula" ? tidyFormula(a || "") : null;
      if (!kind || (kind === "formula" && !formula)) { lost.add("some colouring rules"); return; }
      const scale = kind === "scale" ? kids(kid(rule, "colorScale"), "color").map(colour) : [];
      areas(node).forEach((area) => sheet.rules.push({ id: newId("r"), area, type: kind, look, order: Number(rule.at.priority) || 0, ...(kind === "contains" ? { a: rule.at.text } : kind === "top" || kind === "bottom" ? { a: rule.at.rank || "10" } : kind === "formula" ? { formula } : { a: value(a), b: value(b) }), ...(kind === "bar" ? { color: colour(kid(rule, "dataBar", "color")) } : {}), ...(kind === "scale" ? { scale: scale.length > 2 && nearest({ bg: scale[0] }) === "green" ? SCALES[1].id : scale.length > 2 ? SCALES[0].id : SCALES[2].id } : {}), ...(kind === "icons" ? { icons: "arrows" } : {}) }));
    }));
    sheet.rules.sort((a, b) => b.order - a.order);
    kids(kid(root, "dataValidations"), "dataValidation").forEach((node) => {
      const [a, b] = [kid(node, "formula1")?.text, kid(node, "formula2")?.text];
      const type = { list: "list", decimal: "number", whole: "whole", date: "date", textLength: "length", custom: "formula" }[node.at.type];
      if (!type || a === undefined) return;
      const op = { greaterThanOrEqual: "ge", greaterThan: "ge", lessThanOrEqual: "le", lessThan: "le", equal: "eq", notEqual: "ne" }[node.at.operator] || "between";
      const literal = /^"([\s\S]*)"$/.exec(a);
      areas(node).forEach((area) => sheet.checks.push({ id: newId("c"), area, type, ...(node.at.error ? { message: node.at.error } : {}), ...(node.at.errorStyle && node.at.errorStyle !== "stop" ? { warn: true } : {}), ...(type === "list" ? (literal ? { list: literal[1].split(",").map((item) => item.trim()) } : { source: `=${a}` }) : type === "formula" ? { formula: tidyFormula(a) || "=TRUE" } : { op, a, b }) }));
    });
    const notes = Object.values(own).find((item) => item.type === "comments")?.path;
    if (notes) kids(kid(readXml(await text(notes)), "comments", "commentList"), "comment").forEach((node) => { cells[node.at.ref] = { ...cells[node.at.ref], n: rich(kid(node, "text")) }; });

    const drawing = Object.values(own).find((item) => item.type === "drawing")?.path;
    if (drawing) {
      const parts = await relsOf(drawing);
      const left = (c) => { let x = 0; for (let i = 0; i < c; i += 1) x += sheet.hiddenCols[i] ? 0 : sheet.colW[i] || colOf(sheet); return x; };
      const top = (r) => { let y = 0; for (let i = 0; i < r; i += 1) y += sheet.hiddenRows[i] ? 0 : sheet.rowH[i] || 24; return y; };
      const spot = (node) => [left(Number(kid(node, "col")?.text) || 0) + (Number(kid(node, "colOff")?.text) || 0) / 9525, top(Number(kid(node, "row")?.text) || 0) + (Number(kid(node, "rowOff")?.text) || 0) / 9525];
      for (const anchor of kid(readXml(await text(drawing)), "wsDr")?.kids || []) {
        const [x, y] = kid(anchor, "from") ? spot(kid(anchor, "from")) : [Number(kid(anchor, "pos")?.at.x) / 9525 || 0, Number(kid(anchor, "pos")?.at.y) / 9525 || 0];
        const ext = kid(anchor, "ext");
        const far = kid(anchor, "to") ? spot(kid(anchor, "to")) : null;
        const [w, h] = far ? [far[0] - x, far[1] - y] : [Number(ext?.at.cx) / 9525 || 420, Number(ext?.at.cy) / 9525 || 260];
        const place = { id: newId("o"), x: Math.round(x), y: Math.round(y), w: Math.max(40, Math.round(w)), h: Math.max(30, Math.round(h)) };
        const blip = deep(anchor, "blip")[0];
        const chart = deep(anchor, "chart")[0];
        if (blip && parts[blip.at.embed]?.path && image) {
          const { path } = parts[blip.at.embed];
          const src = await image(await zip.load(path), path);
          if (src) sheet.objects.push({ ...place, kind: "image", data: { src, alt: deep(anchor, "cNvPr")[0]?.at.descr || "" } }); else lost.add("some pictures");
        } else if (chart && parts[chart.at.id]?.path) {
          const data = readChart(readXml(await text(parts[chart.at.id].path)));
          if (data) sheet.objects.push({ ...place, kind: "chart", data }); else lost.add("some charts");
        } else lost.add("shapes and drawings");
      }
    }
    sheets.push(sheet);
  }
  if (!sheets.length) throw new Error("There are no sheets in that workbook.");
  const names = {};
  kids(kid(book, "definedNames"), "definedName").forEach((node) => { if (!node.at.name.startsWith("_xlnm") && !on(node.at.hidden) && tokenize(node.text)?.[0]?.t === "ref") names[node.at.name] = node.text; });
  if (zip.names.some((name) => /vbaProject/i.test(name))) lost.add("macros");
  if (zip.names.some((name) => /pivotTables\//i.test(name))) lost.add("live pivot tables (their cells were kept)");
  const active = Number(kid(book, "bookViews", "workbookView")?.at.activeTab) || 0;
  return { doc: normalizeSheetDoc({ version: 2, active: sheets[active]?.hidden ? sheets.findIndex((sheet) => !sheet.hidden) : active, sheets, names }), lost: [...lost] };
}

// A chart is kept when its numbers sit in one block; its range is the block.
function readChart(root) {
  const plot = deep(root, "plotArea")[0];
  const kinds = { barChart: "column", bar3DChart: "column", lineChart: "line", areaChart: "area", pieChart: "pie", pie3DChart: "pie", doughnutChart: "donut", scatterChart: "scatter", radarChart: "radar" };
  const groups = plot?.kids.filter((node) => kinds[node.tag]) || [];
  if (!groups.length) return null;
  const refs = groups.flatMap((node) => deep(node, "f")).map((node) => tokenize(node.text)?.[0]?.ref);
  if (!refs.length || refs.some((ref) => !ref || ref.sheet !== refs[0].sheet)) return null;
  const line = (pick, way) => Math[way](...refs.flatMap((ref) => [pick(ref.a), pick(ref.b)]));
  const [r1, c1, r2, c2] = [line((p) => p.r, "min"), line((p) => p.c, "min"), line((p) => p.r, "max"), line((p) => p.c, "max")];
  let type = kinds[groups[0].tag];
  if (type === "column") type = kid(groups[0], "barDir")?.at.val === "bar" ? "bar" : /stacked/i.test(kid(groups[0], "grouping")?.at.val || "") ? "stacked" : "column";
  if (groups.length > 1 && type === "column") type = "combo";
  const values = deep(groups[0], "val")[0] || deep(groups[0], "yVal")[0];
  const first = tokenize(deep(values, "f")[0]?.text || "")?.[0]?.ref;
  const byRow = Boolean(first) && first.a.r === first.b.r && first.a.c !== first.b.c;
  return { type, title: deep(deep(root, "title")[0], "t").map((node) => node.text).join(""), source: refText({ kind: "area", sheet: refs[0].sheet, a: { r: r1, c: c1, ar: true, ac: true }, b: { r: r2, c: c2, ar: true, ac: true } }), byRow, palette: "blue", legend: Boolean(deep(root, "legend").length) };
}

