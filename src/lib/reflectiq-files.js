// Turning what ReflectIQ writes into files a person can actually open: a real
// .xlsx and a deck the presentation studio can take over. The designed PDF and
// .docx live in doc-pdf.js and doc-docx.js.

import { createZip } from "@/lib/export/zip";
import { blankSheet, refOf } from "@/lib/sheet";
import { resolveDeckTheme } from "@/lib/deck-theme";

const FALLBACK_ACCENT = "#3B5BD9";

export function accentOf(artifact) {
  const value = String(artifact?.accent || "");
  return /^#[0-9a-f]{6}$/i.test(value) ? value : FALLBACK_ACCENT;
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
// XLSX
// ---------------------------------------------------------------------------

const esc = (value) =>
  String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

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
