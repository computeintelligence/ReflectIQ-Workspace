// The .docx ReflectIQ hands over, designed to match the PDF: an accent eyebrow
// and title block, numbered section headings, real tables and quiet typography.

import { createZip } from "@/lib/export/zip";
import { blocksOf, inlineRuns } from "@/lib/doc-blocks";
import { accentOf, downloadBlob, fileSlug } from "@/lib/reflectiq-files";

const esc = (value) =>
  String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const rgbOf = (hex) => {
  const value = accentOf({ accent: hex }).replace("#", "");
  return [0, 2, 4].map((start) => parseInt(value.slice(start, start + 2), 16));
};
const isLight = (rgb) => (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255 > 0.64;

function run(text, { size = 21, bold = false, italic = false, color = "181B22", caps = false, spacing = 0, font = "" } = {}) {
  const face = font ? `<w:rFonts w:ascii="${font}" w:hAnsi="${font}"/>` : "";
  return `<w:r><w:rPr>${face}${bold ? "<w:b/>" : ""}${italic ? "<w:i/>" : ""}${
    caps ? "<w:caps/>" : ""
  }<w:sz w:val="${size}"/><w:color w:val="${color}"/>${
    spacing ? `<w:spacing w:val="${spacing}"/>` : ""
  }</w:rPr><w:t xml:space="preserve">${esc(text)}</w:t></w:r>`;
}

function runsOf(text, { size = 21, color = "181B22", font = "", italic = false } = {}) {
  return inlineRuns(text)
    .map((part) => run(part.text, { size, color, font, bold: part.bold, italic: part.italic || italic }))
    .join("");
}

function paragraph(content, { size = 21, bold = false, italic = false, color = "181B22", font = "", indent = 0, hanging = 0, before = 0, after = 120, line = 288, align = "", border = "", shade = "", caps = false, spacing = 0 } = {}) {
  const face = font ? `<w:rFonts w:ascii="${font}" w:hAnsi="${font}"/>` : "";
  const props = `<w:pPr><w:spacing w:before="${before}" w:after="${after}" w:line="${line}" w:lineRule="auto"/>${
    indent || hanging ? `<w:ind w:left="${indent}"${hanging ? ` w:hanging="${hanging}"` : ""}/>` : ""
  }${align ? `<w:jc w:val="${align}"/>` : ""}${border}${shade}<w:rPr>${face}${bold ? "<w:b/>" : ""}${
    italic ? "<w:i/>" : ""
  }<w:sz w:val="${size}"/><w:color w:val="${color}"/></w:rPr></w:pPr>`;
  const body = typeof content === "string" && content.startsWith("<w:r>") ? content : run(content, { size, bold, italic, color, font, caps, spacing });
  return `<w:p>${props}${body}</w:p>`;
}

const bottomRule = (color) => `<w:pBdr><w:bottom w:val="single" w:sz="12" w:space="6" w:color="${color}"/></w:pBdr>`;
const leftRule = (color) => `<w:pBdr><w:left w:val="single" w:sz="18" w:space="8" w:color="${color}"/></w:pBdr>`;

function table(headers, rows, { accent, rgb, heading }) {
  const columns = Math.max(1, headers.length);
  const widths = Array.from({ length: columns }, (_, index) => {
    const longest = Math.max(
      String(headers[index] || "").length,
      ...rows.map((row) => String(row[index] || "").length),
      8,
    );
    return Math.min(2800, Math.max(900, longest * 130));
  });
  const fill = isLight(rgb) ? "F2F4F8" : accent;
  const headColor = isLight(rgb) ? "181B22" : "FFFFFF";
  const grid = widths.map((value) => `<w:gridCol w:w="${value}"/>`).join("");

  const cell = (text, { head = false, index }) =>
    `<w:tc><w:tcPr><w:tcW w:w="${widths[index]}" w:type="dxa"/>${
      head ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : ""
    }</w:tcPr>${paragraph(runsOf(text, { size: 19, color: head ? headColor : "181B22", font: heading }), {
      size: 19,
      before: 70,
      after: 70,
      line: 264,
    })}</w:tc>`;

  const headerRow = `<w:tr>${headers.map((value, index) => cell(value, { head: true, index })).join("")}</w:tr>`;
  const bodyRows = rows
    .map((row) => `<w:tr>${Array.from({ length: columns }, (_, index) => cell(row[index] ?? "", { index })).join("")}</w:tr>`)
    .join("");

  return `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders>${["top", "left", "bottom", "right", "insideH", "insideV"]
    .map((side) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="E3E7ED"/>`)
    .join("")}</w:tblBorders><w:tblCellMar><w:left w:w="90" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${grid}</w:tblGrid>${headerRow}${bodyRows}</w:tbl><w:p><w:pPr><w:spacing w:after="140"/></w:pPr></w:p>`;
}

export function documentDocx(artifact) {
  const accent = accentOf(artifact).replace("#", "").toUpperCase();
  const accentRgb = rgbOf(artifact?.accent);
  const look = ["modern", "editorial", "classic"].includes(artifact?.look) ? artifact.look : "modern";
  const heading = look === "modern" ? "Calibri" : "Georgia";
  const bodyFont = look === "classic" ? "Georgia" : "Calibri";
  const body = [];

  body.push(paragraph("REFLECTIQ WORKSPACE", { size: 16, bold: true, color: accent, font: bodyFont, caps: true, spacing: 60, after: 160 }));
  body.push(paragraph(artifact.title || "Untitled", { size: 44, bold: true, font: heading, after: 80, line: 264 }));
  body.push(paragraph("", { size: 2, after: 220, border: bottomRule(accent) }));
  if (artifact.summary)
    body.push(paragraph(artifact.summary, { size: 23, color: "4A505C", after: 320, font: bodyFont, line: 300 }));

  let section = 0;
  const blocks = blocksOf(artifact.markdown);

  for (const [index, block] of blocks.entries()) {
    if (block.type === "h1") {
      if (index === 0) continue;
      body.push(paragraph(block.text, { size: 32, bold: true, font: heading, before: 320, after: 120, border: bottomRule(accent) }));
    } else if (block.type === "h2") {
      section += 1;
      const numbered = `<w:r><w:rPr><w:rFonts w:ascii="${bodyFont}" w:hAnsi="${bodyFont}"/><w:b/><w:sz w:val="18"/><w:color w:val="${accent}"/><w:spacing w:val="40"/></w:rPr><w:t xml:space="preserve">${String(
        section,
      ).padStart(2, "0")}  </w:t></w:r>`;
      body.push(
        paragraph(numbered + runsOf(block.text, { size: 30, font: heading }), {
          size: 30,
          bold: true,
          font: heading,
          before: 320,
          after: 140,
          border: bottomRule(accent),
        }),
      );
    } else if (block.type === "h3") {
      body.push(
        paragraph(block.text, { size: 20, bold: true, color: accent, font: bodyFont, caps: true, spacing: 30, before: 240, after: 90 }),
      );
    } else if (block.type === "li") {
      body.push(paragraph(runsOf(block.text, { size: 21, font: bodyFont }), { indent: 320, hanging: 220, after: 70, font: bodyFont }));
    } else if (block.type === "ol") {
      body.push(
        paragraph(runsOf(`${block.number}.  ${block.text}`, { size: 21, font: bodyFont }), {
          indent: 320,
          hanging: 220,
          after: 70,
          font: bodyFont,
        }),
      );
    } else if (block.type === "quote") {
      body.push(
        paragraph(runsOf(block.text, { size: 22, color: "4A505C", font: bodyFont, italic: true }), {
          indent: 320,
          after: 180,
          font: bodyFont,
          italic: true,
          color: "4A505C",
          border: leftRule(accent),
        }),
      );
    } else if (block.type === "rule") {
      body.push(paragraph("", { size: 2, before: 160, after: 200, border: bottomRule(accent) }));
    } else if (block.type === "table") {
      body.push(table(block.headers, block.rows, { accent, rgb: accentRgb, heading }));
    } else {
      body.push(paragraph(runsOf(block.text, { size: 21, font: bodyFont }), { size: 21, after: 150, font: bodyFont, line: 300 }));
    }
  }

  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body.join(
    "",
  )}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>`;

  const files = [
    {
      name: "[Content_Types].xml",
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`,
    },
    {
      name: "_rels/.rels",
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
    },
    { name: "word/document.xml", data: document },
  ];

  return new Blob([createZip(files)], {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
}

export function downloadDocx(artifact) {
  downloadBlob(documentDocx(artifact), `${fileSlug(artifact.title)}.docx`);
}
