// Writes a workbook as an Excel file: live formulas with their last answers,
// styles, merged and frozen cells, rules, checks, notes, links and real charts.
import { createZip } from "../export/zip.js";
import { chartData, coloursOf } from "./charts.js";
import { LOOKS, SCALES, checkChoices } from "./data.js";
import { codeOf } from "./format.js";
import { colOf, hasValue, rowOf } from "./model.js";
import { pageOf } from "./pages.js";
import { areaOf, colName, mapRefs, parseRef, quoteSheet, tokenize } from "./refs.js";
import { isErr } from "./values.js";

const esc = (value) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
  // eslint-disable-next-line no-control-regex
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PKG = "http://schemas.openxmlformats.org/package/2006";
const argb = (hex) => { const h = String(hex || "").replace("#", ""); return `FF${(h.length === 3 ? [...h].map((c) => c + c).join("") : h.slice(0, 6).padEnd(6, "0")).toUpperCase()}`; };
const emu = (px) => Math.round(px * 9525);

// Functions added after 2007 carry a prefix inside the file.
const NEWER = new Set("XLOOKUP XMATCH IFS SWITCH TEXTJOIN CONCAT MAXIFS MINIFS LET SORTBY UNIQUE SEQUENCE TEXTBEFORE TEXTAFTER TEXTSPLIT TAKE DROP VSTACK HSTACK STDEV.S STDEV.P VAR.S VAR.P MODE.SNGL RANK.EQ PERCENTILE.INC QUARTILE.INC FORECAST.LINEAR ISOWEEKNUM FORMULATEXT DAYS XOR IFNA".split(" "));
export function excelFormula(value) {
  const body = mapRefs(value, (ref) => ref).slice(1);
  const tokens = tokenize(body);
  if (!tokens) return null;
  const locals = new Set();
  tokens.forEach((token, i) => { if (token.t === "word" && /^let$/i.test(token.v)) { let depth = 0; let start = true; for (let j = i + 1; j < tokens.length; j += 1) { const t = tokens[j]; if (t.v === "(" && t.t === "op") { depth += 1; continue; } if (t.v === ")" && t.t === "op") { depth -= 1; if (!depth) break; continue; } if (depth === 1 && t.t === "word" && start && tokens[j + 1]?.v === ",") locals.add(t.v.toLowerCase()); start = depth === 1 && t.t === "op" && t.v === ","; if (depth === 1 && j === i + 2) start = false; } } });
  let out = "";
  let last = 0;
  tokens.forEach((token, i) => {
    let text = null;
    if (token.t === "word") {
      const call = tokens[i + 1]?.t === "op" && tokens[i + 1].v === "(";
      const name = token.v.toUpperCase();
      if (call) text = name === "FILTER" || name === "SORT" ? `_xlfn._xlws.${name}` : NEWER.has(name) ? `_xlfn.${name}` : name === "AVG" ? "AVERAGE" : name;
      else if (locals.has(token.v.toLowerCase())) text = `_xlpm.${token.v}`;
    } else if (token.t === "ref" && tokens[i + 1]?.v === "#") text = `_xlfn.ANCHORARRAY(${body.slice(token.s, token.e)})`;
    else if (token.t === "op" && token.v === "#") text = "";
    if (text === null) return;
    out += body.slice(last, token.s) + text;
    last = token.e;
  });
  return out + body.slice(last);
}

/* ---------- styles ---------- */

const LINES = { solid: ["thin", "medium", "thick"], dashed: ["dashed", "mediumDashed"], dotted: ["dotted"], double: ["double"] };
function styleBook(region) {
  const pool = (first) => { const list = [...first]; const seen = new Map(list.map((item, i) => [item, i])); return { list, id: (item) => { if (!seen.has(item)) { seen.set(item, list.length); list.push(item); } return seen.get(item); } }; };
  const fonts = pool(['<font><sz val="11"/><color rgb="FF1F2430"/><name val="Calibri"/></font>']);
  const fills = pool(['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>']);
  const borders = pool(["<border><left/><right/><top/><bottom/><diagonal/></border>"]);
  const formats = pool([]);
  const xfs = pool(['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>']);
  const dxfs = pool([]);
  const side = (name, line) => { const m = String(line || "").match(/^(\d+)px (\w+) (#\w+)$/); return m ? `<${name} style="${(LINES[m[2]] || LINES.solid)[Math.min(Number(m[1]) - 1, (LINES[m[2]] || LINES.solid).length - 1)]}"><color rgb="${argb(m[3])}"/></${name}>` : `<${name}/>`; };
  const known = new Map();
  const id = (s = {}, implied) => {
    const key = JSON.stringify([s, implied]);
    if (known.has(key)) return known.get(key);
    const font = fonts.id(`<font>${s.b ? "<b/>" : ""}${s.i ? "<i/>" : ""}${s.st ? "<strike/>" : ""}${s.u ? "<u/>" : ""}${s.pos ? `<vertAlign val="${s.pos === "sup" ? "superscript" : "subscript"}"/>` : ""}<sz val="${Number(s.size) || 11}"/><color rgb="${argb(s.color || "#1f2430")}"/><name val="${esc(s.font || "Calibri")}"/></font>`);
    const fill = s.bg ? fills.id(`<fill><patternFill patternType="solid"><fgColor rgb="${argb(s.bg)}"/><bgColor indexed="64"/></patternFill></fill>`) : 0;
    const border = s.bl || s.br || s.bt || s.bb ? borders.id(`<border>${side("left", s.bl)}${side("right", s.br)}${side("top", s.bt)}${side("bottom", s.bb)}<diagonal/></border>`) : 0;
    const code = codeOf(s.format || implied, region);
    const format = code === "General" ? 0 : 164 + formats.id(code);
    const align = s.align || s.va || s.wrap || s.indent || s.rot || s.dir ? `<alignment${s.align ? ` horizontal="${s.align}"` : s.indent ? ' horizontal="left"' : ""} vertical="${{ top: "top", middle: "center" }[s.va] || "bottom"}"${s.dir ? ` readingOrder="${s.dir === "rtl" ? 2 : 1}"` : ""}${s.wrap ? ' wrapText="1"' : ""}${s.indent ? ` indent="${s.indent}"` : ""}${s.rot ? ` textRotation="${s.rot < 0 ? 90 - s.rot : s.rot}"` : ""}/>` : "";
    const lock = s.open || s.hide ? `<protection${s.open ? ' locked="0"' : ""}${s.hide ? ' hidden="1"' : ""}/>` : "";
    const out = xfs.id(`<xf numFmtId="${format}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"${align ? ' applyAlignment="1"' : ""}${lock ? ' applyProtection="1"' : ""}>${align}${lock}</xf>`);
    known.set(key, out);
    return out;
  };
  const dxf = (look) => dxfs.id(`<dxf><font>${look.b ? "<b/>" : ""}${look.color ? `<color rgb="${argb(look.color)}"/>` : ""}</font>${look.bg ? `<fill><patternFill patternType="solid"><fgColor rgb="${argb(look.bg)}"/><bgColor rgb="${argb(look.bg)}"/></patternFill></fill>` : ""}</dxf>`);
  const box = (tag, list) => (list.length ? `<${tag} count="${list.length}">${list.join("")}</${tag}>` : "");
  const xml = () => `${HEAD}<styleSheet xmlns="${MAIN}">${box("numFmts", formats.list.map((code, i) => `<numFmt numFmtId="${164 + i}" formatCode="${esc(code)}"/>`))}${box("fonts", fonts.list)}${box("fills", fills.list)}${box("borders", borders.list)}<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>${box("cellXfs", xfs.list)}<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>${box("dxfs", dxfs.list)}</styleSheet>`;
  return { id, dxf, xml };
}

/* ---------- rules and checks ---------- */

const criterion = (value) => { const text = String(value ?? ""); return esc(text[0] === "=" ? text.slice(1) : text !== "" && Number.isFinite(Number(text)) ? text : `"${text.replace(/"/g, '""')}"`); };
const lineDepth = (sheet, axis, at) => (sheet.outline?.[axis] || []).filter(({ a, b }) => at >= a && at <= b).length;
const PAPER_IDS = { Letter: 1, Tabloid: 3, Legal: 5, A3: 8, A4: 9, A5: 11 };
const CODES = { page: "&P", pages: "&N", date: "&D", time: "&T", file: "&F", tab: "&A" };
const marginCode = ({ l, c, r } = {}) => [["L", l], ["C", c], ["R", r]].map(([side, text]) => (text ? `&${side}${text.replace(/&(?!\[)/g, "&&").replace(/&\[(\w+)\]/g, (all, code) => CODES[code.toLowerCase()] || all)}` : "")).join("");
function pageXml(sheet) {
  const { print = {}, breaks = {} } = sheet;
  const inch = (mm) => (mm / 25.4).toFixed(2);
  const [t, r, b, l] = pageOf(print).margins;
  const { w = 1, h = 0 } = print.fit || {};
  const [head, foot] = [marginCode(print.header), marginCode(print.footer)];
  const lines = (tag, list, max) => (list?.length ? `<${tag} count="${list.length}" manualBreakCount="${list.length}">${list.map((at) => `<brk id="${at}" max="${max}" man="1"/>`).join("")}</${tag}>` : "");
  return `<printOptions${print.lines ? ' gridLines="1"' : ""}${print.heads ? ' headings="1"' : ""}/><pageMargins left="${inch(l)}" right="${inch(r)}" top="${inch(t)}" bottom="${inch(b)}" header="0.3" footer="0.3"/><pageSetup paperSize="${PAPER_IDS[print.size] || 9}"${print.scale ? ` scale="${print.scale}"` : ""} orientation="${print.portrait ? "portrait" : "landscape"}" fitToWidth="${w}" fitToHeight="${h}"/>${head || foot ? `<headerFooter>${head ? `<oddHeader>${esc(head)}</oddHeader>` : ""}${foot ? `<oddFooter>${esc(foot)}</oddFooter>` : ""}</headerFooter>` : ""}${lines("rowBreaks", breaks.rows, 16383)}${lines("colBreaks", breaks.cols, 1048575)}`;
}
function rulesXml(sheet, styles) {
  return sheet.rules.map((rule, i) => {
    const look = LOOKS.find((item) => item.id === rule.look) || LOOKS[0];
    const top = areaOf({ ...rule.area, r2: rule.area.r1, c2: rule.area.c1 });
    const open = (type, more = "", plain) => `<cfRule type="${type}"${plain ? "" : ` dxfId="${styles.dxf(look)}"`} priority="${sheet.rules.length - i}"${more}`;
    const text = String(rule.a ?? "");
    let body = "";
    if (["gt", "lt", "eq", "between"].includes(rule.type)) body = `${open("cellIs", ` operator="${{ gt: "greaterThan", lt: "lessThan", eq: "equal", between: "between" }[rule.type]}"`)}><formula>${criterion(rule.a)}</formula>${rule.type === "between" ? `<formula>${criterion(rule.b)}</formula>` : ""}</cfRule>`;
    else if (rule.type === "contains") body = `${open("containsText", ` operator="containsText" text="${esc(text)}"`)}><formula>${esc(`NOT(ISERROR(SEARCH("${text.replace(/"/g, '""')}",${top})))`)}</formula></cfRule>`;
    else if (rule.type === "duplicate") body = `${open("duplicateValues")}/>`;
    else if (rule.type === "unique") body = `${open("uniqueValues")}/>`;
    else if (rule.type === "top" || rule.type === "bottom") body = `${open("top10", ` rank="${Math.max(1, Math.trunc(Number(rule.a) || 10))}"${rule.type === "bottom" ? ' bottom="1"' : ""}`)}/>`;
    else if (rule.type === "above" || rule.type === "below") body = `${open("aboveAverage", rule.type === "below" ? ' aboveAverage="0"' : "")}/>`;
    else if (rule.type === "blank") body = `${open("containsBlanks")}><formula>LEN(TRIM(${top}))=0</formula></cfRule>`;
    else if (rule.type === "error") body = `${open("containsErrors")}><formula>ISERROR(${top})</formula></cfRule>`;
    else if (rule.type === "formula" && rule.formula) body = `${open("expression")}><formula>${esc(excelFormula(rule.formula) || "FALSE")}</formula></cfRule>`;
    else if (rule.type === "bar") body = `${open("dataBar", "", true)}><dataBar><cfvo type="min"/><cfvo type="max"/><color rgb="${argb(rule.color || "#93c5fd")}"/></dataBar></cfRule>`;
    else if (rule.type === "scale") { const { colors } = SCALES.find((item) => item.id === rule.scale) || SCALES[0]; body = `${open("colorScale", "", true)}><colorScale><cfvo type="min"/><cfvo type="percentile" val="50"/><cfvo type="max"/>${colors.map((c) => `<color rgb="${argb(c)}"/>`).join("")}</colorScale></cfRule>`; }
    else if (rule.type === "icons") body = `${open("iconSet", "", true)}><iconSet iconSet="${rule.icons === "dots" ? "3TrafficLights1" : "3Arrows"}"><cfvo type="percent" val="0"/><cfvo type="percent" val="33"/><cfvo type="percent" val="67"/></iconSet></cfRule>`;
    return body ? `<conditionalFormatting sqref="${areaOf(rule.area)}">${body}</conditionalFormatting>` : "";
  }).join("");
}
function checksXml(sheet, calc, index) {
  const items = sheet.checks.flatMap((check) => {
    const at = `sqref="${areaOf(check.area)}" allowBlank="1" showInputMessage="1" showErrorMessage="1"${check.warn ? ' errorStyle="warning"' : ""}${check.message ? ` error="${esc(check.message.slice(0, 250))}"` : ""}`;
    if (check.type === "list" || check.type === "checkbox") {
      const all = check.type === "checkbox" ? ["TRUE", "FALSE"] : checkChoices(calc, index, check);
      const formula = check.source ? check.source.replace(/^=/, "") : `"${all.join(",").replace(/"/g, '""')}"`;
      return formula.length > 255 && !check.source ? [] : [`<dataValidation type="list" ${at}><formula1>${esc(formula)}</formula1></dataValidation>`];
    }
    if (check.type === "formula") return [`<dataValidation type="custom" ${at}><formula1>${esc(excelFormula(check.formula || "=TRUE"))}</formula1></dataValidation>`];
    if (check.a === undefined || check.a === "") return [];
    const type = { number: "decimal", whole: "whole", date: "date", length: "textLength" }[check.type];
    const op = { between: "between", ge: "greaterThanOrEqual", le: "lessThanOrEqual", eq: "equal", ne: "notEqual" }[check.op || "between"];
    const n = (text) => { const v = calc.evaluate(index, 0, 0, `VALUE("${String(text).replace(/"/g, "")}")`); return isErr(v) ? 0 : v; };
    return [`<dataValidation type="${type}" operator="${op}" ${at}><formula1>${n(check.a)}</formula1>${op === "between" ? `<formula2>${n(check.b)}</formula2>` : ""}</dataValidation>`];
  });
  return items.length ? `<dataValidations count="${items.length}">${items.join("")}</dataValidations>` : "";
}

/* ---------- charts ---------- */

function chartXml(calc, index, data) {
  const info = chartData(calc, index, data);
  if (info.problem || !info.series.length || !info.count) return null;
  const { ref, first, start, turned } = info;
  const home = quoteSheet(calc.doc.sheets[ref.sheet].name);
  const range = (i1, i2, j) => { const p = (i, k) => (turned ? `$${colName(ref.c1 + i)}$${ref.r1 + k + 1}` : `$${colName(ref.c1 + k)}$${ref.r1 + i + 1}`); return `${home}!${p(i1, j)}${i1 === i2 ? "" : `:${p(i2, j)}`}`; };
  const colours = (data.colors || coloursOf(data.palette));
  const round = data.type === "pie" || data.type === "donut";
  const list = round ? info.series.slice(0, 1) : info.series;
  const last = first + info.count - 1;
  const paint = (c, line) => (line ? `<c:spPr><a:ln w="28575"><a:solidFill><a:srgbClr val="${c.slice(1)}"/></a:solidFill></a:ln></c:spPr>` : `<c:spPr><a:solidFill><a:srgbClr val="${c.slice(1)}"/></a:solidFill></c:spPr>`);
  const ser = (item, i, kind) => {
    const c = colours[i % colours.length];
    const name = info.head ? `<c:tx><c:strRef><c:f>${esc(range(0, 0, start + i))}</c:f><c:strCache><c:ptCount val="1"/><c:pt idx="0"><c:v>${esc(item.name)}</c:v></c:pt></c:strCache></c:strRef></c:tx>` : `<c:tx><c:v>${esc(item.name)}</c:v></c:tx>`;
    const cats = `<c:strCache><c:ptCount val="${info.count}"/>${info.labels.map((v, k) => `<c:pt idx="${k}"><c:v>${esc(v)}</c:v></c:pt>`).join("")}</c:strCache>`;
    const vals = `<c:numRef><c:f>${esc(range(first, last, start + i))}</c:f><c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="${info.count}"/>${item.values.map((v, k) => (v === null ? "" : `<c:pt idx="${k}"><c:v>${v}</c:v></c:pt>`)).join("")}</c:numCache></c:numRef>`;
    const labels = data.values || round ? `<c:dLbls><c:showLegendKey val="0"/><c:showVal val="${round ? 0 : 1}"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="${round ? 1 : 0}"/><c:showBubbleSize val="0"/></c:dLbls>` : "";
    const points = round ? info.labels.map((_, k) => `<c:dPt><c:idx val="${k}"/><c:bubble3D val="0"/>${paint(colours[k % colours.length])}</c:dPt>`).join("") : "";
    if (kind === "scatter") return `<c:ser><c:idx val="${i}"/><c:order val="${i}"/>${name}<c:spPr><a:ln w="19050"><a:noFill/></a:ln></c:spPr><c:marker><c:symbol val="circle"/><c:size val="6"/>${paint(c)}</c:marker>${labels}${info.names ? `<c:xVal><c:numRef><c:f>${esc(range(first, last, 0))}</c:f></c:numRef></c:xVal>` : ""}<c:yVal>${vals}</c:yVal><c:smooth val="0"/></c:ser>`;
    const line = kind === "line" || kind === "radar";
    return `<c:ser><c:idx val="${i}"/><c:order val="${i}"/>${name}${round ? "" : paint(c, line)}${kind === "bar" ? '<c:invertIfNegative val="0"/>' : ""}${line ? '<c:marker><c:symbol val="circle"/><c:size val="5"/></c:marker>' : ""}${points}${labels}${info.names ? `<c:cat><c:strRef><c:f>${esc(range(first, last, 0))}</c:f>${cats}</c:strRef></c:cat>` : ""}<c:val>${vals}</c:val>${kind === "line" ? '<c:smooth val="0"/>' : ""}</c:ser>`;
  };
  const axes = '<c:axId val="111"/><c:axId val="222"/>';
  const all = (kind) => list.map((item, i) => ser(item, i, kind)).join("");
  const bars = (body, dir, grouping) => `<c:barChart><c:barDir val="${dir}"/><c:grouping val="${grouping}"/><c:varyColors val="0"/>${body}<c:gapWidth val="60"/>${grouping === "stacked" ? '<c:overlap val="100"/>' : ""}${axes}</c:barChart>`;
  const lines = (body) => `<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>${body}<c:marker val="1"/>${axes}</c:lineChart>`;
  let plot;
  if (data.type === "pie") plot = `<c:pieChart><c:varyColors val="1"/>${all("pie")}<c:firstSliceAng val="0"/></c:pieChart>`;
  else if (data.type === "donut") plot = `<c:doughnutChart><c:varyColors val="1"/>${all("pie")}<c:firstSliceAng val="0"/><c:holeSize val="58"/></c:doughnutChart>`;
  else if (data.type === "scatter") plot = `<c:scatterChart><c:scatterStyle val="lineMarker"/><c:varyColors val="0"/>${all("scatter")}${axes}</c:scatterChart>`;
  else if (data.type === "radar") plot = `<c:radarChart><c:radarStyle val="marker"/><c:varyColors val="0"/>${all("radar")}${axes}</c:radarChart>`;
  else if (data.type === "line") plot = lines(all("line"));
  else if (data.type === "area") plot = `<c:areaChart><c:grouping val="standard"/><c:varyColors val="0"/>${all("area")}${axes}</c:areaChart>`;
  else if (data.type === "combo" && list.length > 1) plot = bars(list.slice(0, -1).map((item, i) => ser(item, i, "bar")).join(""), "col", "clustered") + lines(ser(list[list.length - 1], list.length - 1, "line"));
  else plot = bars(all("bar"), data.type === "bar" ? "bar" : "col", data.type === "stacked" ? "stacked" : "clustered");
  const flat = data.type === "bar";
  const grid = '<c:majorGridlines><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="E5E7EB"/></a:solidFill></a:ln></c:spPr></c:majorGridlines>';
  const axis = (tag, id, cross, pos, more) => `<c:${tag}><c:axId val="${id}"/><c:scaling><c:orientation val="${flat && tag === "catAx" ? "maxMin" : "minMax"}"/></c:scaling><c:delete val="0"/><c:axPos val="${pos}"/>${more}<c:numFmt formatCode="General" sourceLinked="1"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/><c:crossAx val="${cross}"/></c:${tag}>`;
  const scales = round ? "" : data.type === "scatter" ? axis("valAx", 111, 222, "b", "") + axis("valAx", 222, 111, "l", grid) : axis("catAx", 111, 222, flat ? "l" : "b", "") + axis("valAx", 222, 111, flat ? "b" : "l", grid);
  const title = data.title ? `<c:title><c:tx><c:rich><a:bodyPr/><a:p><a:r><a:rPr lang="en-US" sz="1400" b="1"/><a:t>${esc(data.title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>` : "";
  return `${HEAD}<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${REL}"><c:chart>${title}<c:autoTitleDeleted val="${data.title ? 0 : 1}"/><c:plotArea><c:layout/>${plot}${scales}</c:plotArea>${data.legend === false ? "" : '<c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend>'}<c:plotVisOnly val="1"/></c:chart></c:chartSpace>`;
}

/* ---------- the file ---------- */

// picture(object) hands back PNG bytes for anything Excel can't draw itself.
export async function writeXlsx(calc, { title = "Workbook", picture } = {}) {
  const { doc } = calc;
  const styles = styleBook(doc.region);
  const files = [];
  const types = [];
  const put = (name, data, type) => { files.push({ name, data }); if (type) types.push(`<Override PartName="/${name}" ContentType="${type}"/>`); };
  const rels = (list) => `${HEAD}<Relationships xmlns="${PKG}/relationships">${list.map(([id, type, target, out]) => `<Relationship Id="${id}" Type="${type.startsWith("http") ? type : `${REL}/${type}`}" Target="${esc(target)}"${out ? ' TargetMode="External"' : ""}/>`).join("")}</Relationships>`;
  const OOX = "application/vnd.openxmlformats-officedocument";
  let [charts, media] = [0, 0];

  for (let index = 0; index < doc.sheets.length; index += 1) {
    const sheet = doc.sheets[index];
    const n = index + 1;
    const links = [];
    const notes = [];
    const own = [];
    const rows = new Map();
    Object.entries(sheet.cells).forEach(([key, cell]) => { const at = parseRef(key); if (!at) return; if (!rows.has(at.row)) rows.set(at.row, []); rows.get(at.row).push([at.col, key, cell]); });
    [...Object.keys(sheet.rowH || {}), ...Object.keys(sheet.hiddenRows || {}), ...Object.keys(sheet.filtered || {})].forEach((r) => { if (!rows.has(Number(r))) rows.set(Number(r), []); });
    const body = [...rows].sort((a, b) => a[0] - b[0]).map(([r, list]) => {
      const cells = list.sort((a, b) => a[0] - b[0]).map(([c, key, cell]) => {
        if (cell.l) links.push([key, cell.l]);
        const said = (cell.c || []).map((item) => [`${item.by}: ${item.text}`, ...(item.replies || []).map((reply) => `${reply.by}: ${reply.text}`)].join("\n"));
        if (cell.n || said.length) notes.push([r, c, key, [cell.n, ...said].filter(Boolean).join("\n\n")]);
        const formula = typeof cell.v === "string" && cell.v[0] === "=" ? excelFormula(cell.v) : null;
        const style = styles.id(cell.s, formula ? calc.format(index, r, c) : undefined);
        const open = `<c r="${key}"${style ? ` s="${style}"` : ""}`;
        if (!hasValue(cell)) return `${open}/>`;
        const value = calc.read(index, r, c);
        const [type, shown] = isErr(value) ? [' t="e"', /^#(DIV\/0!|N\/A|NAME\?|NULL!|NUM!|REF!|VALUE!)$/.test(value.code) ? value.code : "#VALUE!"] : typeof value === "boolean" ? [' t="b"', value ? 1 : 0] : typeof value === "number" ? ["", value] : [formula ? ' t="str"' : ' t="inlineStr"', esc(value ?? "")];
        if (formula) {
          const area = calc.spillArea(index, r, c);
          const spills = area.r1 !== area.r2 || area.c1 !== area.c2;
          return `${open}${type}><f${spills ? ` t="array" ref="${areaOf(area)}"` : ""}>${esc(formula)}</f><v>${shown}</v></c>`;
        }
        return type.includes("inline") ? `${open}${type}><is><t xml:space="preserve">${shown}</t></is></c>` : `${open}${type}><v>${shown}</v></c>`;
      }).join("");
      const high = sheet.rowH?.[r];
      const deep = lineDepth(sheet, "row", r);
      return `<row r="${r + 1}"${high ? ` ht="${(high * 0.75).toFixed(2)}" customHeight="1"` : ""}${sheet.hiddenRows?.[r] || sheet.filtered?.[r] ? ' hidden="1"' : ""}${deep ? ` outlineLevel="${deep}"` : ""}>${cells}</row>`;
    }).join("");
    const cols = [...new Set([...Object.keys(sheet.colW || {}), ...Object.keys(sheet.hiddenCols || {}), ...(sheet.outline?.col || []).flatMap(({ a, b }) => Array.from({ length: b - a + 1 }, (_, i) => String(a + i)))])].map(Number).sort((a, b) => a - b).map((c) => `<col min="${c + 1}" max="${c + 1}" width="${(((sheet.colW?.[c] || colOf(sheet)) - 5) / 7).toFixed(2)}" customWidth="1"${sheet.hiddenCols?.[c] ? ' hidden="1"' : ""}${lineDepth(sheet, "col", c) ? ` outlineLevel="${lineDepth(sheet, "col", c)}"` : ""}/>`).join("");
    const { r: fr = 0, c: fc = 0 } = sheet.freeze || {};
    const pane = fr || fc ? `<pane${fc ? ` xSplit="${fc}"` : ""}${fr ? ` ySplit="${fr}"` : ""} topLeftCell="${colName(fc)}${fr + 1}" activePane="${fr && fc ? "bottomRight" : fr ? "bottomLeft" : "topRight"}" state="frozen"/>` : "";

    const anchors = [];
    const drawn = [];
    for (const item of sheet.objects) {
      const place = `<xdr:pos x="${emu(item.x)}" y="${emu(item.y)}"/><xdr:ext cx="${emu(item.w)}" cy="${emu(item.h)}"/>`;
      const id = anchors.length + 2;
      const chart = item.kind === "chart" ? chartXml(calc, index, item.data) : null;
      if (chart) {
        charts += 1;
        put(`xl/charts/chart${charts}.xml`, chart, `${OOX}.drawingml.chart+xml`);
        drawn.push([`rId${id}`, "chart", `../charts/chart${charts}.xml`]);
        anchors.push(`<xdr:absoluteAnchor>${place}<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${id}" name="${esc(item.data.title || `Chart ${charts}`)}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" r:id="rId${id}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:absoluteAnchor>`);
      } else if (item.kind !== "chart" && picture) {
        const png = await picture(item);
        if (!png) continue;
        media += 1;
        put(`xl/media/image${media}.png`, png);
        drawn.push([`rId${id}`, "image", `../media/image${media}.png`]);
        anchors.push(`<xdr:absoluteAnchor>${place}<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${id}" name="Picture ${media}" descr="${esc(item.data?.alt || "")}"/><xdr:cNvPicPr/></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId${id}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="${emu(item.x)}" y="${emu(item.y)}"/><a:ext cx="${emu(item.w)}" cy="${emu(item.h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:absoluteAnchor>`);
      }
    }
    if (anchors.length) {
      put(`xl/drawings/drawing${n}.xml`, `${HEAD}<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${REL}">${anchors.join("")}</xdr:wsDr>`, `${OOX}.drawing+xml`);
      put(`xl/drawings/_rels/drawing${n}.xml.rels`, rels(drawn));
      own.push(["rDraw", "drawing", `../drawings/drawing${n}.xml`]);
    }
    if (notes.length) {
      put(`xl/comments${n}.xml`, `${HEAD}<comments xmlns="${MAIN}"><authors><author>ReflectIQ</author></authors><commentList>${notes.map(([, , key, text]) => `<comment ref="${key}" authorId="0"><text><t xml:space="preserve">${esc(text)}</t></text></comment>`).join("")}</commentList></comments>`, `${OOX}.spreadsheetml.comments+xml`);
      put(`xl/drawings/notes${n}.vml`, `<xml xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><v:shapetype id="t202" coordsize="21600,21600" o:spt="202" path="m,l,21600r21600,l21600,xe"/>${notes.map(([r, c], i) => `<v:shape id="n${i}" type="#t202" style="position:absolute;width:160pt;height:60pt;visibility:hidden" fillcolor="#ffffe1"><v:textbox/><x:ClientData ObjectType="Note"><x:Anchor>${c + 1},10,${r},4,${c + 3},40,${r + 4},4</x:Anchor><x:AutoFill>False</x:AutoFill><x:Row>${r}</x:Row><x:Column>${c}</x:Column></x:ClientData></v:shape>`).join("")}</xml>`);
      own.push(["rNotes", "comments", `../comments${n}.xml`], ["rVml", "vmlDrawing", `../drawings/notes${n}.vml`]);
    }
    const inner = links.filter(([, url]) => url[0] === "#");
    const outer = links.filter(([, url]) => url[0] !== "#");
    outer.forEach(([, url], i) => own.push([`rLink${i}`, "hyperlink", url, true]));
    if (own.length) put(`xl/worksheets/_rels/sheet${n}.xml.rels`, rels(own));
    put(`xl/worksheets/sheet${n}.xml`, `${HEAD}<worksheet xmlns="${MAIN}" xmlns:r="${REL}"><sheetPr>${sheet.tab ? `<tabColor rgb="${argb(sheet.tab)}"/>` : ""}<pageSetUpPr fitToPage="${sheet.print?.scale ? 0 : 1}"/></sheetPr><sheetViews><sheetView workbookViewId="0"${sheet.gridlines === false ? ' showGridLines="0"' : ""}${sheet.rtl ? ' rightToLeft="1"' : ""}${sheet.zeros === false ? ' showZeros="0"' : ""}${index === doc.active ? ' tabSelected="1"' : ""}>${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="${rowOf(sheet) * 0.75}" customHeight="1" defaultColWidth="${((colOf(sheet) - 5) / 7).toFixed(2)}"/>${cols ? `<cols>${cols}</cols>` : ""}<sheetData>${body}</sheetData>${sheet.locked ? '<sheetProtection sheet="1" objects="1" scenarios="1"/>' : ""}${sheet.filter ? `<autoFilter ref="${areaOf(sheet.filter.area)}"/>` : ""}${sheet.merges.length ? `<mergeCells count="${sheet.merges.length}">${sheet.merges.map((area) => `<mergeCell ref="${areaOf(area)}"/>`).join("")}</mergeCells>` : ""}${rulesXml(sheet, styles)}${checksXml(sheet, calc, index)}${links.length ? `<hyperlinks>${outer.map(([key], i) => `<hyperlink ref="${key}" r:id="rLink${i}"/>`).join("")}${inner.map(([key, url]) => `<hyperlink ref="${key}" location="${esc(url.slice(1))}"/>`).join("")}</hyperlinks>` : ""}${pageXml(sheet)}${anchors.length ? '<drawing r:id="rDraw"/>' : ""}${notes.length ? '<legacyDrawing r:id="rVml"/>' : ""}</worksheet>`, `${OOX}.spreadsheetml.worksheet+xml`);
  }

  const printed = doc.sheets.flatMap((sheet, i) => {
    const { area, titles = {} } = sheet.print || {};
    const at = quoteSheet(sheet.name);
    const fixed = (ref) => ref.replace(/([A-Z]+)(\d+)/g, "$$$1$$$2");
    const lines = [titles.cols && `${at}!$${colName(titles.cols[0])}:$${colName(titles.cols[1])}`, titles.rows && `${at}!$${titles.rows[0] + 1}:$${titles.rows[1] + 1}`].filter(Boolean).join(",");
    return [area && `<definedName name="_xlnm.Print_Area" localSheetId="${i}">${esc(`${at}!${fixed(areaOf(area))}`)}</definedName>`, lines && `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">${esc(lines)}</definedName>`].filter(Boolean);
  }).join("");
  const names = printed + Object.entries(doc.names).map(([name, target]) => `<definedName name="${esc(name)}">${esc(target)}</definedName>`).join("");
  put("xl/workbook.xml", `${HEAD}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><bookViews><workbookView activeTab="${doc.active}"/></bookViews><sheets>${doc.sheets.map((sheet, i) => `<sheet name="${esc(sheet.name)}" sheetId="${i + 1}"${sheet.hidden ? ' state="hidden"' : ""} r:id="rId${i + 1}"/>`).join("")}</sheets>${names ? `<definedNames>${names}</definedNames>` : ""}<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`, `${OOX}.spreadsheetml.sheet.main+xml`);
  put("xl/styles.xml", styles.xml(), `${OOX}.spreadsheetml.styles+xml`);
  put("xl/_rels/workbook.xml.rels", rels([...doc.sheets.map((_, i) => [`rId${i + 1}`, "worksheet", `worksheets/sheet${i + 1}.xml`]), ["rStyles", "styles", "styles.xml"]]));
  put("docProps/core.xml", `${HEAD}<cp:coreProperties xmlns:cp="${PKG}/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${esc(title)}</dc:title><dc:creator>ReflectIQ Workspace</dc:creator></cp:coreProperties>`, "application/vnd.openxmlformats-package.core-properties+xml");
  put("_rels/.rels", rels([["rId1", "officeDocument", "xl/workbook.xml"], ["rId2", `${PKG}/relationships/metadata/core-properties`, "docProps/core.xml"]]));
  return createZip([{ name: "[Content_Types].xml", data: `${HEAD}<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="vml" ContentType="${OOX}.vmlDrawing"/>${types.join("")}</Types>` }, ...files]);
}
