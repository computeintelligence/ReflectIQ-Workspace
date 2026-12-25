// Turning what ReflectIQ writes into files a person can actually open: a
// designed PDF, a real .docx, a real .xlsx, and a deck the presentation studio
// can take over. Everything is built in the browser from plain strings, so no
// extra service is involved.

import { createZip } from "@/lib/export/zip";
import { blankSheet, refOf } from "@/lib/sheet";
import { resolveDeckTheme } from "@/lib/deck-theme";

const FALLBACK_ACCENT = "#3B5BD9";
const INK = [17, 24, 39];
const MUTED = [90, 100, 115];

export function accentOf(artifact) {
  const value = String(artifact?.accent || "");
  return /^#[0-9a-f]{6}$/i.test(value) ? value : FALLBACK_ACCENT;
}

function hexToRgb(hex) {
  const clean = accentOf({ accent: hex }).replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export function fileSlug(value) {
  return (
    String(value || "reflectiq")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "reflectiq"
  );
}

export function stripInline(text) {
  return String(text || "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
}

// The Markdown ReflectIQ writes, read as the blocks a page is made of.
export function blocksOf(markdown) {
  const blocks = [];
  for (const raw of String(markdown || "").replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) continue;

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      blocks.push({ type: `h${Math.min(heading[1].length, 3)}`, text: stripInline(heading[2]) });
      continue;
    }
    const bullet = /^\s*[-*+]\s+(.*)$/.exec(line);
    if (bullet) {
      blocks.push({ type: "li", text: stripInline(bullet[1]) });
      continue;
    }
    const numbered = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    if (numbered) {
      blocks.push({ type: "li", text: stripInline(numbered[1]) });
      continue;
    }
    const quote = /^>\s?(.*)$/.exec(line);
    if (quote) {
      blocks.push({ type: "quote", text: stripInline(quote[1]) });
      continue;
    }
    if (/^(---|\*\*\*|___)$/.test(line.trim())) {
      blocks.push({ type: "rule" });
      continue;
    }
    blocks.push({ type: "p", text: stripInline(line) });
  }
  return blocks;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

// ---------------------------------------------------------------------------
// PDF
// ---------------------------------------------------------------------------

export async function documentPdf(artifact) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 58;
  const width = pageW - margin * 2;
  const accent = hexToRgb(accentOf(artifact));
  // The typographic look the designer chose: modern is all sans, editorial sets
  // serif headings over a sans body, classic is serif throughout.
  const look = ["modern", "editorial", "classic"].includes(artifact?.look) ? artifact.look : "modern";
  const heading = look === "modern" ? "helvetica" : "times";
  const body = look === "classic" ? "times" : "helvetica";

  // Cover: an accent band, the title, the one-line summary.
  pdf.setFillColor(...accent);
  pdf.rect(0, 0, pageW, 10, "F");
  pdf.rect(margin, 132, 56, 4, "F");

  pdf.setTextColor(...INK);
  pdf.setFont(heading, "bold");
  pdf.setFontSize(30);
  const titleLines = pdf.splitTextToSize(artifact.title || "Untitled", width);
  pdf.text(titleLines, margin, 108);

  let cursor = 108 + titleLines.length * 34;
  if (artifact.summary) {
    pdf.setFont(body, "normal");
    pdf.setFontSize(12);
    pdf.setTextColor(...MUTED);
    const summaryLines = pdf.splitTextToSize(artifact.summary, width - 30);
    pdf.text(summaryLines, margin, cursor + 16);
    cursor += 16 + summaryLines.length * 17;
  }

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(...MUTED);
  pdf.text(
    `Prepared with ReflectIQ Workspace · ${new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })}`,
    margin,
    pageH - 46
  );

  // Body.
  pdf.addPage();
  let page = 1;
  let y = 0;

  const drawHeader = () => {
    pdf.setFillColor(...accent);
    pdf.rect(0, 0, pageW, 6, "F");
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(...MUTED);
    pdf.text(String(artifact.title || "").toUpperCase().slice(0, 74), margin, 34);
  };

  const drawFooter = () => {
    pdf.setDrawColor(226, 232, 240);
    pdf.setLineWidth(0.6);
    pdf.line(margin, pageH - 44, pageW - margin, pageH - 44);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(...MUTED);
    pdf.text(String(page), pageW - margin, pageH - 28, { align: "right" });
  };

  drawHeader();
  drawFooter();
  y = 72;

  const room = (space) => {
    if (y + space <= pageH - 62) return;
    pdf.addPage();
    page += 1;
    drawHeader();
    drawFooter();
    y = 72;
  };

  for (const block of blocksOf(artifact.markdown)) {
    if (block.type === "rule") {
      room(24);
      pdf.setDrawColor(...accent);
      pdf.setLineWidth(1.4);
      pdf.line(margin, y, margin + 90, y);
      y += 22;
      continue;
    }

    if (block.type === "h1" || block.type === "h2" || block.type === "h3") {
      const size = block.type === "h1" ? 19 : block.type === "h2" ? 15 : 12.5;
      const space = block.type === "h1" ? 26 : 20;
      pdf.setFont(heading, "bold");
      pdf.setFontSize(size);
      pdf.setTextColor(...(block.type === "h3" ? accent : INK));
      const lines = pdf.splitTextToSize(block.text, width);
      room(lines.length * (size + 5) + space);
      y += space * 0.6;
      pdf.text(lines, margin, y);
      y += lines.length * (size + 5) + 6;
      continue;
    }

    if (block.type === "li") {
      pdf.setFont(body, "normal");
      pdf.setFontSize(11.5);
      pdf.setTextColor(...INK);
      const lines = pdf.splitTextToSize(block.text, width - 22);
      room(lines.length * 17 + 6);
      pdf.setFillColor(...accent);
      pdf.circle(margin + 4, y - 3.5, 2.2, "F");
      pdf.text(lines, margin + 16, y);
      y += lines.length * 17 + 5;
      continue;
    }

    if (block.type === "quote") {
      pdf.setFont(body, "italic");
      pdf.setFontSize(11.5);
      pdf.setTextColor(...MUTED);
      const lines = pdf.splitTextToSize(block.text, width - 26);
      room(lines.length * 17 + 16);
      pdf.setDrawColor(...accent);
      pdf.setLineWidth(2);
      pdf.line(margin, y - 11, margin, y + lines.length * 17 - 12);
      pdf.text(lines, margin + 16, y);
      y += lines.length * 17 + 12;
      continue;
    }

    pdf.setFont(body, "normal");
    pdf.setFontSize(11.5);
    pdf.setTextColor(...INK);
    const lines = pdf.splitTextToSize(block.text, width);
    room(lines.length * 17 + 10);
    pdf.text(lines, margin, y);
    y += lines.length * 17 + 9;
  }

  return pdf;
}

export async function downloadPdf(artifact) {
  const pdf = await documentPdf(artifact);
  pdf.save(`${fileSlug(artifact.title)}.pdf`);
}

// ---------------------------------------------------------------------------
// DOCX
// ---------------------------------------------------------------------------

const esc = (value) =>
  String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function paragraph(text, { size = 22, bold = false, italic = false, color = "111827", indent = 0, before = 0, after = 120, line = 288, font = "" } = {}) {
  const face = font ? `<w:rFonts w:ascii="${font}" w:hAnsi="${font}"/>` : "";
  const run = `<w:rPr>${face}${bold ? "<w:b/>" : ""}${italic ? "<w:i/>" : ""}<w:sz w:val="${size}"/><w:color w:val="${color}"/></w:rPr>`;
  const props = `<w:pPr><w:spacing w:before="${before}" w:after="${after}" w:line="${line}" w:lineRule="auto"/>${
    indent ? `<w:ind w:left="${indent}"/>` : ""
  }<w:rPr>${face}${bold ? "<w:b/>" : ""}${italic ? "<w:i/>" : ""}<w:sz w:val="${size}"/><w:color w:val="${color}"/></w:rPr></w:pPr>`;
  return `<w:p>${props}<w:r>${run}<w:t xml:space="preserve">${esc(text)}</w:t></w:r></w:p>`;
}

export function documentDocx(artifact) {
  const accent = accentOf(artifact).replace("#", "").toUpperCase();
  const look = ["modern", "editorial", "classic"].includes(artifact?.look) ? artifact.look : "modern";
  const heading = look === "modern" ? "Calibri" : "Georgia";
  const bodyFont = look === "classic" ? "Georgia" : "Calibri";
  const body = [];

  body.push(paragraph(artifact.title || "Untitled", { size: 44, bold: true, after: 140, font: heading }));
  if (artifact.summary)
    body.push(paragraph(artifact.summary, { size: 24, color: "4B5563", after: 280, font: bodyFont }));

  for (const block of blocksOf(artifact.markdown)) {
    if (block.type === "h1") body.push(paragraph(block.text, { size: 32, bold: true, before: 260, after: 110, font: heading }));
    else if (block.type === "h2") body.push(paragraph(block.text, { size: 27, bold: true, before: 220, after: 90, font: heading }));
    else if (block.type === "h3")
      body.push(paragraph(block.text, { size: 23, bold: true, color: accent, before: 180, after: 70, font: heading }));
    else if (block.type === "li") body.push(paragraph(`•  ${block.text}`, { size: 22, indent: 340, after: 60, font: bodyFont }));
    else if (block.type === "quote")
      body.push(paragraph(block.text, { size: 22, italic: true, color: "4B5563", indent: 340, after: 140, font: bodyFont }));
    else if (block.type === "rule")
      body.push(
        `<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="8" w:space="2" w:color="${accent}"/></w:pBdr><w:spacing w:before="160" w:after="160"/></w:pPr></w:p>`
      );
    else body.push(paragraph(block.text, { size: 22, after: 130, font: bodyFont }));
  }

  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body.join(
    ""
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

// ---------------------------------------------------------------------------
// XLSX
// ---------------------------------------------------------------------------

const columnName = (index) => {
  let name = "";
  let value = index;
  while (value >= 0) {
    name = String.fromCharCode(65 + (value % 26)) + name;
    value = Math.floor(value / 26) - 1;
  }
  return name;
};

export function sheetXlsx(artifact) {
  const headers = (artifact?.sheet?.headers || []).map((value) => String(value ?? ""));
  const rows = (artifact?.sheet?.rows || []).map((row) => (Array.isArray(row) ? row : [row]));
  const all = [headers, ...rows].filter((row) => row.length);
  const accent = accentOf(artifact).replace("#", "").toUpperCase();

  const widths = [];
  const columns = Math.max(headers.length, ...rows.map((row) => row.length), 1);
  for (let index = 0; index < columns; index += 1) {
    const longest = Math.max(
      ...all.map((row) => String(row[index] ?? "").length),
      10
    );
    widths.push(`<col min="${index + 1}" max="${index + 1}" width="${Math.min(longest + 3, 48)}" customWidth="1"/>`);
  }

  const rowXml = all
    .map((row, rowIndex) => {
      const rowCells = [];
      row.forEach((value, colIndex) => {
        const ref = `${columnName(colIndex)}${rowIndex + 1}`;
        const raw = value == null ? "" : String(value);
        const numeric = raw.trim() !== "" && /^-?[\d.,\s]+$/.test(raw) && !Number.isNaN(Number(raw.replace(/[, ]/g, "")));
        const style = rowIndex === 0 ? 1 : 0;
        if (numeric) rowCells.push(`<c r="${ref}" s="${style}"><v>${Number(raw.replace(/[, ]/g, ""))}</v></c>`);
        else if (raw !== "")
          rowCells.push(`<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${esc(raw)}</t></is></c>`);
      });
      return `<row r="${rowIndex + 1}">${rowCells.join("")}</row>`;
    })
    .join("");

  const worksheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>${widths.join(
    ""
  )}</cols><sheetData>${rowXml}</sheetData></worksheet>`;

  const files = [
    {
      name: "[Content_Types].xml",
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    },
    {
      name: "_rels/.rels",
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    },
    {
      name: "xl/workbook.xml",
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${esc(
        String(artifact?.sheet?.name || "Sheet1").slice(0, 28) || "Sheet1"
      )}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    },
    {
      name: "xl/styles.xml",
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><color theme="1"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF${accent}"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs></styleSheet>`,
    },
    { name: "xl/worksheets/sheet1.xml", data: worksheet },
  ];

  return new Blob([createZip(files)], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

export function downloadXlsx(artifact) {
  downloadBlob(sheetXlsx(artifact), `${fileSlug(artifact.title)}.xlsx`);
}

// ---------------------------------------------------------------------------
// Snapshots for the studios
// ---------------------------------------------------------------------------

export function deckSnapshot(artifact) {
  const theme = { ...resolveDeckTheme("violet"), accent: accentOf(artifact) };
  const slides = (artifact.slides || []).map((slide, index) => {
    const bullets = Array.isArray(slide.bullets)
      ? slide.bullets
      : String(slide.bullets || slide.body || "")
          .split("\n")
          .filter(Boolean);
    return {
      layout: index === 0 ? "title" : slide.layout === "section" ? "section" : bullets.length ? "bullets" : "title",
      title: slide.title || "",
      body: bullets.join("\n"),
      image_url: "",
      background: "#ffffff",
      color: "#1a1a1f",
    };
  });

  return { theme, slides };
}

export function sheetSnapshot(artifact) {
  const sheet = blankSheet(artifact?.sheet?.name || "Sheet1");
  const headers = (artifact?.sheet?.headers || []).map((value) => String(value ?? ""));
  const rows = (artifact?.sheet?.rows || []).map((row) => (Array.isArray(row) ? row : [row]));
  const all = [headers, ...rows].filter((row) => row.length);

  all.forEach((row, rowIndex) => {
    row.forEach((value, colIndex) => {
      const raw = value == null ? "" : String(value).trim();
      if (!raw) return;
      const numeric = /^-?[\d.,\s]+$/.test(raw) && !Number.isNaN(Number(raw.replace(/[, ]/g, "")));
      sheet.cells[refOf(rowIndex, colIndex)] = {
        v: numeric ? Number(raw.replace(/[, ]/g, "")) : raw,
        ...(rowIndex === 0 ? { s: { b: true } } : {}),
      };
    });
  });

  const cols = Math.max(headers.length, ...rows.map((row) => row.length), 4) + 2;
  return {
    sheets: [{ ...sheet, rows: Math.max(all.length + 10, 40), cols }],
    active: 0,
    names: {},
  };
}