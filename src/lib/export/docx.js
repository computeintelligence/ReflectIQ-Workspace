// Writes a real Word file from the editor's document: styles, lists, tables,
// footnotes and pictures arrive as Word's own, so the file stays editable there.
import { createZip } from "@/lib/export/zip";

const esc = (value) =>
  // Control characters are not allowed in XML at all, so Word would refuse the file.
  // eslint-disable-next-line no-control-regex
  String(value ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const twips = (px) => Math.round(px * 15);
const emu = (px) => Math.round(px * 9525);
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const JC = { center: "center", right: "right", justify: "both" };

function hexOf(color) {
  if (!color) return null;
  const hex = /^#([0-9a-f]{6})/i.exec(color);
  if (hex) return hex[1].toUpperCase();
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(color);
  if (short) return short.slice(1).map((c) => c + c).join("").toUpperCase();
  const rgb = /rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)/.exec(color);
  return rgb ? rgb.slice(1).map((c) => Number(c).toString(16).padStart(2, "0")).join("").toUpperCase() : null;
}
const faceOf = (stack) => esc(String(stack || "").split(",")[0].replace(/["']/g, "").trim());

const LOOK_RUN = {
  title: '<w:b/><w:sz w:val="52"/>', subtitle: '<w:color w:val="6B7280"/><w:sz w:val="30"/>', caption: '<w:i/><w:color w:val="6B7280"/><w:sz w:val="19"/>', footnote: '<w:sz w:val="18"/>', dark: '<w:color w:val="FFFFFF"/>',
  art1: '<w:b/><w:color w:val="2B66D4"/><w:sz w:val="62"/>', art2: '<w:b/><w:color w:val="ED7D31"/><w:sz w:val="62"/>', art3: '<w:b/><w:outline/><w:color w:val="2B66D4"/><w:sz w:val="62"/>', art4: '<w:b/><w:color w:val="1F2430"/><w:sz w:val="62"/>', art5: '<w:b/><w:i/><w:color w:val="6D4AFF"/><w:sz w:val="62"/>',
  art6: '<w:b/><w:caps/><w:color w:val="0F766E"/><w:spacing w:val="80"/><w:sz w:val="62"/>', art7: '<w:b/><w:shadow/><w:color w:val="6B7280"/><w:sz w:val="62"/>', art8: '<w:b/><w:outline/><w:color w:val="2B66D4"/><w:sz w:val="62"/>', art9: '<w:b/><w:color w:val="C0392B"/><w:sz w:val="62"/>',
};
const edge = (sides, color, size) => `<w:pBdr>${sides.map((side) => `<w:${side} w:val="single" w:sz="${size}" w:space="6" w:color="${color}"/>`).join("")}</w:pBdr>`;
const ALL = ["top", "left", "bottom", "right"];
const LOOK_BOX = {
  box: edge(ALL, "6B7280", 10), tint: `${edge(["left"], "2F5FB8", 36)}<w:shd w:val="clear" w:color="auto" w:fill="EAF0FB"/>`,
  dark: '<w:shd w:val="clear" w:color="auto" w:fill="1F2430"/>', note: `${edge(ALL, "FDE68A", 8)}<w:shd w:val="clear" w:color="auto" w:fill="FEF9C3"/>`,
};

/**
 * `picture(node)` resolves an image, figure or shape node to
 * `{ bytes, type: "png" | "jpeg" | "gif", width, height, alt }`, or null.
 */
export async function buildDocx({ doc, title, prefs, page, font, picture, contents }) {
  const media = [];
  const links = [];
  const notes = new Map();
  const lists = [];
  const column = page.width - page.margin * 2;

  doc.content.forEach((node) => { if (node.attrs?.note) notes.set(node.attrs.note, node); });

  const drawing = async (node) => {
    const found = await picture(node);
    if (!found) return "";
    const id = media.push(found);
    const share = node.attrs?.width && node.type !== "image" ? (column * node.attrs.width) / 100 : node.attrs?.width || column;
    const width = Math.min(column, node.type === "image" && !node.attrs?.width ? found.width : share);
    const height = (width * found.height) / found.width;
    return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${emu(width)}" cy="${emu(height)}"/><wp:docPr id="${id}" name="Picture ${id}" descr="${esc(found.alt)}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="image${id}.${found.type}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdM${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${emu(width)}" cy="${emu(height)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
  };

  const runs = async (nodes = [], base = "") => {
    let out = "";
    for (const node of nodes) {
      if (node.type === "hardBreak") out += "<w:r><w:br/></w:r>";
      else if (node.type === "image") out += await drawing(node);
      else if (node.type === "noteRef") out += `<w:r><w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:footnoteReference w:id="${node.attrs.number}"/></w:r>`;
      else if (node.type === "text") {
        const get = (type) => (node.marks || []).find((mark) => mark.type === type)?.attrs || null;
        const has = (type) => (node.marks || []).some((mark) => mark.type === type);
        const type = get("fontStyle");
        const ink = get("inkStyle");
        const size = parseFloat(type?.fontSize);
        const link = get("link");
        const face = type?.fontFamily ? faceOf(type.fontFamily) : has("code") ? "Courier New" : "";
        const color = hexOf(ink?.color) || (link ? "2F5FB8" : null);
        // Word reads these in a fixed order, and a run's own value replaces the look's.
        const own = { rFonts: face && `<w:rFonts w:ascii="${face}" w:hAnsi="${face}" w:cs="${face}"/>`, b: has("bold") && "<w:b/>", i: has("italic") && "<w:i/>", strike: has("strike") && "<w:strike/>", color: color && `<w:color w:val="${color}"/>`, sz: size && `<w:sz w:val="${Math.round(size * 1.5)}"/>`, u: (has("underline") || link) && '<w:u w:val="single"/>', shd: hexOf(ink?.highlight) && `<w:shd w:val="clear" w:color="auto" w:fill="${hexOf(ink.highlight)}"/>`, vertAlign: (has("superscript") && '<w:vertAlign w:val="superscript"/>') || (has("subscript") && '<w:vertAlign w:val="subscript"/>') };
        (base.match(/<w:\w+[^>]*\/>/g) || []).forEach((tag) => { const key = /<w:(\w+)/.exec(tag)[1]; own[key] = own[key] || tag; });
        const props = ["rFonts", "b", "i", "caps", "strike", "outline", "shadow", "color", "spacing", "sz", "u", "shd", "vertAlign"].map((key) => own[key] || "").join("");
        const words = `<w:t xml:space="preserve">${esc(node.text)}</w:t>`;
        const mark = (inner) => (has("inserted") ? `<w:ins w:id="${900 + out.length}" w:author="ReflectIQ">${inner}</w:ins>` : has("deleted") ? `<w:del w:id="${900 + out.length}" w:author="ReflectIQ">${inner.replace(/<(\/?)w:t\b/g, "<$1w:delText")}</w:del>` : inner);
        const run = mark(`<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ""}${words}</w:r>`);
        if (link?.href && /^(https?:|mailto:|tel:)/i.test(link.href)) out += `<w:hyperlink r:id="rIdL${links.push(link.href)}">${run}</w:hyperlink>`;
        else out += run;
      }
    }
    return out;
  };

  const para = (inner, { style = "", jc = "", box = "", ind = 0, num = "", line = 0, rtl = false, before = "" } = {}) => {
    const props = `${style && `<w:pStyle w:val="${style}"/>`}${num}${box}${rtl ? "<w:bidi/>" : ""}${before || line ? `<w:spacing ${before}${line ? ` w:line="${Math.round(line * 200)}" w:lineRule="auto"` : ""}/>` : ""}${ind ? `<w:ind w:left="${twips(ind)}"/>` : ""}${jc && `<w:jc w:val="${jc}"/>`}`;
    return `<w:p>${props ? `<w:pPr>${props}</w:pPr>` : ""}${inner}</w:p>`;
  };

  const prose = async (node, extra = {}) => {
    const { look, textAlign, indent, lineHeight, dir, level } = node.attrs || {};
    return para(await runs(node.content, LOOK_RUN[look] || ""), {
      style: node.type === "heading" ? `Heading${level}` : "", jc: JC[textAlign] || "", box: LOOK_BOX[look] || "", ind: (Number(indent) || 0) * 24, line: Number(lineHeight) || 0, rtl: dir === "rtl", before: look === "tight" ? 'w:before="0" w:after="0"' : "", ...extra,
    });
  };

  const listOf = async (node, depth, id) => {
    let out = "";
    for (const item of node.content || []) {
      let first = true;
      for (const child of item.content || []) {
        if (["bulletList", "orderedList", "taskList"].includes(child.type)) {
          const same = child.type === node.type;
          out += await listOf(child, depth + 1, same ? id : lists.push(child.type));
        } else {
          const tick = item.type === "taskItem" && first ? { type: "text", text: item.attrs?.checked ? "☑ " : "☐ " } : null;
          out += await block(tick ? { ...child, content: [tick, ...(child.content || [])] } : child, tick ? { ind: 36 * (depth + 1) } : first ? { num: `<w:numPr><w:ilvl w:val="${Math.min(8, depth)}"/><w:numId w:val="${id}"/></w:numPr>` } : { ind: 36 * (depth + 1) });
          first = false;
        }
      }
    }
    return out;
  };

  const table = async (node) => {
    const rows = node.content || [];
    const cols = Math.max(1, ...rows.map((row) => (row.content || []).reduce((sum, cell) => sum + (cell.attrs?.colspan || 1), 0)));
    const width = twips(column / cols);
    const style = node.attrs?.tableStyle || "grid";
    const open = []; // cells still reaching down from a row above, by column
    let body = "";
    for (let r = 0; r < rows.length; r += 1) {
      let at = 0;
      let cells = "";
      const reach = () => {
        while (open[at]?.rows > 0) {
          const { span } = open[at];
          open[at].rows -= 1;
          cells += `<w:tc><w:tcPr><w:tcW w:w="${width * span}" w:type="dxa"/>${span > 1 ? `<w:gridSpan w:val="${span}"/>` : ""}<w:vMerge/></w:tcPr><w:p/></w:tc>`;
          at += span;
        }
      };
      for (const cell of rows[r].content || []) {
        reach();
        const { colspan = 1, rowspan = 1, fill } = cell.attrs || {};
        const head = cell.type === "tableHeader";
        const shade = hexOf(fill) || (head && style !== "minimal" ? "EAF0FB" : style === "striped" && r % 2 === 0 ? "F5F6F9" : null);
        let inner = "";
        for (const child of cell.content || []) inner += child.type === "paragraph" && head ? para(await runs(child.content, "<w:b/>"), { jc: JC[child.attrs?.textAlign] || "" }) : await block(child);
        cells += `<w:tc><w:tcPr><w:tcW w:w="${width * colspan}" w:type="dxa"/>${colspan > 1 ? `<w:gridSpan w:val="${colspan}"/>` : ""}${rowspan > 1 ? '<w:vMerge w:val="restart"/>' : ""}${shade ? `<w:shd w:val="clear" w:color="auto" w:fill="${shade}"/>` : ""}</w:tcPr>${inner.endsWith("</w:p>") ? inner : `${inner}<w:p/>`}</w:tc>`;
        if (rowspan > 1) open[at] = { rows: rowspan - 1, span: colspan };
        at += colspan;
      }
      reach();
      body += `<w:tr>${cells}</w:tr>`;
    }
    const sides = style === "minimal" ? ["top", "bottom", "insideH"] : ["top", "left", "bottom", "right", "insideH", "insideV"];
    return `<w:tbl><w:tblPr><w:tblW w:w="${width * cols}" w:type="dxa"/><w:tblBorders>${sides.map((side) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="BFC5D2"/>`).join("")}</w:tblBorders><w:tblCellMar><w:left w:w="110" w:type="dxa"/><w:right w:w="110" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${`<w:gridCol w:w="${width}"/>`.repeat(cols)}</w:tblGrid>${body}</w:tbl><w:p/>`;
  };

  async function block(node, extra) {
    if (node.attrs?.note) return "";
    switch (node.type) {
      case "paragraph":
      case "heading":
        return prose(node, extra);
      case "bulletList":
      case "orderedList":
      case "taskList":
        return listOf(node, 0, lists.push(node.type));
      case "blockquote": {
        let out = "";
        for (const child of node.content || []) out += await block(child, { style: "Quote" });
        return out;
      }
      case "codeBlock":
        return (node.content || []).map((child) => child.text).join("").split("\n").map((line) => para(`<w:r><w:rPr><w:rFonts w:ascii="Courier New" w:hAnsi="Courier New"/><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">${esc(line)}</w:t></w:r>`, { box: '<w:shd w:val="clear" w:color="auto" w:fill="F3F4F7"/>', before: 'w:before="0" w:after="0"' })).join("");
      case "horizontalRule":
        return para("", { box: '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="BFC5D2"/></w:pBdr>' });
      case "pageBreak":
        return para('<w:r><w:br w:type="page"/></w:r>');
      case "toc":
        return para('<w:r><w:rPr><w:b/><w:sz w:val="28"/></w:rPr><w:t>Contents</w:t></w:r>') + contents.map((item) => para(`<w:r><w:t>${esc(item.text)}</w:t></w:r>`, { ind: (item.level - 1) * 20, before: 'w:before="0" w:after="40"' })).join("");
      case "table":
        return table(node);
      case "figure":
      case "shape":
        return para(await drawing(node), { jc: JC[node.type === "shape" ? "center" : node.attrs?.align] || "" });
      default:
        return node.content ? (await Promise.all(node.content.map((child) => block(child)))).join("") : "";
    }
  }

  let body = "";
  for (const node of doc.content) body += await block(node);

  let foot = "";
  const order = [...notes.values()].sort((a, b) => a.attrs.noteNumber - b.attrs.noteNumber);
  for (const node of order) foot += `<w:footnote w:id="${node.attrs.noteNumber}">${para(`<w:r><w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:footnoteRef/></w:r><w:r><w:t xml:space="preserve"> </w:t></w:r>${await runs(node.content, '<w:sz w:val="18"/>')}`)}</w:footnote>`;

  const size = Math.round((Number(prefs.size) || 16) * 1.5);
  const face = faceOf(font);
  const heading = (n, sz) => `<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="280" w:after="120"/><w:outlineLvl w:val="${n - 1}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${Math.round(size * sz)}"/></w:rPr></w:style>`;
  const levels = (type) => Array.from({ length: 9 }, (_, i) => `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="${type === "orderedList" ? ["decimal", "lowerLetter", "lowerRoman"][i % 3] : "bullet"}"/><w:lvlText w:val="${type === "orderedList" ? `%${i + 1}.` : ["•", "◦", "▪"][i % 3]}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${540 * (i + 1)}" w:hanging="360"/></w:pPr></w:lvl>`).join("");
  const line = (words, jc = "center") => para(`<w:r><w:rPr><w:color w:val="6B7280"/><w:sz w:val="18"/></w:rPr><w:t xml:space="preserve">${esc(words)}</w:t></w:r>`, { jc });
  const number = para('<w:r><w:rPr><w:color w:val="6B7280"/><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>', { jc: "right" });
  const mime = { png: "image/png", jpeg: "image/jpeg", gif: "image/gif" };
  const part = (name, type) => `<Override PartName="/word/${name}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${type}+xml"/>`;

  return createZip([
    { name: "[Content_Types].xml", data: `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${Object.entries(mime).map(([ext, type]) => `<Default Extension="${ext}" ContentType="${type}"/>`).join("")}${part("document", "document.main")}${part("styles", "styles")}${part("numbering", "numbering")}${part("footnotes", "footnotes")}${part("header1", "header")}${part("footer1", "footer")}</Types>` },
    { name: "_rels/.rels", data: `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/></Relationships>` },
    { name: "word/document.xml", data: `${HEAD}<w:document ${NS}><w:body>${body}<w:sectPr><w:headerReference w:type="default" r:id="rId4"/><w:footerReference w:type="default" r:id="rId5"/><w:pgSz w:w="${twips(page.width)}" w:h="${twips(page.height)}"${page.width > page.height ? ' w:orient="landscape"' : ""}/><w:pgMar w:top="${twips(page.margin)}" w:right="${twips(page.margin)}" w:bottom="${twips(page.margin)}" w:left="${twips(page.margin)}" w:header="400" w:footer="400" w:gutter="0"/><w:cols w:num="${Number(prefs.columns) || 1}" w:space="420"/></w:sectPr></w:body></w:document>` },
    { name: "word/_rels/document.xml.rels", data: `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${["styles", "numbering", "footnotes", "header1", "footer1"].map((name, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/${name.replace("1", "")}" Target="${name}.xml"/>`).join("")}${media.map((item, i) => `<Relationship Id="rIdM${i + 1}" Type="${REL}/image" Target="media/image${i + 1}.${item.type}"/>`).join("")}${links.map((href, i) => `<Relationship Id="rIdL${i + 1}" Type="${REL}/hyperlink" Target="${esc(href)}" TargetMode="External"/>`).join("")}</Relationships>` },
    { name: "word/styles.xml", data: `${HEAD}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${face}" w:hAnsi="${face}" w:cs="${face}"/><w:sz w:val="${size}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="${Math.round((Number(prefs.lineHeight) || 1.5) * 200)}" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${heading(1, 1.6)}${heading(2, 1.32)}${heading(3, 1.12)}<w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:pPr><w:pBdr><w:left w:val="single" w:sz="12" w:space="10" w:color="A99AF5"/></w:pBdr><w:ind w:left="300"/></w:pPr><w:rPr><w:i/><w:color w:val="6B7280"/></w:rPr></w:style></w:styles>` },
    { name: "word/numbering.xml", data: `${HEAD}<w:numbering ${NS}>${lists.map((type, i) => `<w:abstractNum w:abstractNumId="${i + 1}"><w:multiLevelType w:val="multilevel"/>${levels(type)}</w:abstractNum>`).join("")}${lists.map((_, i) => `<w:num w:numId="${i + 1}"><w:abstractNumId w:val="${i + 1}"/></w:num>`).join("")}</w:numbering>` },
    { name: "word/footnotes.xml", data: `${HEAD}<w:footnotes ${NS}><w:footnote w:type="separator" w:id="-1"><w:p><w:r><w:separator/></w:r></w:p></w:footnote><w:footnote w:type="continuationSeparator" w:id="0"><w:p><w:r><w:continuationSeparator/></w:r></w:p></w:footnote>${foot}</w:footnotes>` },
    { name: "word/header1.xml", data: `${HEAD}<w:hdr ${NS}>${prefs.headerTemplate === "none" ? "<w:p/>" : line(prefs.header || title)}</w:hdr>` },
    { name: "word/footer1.xml", data: `${HEAD}<w:ftr ${NS}>${prefs.footerTemplate !== "none" && prefs.footer ? line(prefs.footer) : ""}${prefs.pageNumbers === false ? "<w:p/>" : number}</w:ftr>` },
    ...media.map((item, i) => ({ name: `word/media/image${i + 1}.${item.type}`, data: item.bytes })),
  ]);
}
