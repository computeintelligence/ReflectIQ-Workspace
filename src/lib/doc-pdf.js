// The designed PDF ReflectIQ hands over: a typographic cover, numbered sections,
// generous measure, pull quotes and real tables — set in embedded fonts so it
// looks the same on every screen and prints cleanly.

import { blocksOf, inlineRuns, stripInline } from "@/lib/doc-blocks";
import { registerDocFonts } from "@/lib/doc-fonts";
import { accentOf } from "@/lib/reflectiq-files";

const PAGE = { w: 595.28, h: 841.89, m: 56, top: 96, bottom: 64 };
const INK = [24, 27, 34];
const QUIET = [74, 80, 92];
const MUTED = [110, 117, 130];
const HAIR = [227, 231, 237];

const rgbOf = (hex) => {
  const value = accentOf({ accent: hex }).replace("#", "");
  return [0, 2, 4].map((start) => parseInt(value.slice(start, start + 2), 16));
};
const tint = (rgb, ratio) => rgb.map((channel) => Math.round(channel + (255 - channel) * ratio));
const deep = (rgb, ratio) => rgb.map((channel) => Math.round(channel * (1 - ratio)));
const isLight = (rgb) => (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255 > 0.64;
const lookOf = (artifact) => (["modern", "editorial", "classic"].includes(artifact?.look) ? artifact.look : "modern");

const today = () =>
  new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

export async function documentPdf(artifact) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "pt", format: "a4", compress: true });
  const embedded = await registerDocFonts(pdf);

  const sans = embedded ? "DocSans" : "helvetica";
  const serif = embedded ? "DocSerif" : "times";
  const look = lookOf(artifact);
  const heading = look === "modern" ? sans : serif;
  const body = look === "classic" ? serif : sans;
  const accent = rgbOf(artifact?.accent);
  const onAccent = isLight(accent) ? INK : [255, 255, 255];
  const summaryTint = isLight(accent) ? deep(accent, 0.42) : tint(accent, 0.74);
  const W = PAGE.w;
  const H = PAGE.h;
  const M = PAGE.m;
  const width = W - M * 2;
  const title = stripInline(artifact?.title) || "Untitled";
  const summary = stripInline(artifact?.summary);
  const blocks = blocksOf(artifact?.markdown);
  // The cover already carries the title, so a leading "# Title" is not set twice.
  if (blocks[0]?.type === "h1" && !blocks.slice(1).some((block) => block.type === "h1")) blocks.shift();
  const sections = blocks.filter((block) => block.type === "h2").map((block) => block.text);
  const cover = isLight(accent) ? deep(accent, 0.18) : accent;

  const setFont = (family, style, size, color, space = 0) => {
    pdf.setFont(family, style);
    pdf.setFontSize(size);
    pdf.setCharSpace(space);
    pdf.setTextColor(...color);
  };

  const plainLines = (text, maxWidth, family, style, size) => {
    pdf.setFont(family, style);
    pdf.setFontSize(size);
    pdf.setCharSpace(0);
    return pdf.splitTextToSize(String(text || ""), maxWidth);
  };

  // The cover never grows past its band: a long title or summary is trimmed
  // rather than left running off the page.
  const fitted = (lines, max) => {
    if (lines.length <= max) return lines;
    const shown = lines.slice(0, max);
    shown[max - 1] = `${shown[max - 1].replace(/[\s.,;:]+$/, "")}…`;
    return shown;
  };

  const measure = (text, family, style, size) => {
    pdf.setFont(family, style);
    pdf.setFontSize(size);
    return pdf.getTextWidth(text);
  };

  // Lays a paragraph out with its bold and italic words kept, line by line.
  const richLines = (text, maxWidth, family, size, base = "normal") => {
    const tokens = [];
    for (const run of inlineRuns(text)) {
      const style = run.bold ? "bold" : run.italic ? "italic" : base;
      for (const piece of run.text.split(/(\s+)/)) {
        if (!piece) continue;
        tokens.push({ text: piece, space: /^\s+$/.test(piece), style, w: measure(piece, family, style, size) });
      }
    }

    const lines = [];
    let line = [];
    let used = 0;
    const flush = () => {
      while (line.length && line[line.length - 1].space) {
        used -= line[line.length - 1].w;
        line.pop();
      }
      lines.push({ tokens: line, width: used });
      line = [];
      used = 0;
    };

    for (const token of tokens) {
      if (token.space) {
        if (!line.length) continue;
        line.push(token);
        used += token.w;
        continue;
      }
      if (line.length && used + token.w > maxWidth + 0.2) flush();
      if (token.w > maxWidth) {
        let chunk = "";
        let chunkWidth = 0;
        for (const character of token.text) {
          const nextWidth = chunkWidth + measure(character, family, token.style, size);
          if (chunk && nextWidth > maxWidth) {
            lines.push({ tokens: [{ text: chunk, style: token.style, w: chunkWidth }], width: chunkWidth });
            chunk = character;
            chunkWidth = measure(character, family, token.style, size);
          } else {
            chunk += character;
            chunkWidth = nextWidth;
          }
        }
        if (chunk) {
          line.push({ text: chunk, style: token.style, w: chunkWidth });
          used = chunkWidth;
        }
        continue;
      }
      line.push(token);
      used += token.w;
    }
    if (line.length) flush();
    return lines.length ? lines : [{ tokens: [], width: 0 }];
  };

  const drawRich = (line, x, y, family, size, color) => {
    let cursor = x;
    for (const token of line.tokens) {
      pdf.setFont(family, token.style || "normal");
      pdf.setFontSize(size);
      pdf.setCharSpace(0);
      pdf.setTextColor(...color);
      pdf.text(token.text, cursor, y);
      cursor += token.w;
    }
  };

  const contents = (x, y, maxWidth, { center = false, label = "IN THIS DOCUMENT" } = {}) => {
    if (!sections.length) return y;
    const items = sections.slice(0, 10);
    if (center) {
      setFont(sans, "bold", 7.6, accent, 2.2);
      pdf.text(label, W / 2, y, { align: "center" });
      pdf.setCharSpace(0);
      y += 24;
      items.forEach((item, index) => {
        setFont(sans, "bold", 8, accent, 1.2);
        pdf.text(String(index + 1).padStart(2, "0"), x, y);
        pdf.setCharSpace(0);
        setFont(body, "normal", 10.2, INK);
        pdf.text(plainLines(item, maxWidth - 34, body, "normal", 10.2)[0] || "", x + 26, y);
        y += 21;
      });
      return y;
    }
    setFont(sans, "bold", 7.6, accent, 2.2);
    pdf.text(label, x, y);
    pdf.setCharSpace(0);
    y += 24;
    items.forEach((item, index) => {
      setFont(sans, "bold", 8, accent, 1.2);
      pdf.text(String(index + 1).padStart(2, "0"), x, y);
      pdf.setCharSpace(0);
      setFont(body, "normal", 10.2, INK);
      pdf.text(plainLines(item, maxWidth - 34, body, "normal", 10.2)[0] || "", x + 26, y);
      y += 21;
    });
    return y;
  };

  const coverFooter = (color = MUTED) => {
    pdf.setDrawColor(...HAIR);
    pdf.setLineWidth(0.5);
    pdf.line(M, H - 64, W - M, H - 64);
    setFont(sans, "normal", 7.6, color);
    pdf.text(`Prepared with ReflectIQ Workspace · ${today()}`, M, H - 48);
  };

  // --- Cover -------------------------------------------------------------
  pdf.setFillColor(255, 255, 255);
  pdf.rect(0, 0, W, H, "F");

  if (look === "modern") {
    const band = 360;
    pdf.setFillColor(...accent);
    pdf.rect(0, 0, W, band, "F");
    pdf.setFillColor(...deep(accent, 0.22));
    pdf.rect(0, band, W, 3, "F");

    setFont(sans, "bold", 8, onAccent, 2.2);
    pdf.text("REFLECTIQ", M, 62);
    setFont(sans, "normal", 7.6, onAccent, 1.4);
    pdf.text(today().toUpperCase(), W - M, 62, { align: "right" });
    pdf.setCharSpace(0);

    const titleLines = fitted(plainLines(title, width - 20, heading, "bold", 31), 4);
    let y = 128;
    setFont(heading, "bold", 31, onAccent);
    pdf.text(titleLines, M, y);
    y += (titleLines.length - 1) * 36 + 22;
    pdf.setFillColor(...onAccent);
    pdf.rect(M, y, 52, 3, "F");
    y += 26;

    if (summary) {
      const summaryLines = fitted(plainLines(summary, width - 70, body, "normal", 11.4), 4);
      setFont(body, "normal", 11.4, summaryTint);
      pdf.text(summaryLines, M, y);
    }

    contents(M, band + 58, width);
    coverFooter();
  } else if (look === "editorial") {
    pdf.setDrawColor(...accent);
    pdf.setLineWidth(1.1);
    pdf.line(M, 60, W - M, 60);
    pdf.setLineWidth(0.4);
    pdf.line(M, 66, W - M, 66);

    setFont(sans, "bold", 7.8, accent, 2.6);
    pdf.text("REFLECTIQ WORKSPACE", M, 92);

    const titleLines = fitted(plainLines(title, width - 60, heading, "bold", 33), 4);
    let y = 156;
    setFont(heading, "bold", 33, INK);
    pdf.text(titleLines, M, y);
    y += (titleLines.length - 1) * 38 + 24;
    pdf.setFillColor(...accent);
    pdf.rect(M, y, 46, 2.6, "F");
    y += 28;

    if (summary) {
      const summaryLines = fitted(plainLines(summary, width - 90, body, "normal", 11.6), 4);
      setFont(body, "normal", 11.6, QUIET);
      pdf.text(summaryLines, M, y);
      y += summaryLines.length * 18 + 34;
    } else {
      y += 20;
    }

    contents(M, Math.max(y, 430), width - 20);

    pdf.setDrawColor(...accent);
    pdf.setLineWidth(0.8);
    pdf.line(M, H - 78, W - M, H - 78);
    pdf.setLineWidth(0.3);
    pdf.line(M, H - 72, W - M, H - 72);
    setFont(sans, "normal", 7.6, MUTED);
    pdf.text(`Prepared with ReflectIQ Workspace · ${today()}`, M, H - 54);
  } else {
    pdf.setDrawColor(...tint(accent, 0.5));
    pdf.setLineWidth(0.9);
    pdf.rect(38, 38, W - 76, H - 76);
    pdf.setDrawColor(...accent);
    pdf.setLineWidth(1.6);
    pdf.line(38, 176, W - 38, 176);
    pdf.setLineWidth(0.5);
    pdf.line(38, 183, W - 38, 183);

    setFont(sans, "bold", 7.6, accent, 3);
    pdf.text("REFLECTIQ WORKSPACE", W / 2, 92, { align: "center" });
    pdf.setCharSpace(0);

    const titleLines = fitted(plainLines(title, width - 70, heading, "bold", 32), 4);
    let y = 138;
    setFont(heading, "bold", 32, INK);
    pdf.text(titleLines, W / 2, y, { align: "center" });
    y = 176 + (titleLines.length - 1) * 34 + 44;

    if (summary) {
      const summaryLines = fitted(plainLines(summary, width - 110, body, "normal", 11.2), 4);
      setFont(body, "normal", 11.2, QUIET);
      pdf.text(summaryLines, W / 2, y, { align: "center" });
      y += summaryLines.length * 17 + 26;
    }

    contents(W / 2 - 110, Math.max(y, 400), 220, { center: true });

    pdf.setDrawColor(...tint(accent, 0.5));
    pdf.setLineWidth(0.5);
    pdf.line(38, H - 78, W - 38, H - 78);
    setFont(sans, "normal", 7.6, MUTED);
    pdf.text(`Prepared with ReflectIQ Workspace · ${today()}`, W / 2, H - 54, { align: "center" });
  }

  // --- Body --------------------------------------------------------------
  const drawHeader = () => {
    pdf.setFillColor(...accent);
    pdf.rect(0, 0, W, 3, "F");
    setFont(sans, "bold", 7, MUTED, 1.2);
    pdf.text(title.toUpperCase().slice(0, 64), M, 38);
    pdf.setCharSpace(0);
    setFont(sans, "normal", 7, MUTED, 1);
    pdf.text("REFLECTIQ WORKSPACE", W - M, 38, { align: "right" });
    pdf.setCharSpace(0);
    pdf.setDrawColor(...HAIR);
    pdf.setLineWidth(0.5);
    pdf.line(M, 50, W - M, 50);
  };

  if (blocks.length) {
    pdf.addPage();
    drawHeader();
    let y = PAGE.top;
    let section = 0;

    const room = (space) => {
      if (y + space <= H - PAGE.bottom) return;
      pdf.addPage();
      drawHeader();
      y = PAGE.top;
    };

    for (const block of blocks) {
      if (block.type === "rule") {
        room(24);
        pdf.setDrawColor(...accent);
        pdf.setLineWidth(0.9);
        pdf.line(M, y - 4, M + width, y - 4);
        y += 18;
        continue;
      }

      if (block.type === "h1" || block.type === "h2") {
        const numbered = block.type === "h2";
        if (numbered) section += 1;
        const size = numbered ? 16.5 : 21;
        const lines = plainLines(block.text, width - 10, heading, "bold", size);
        const lead = numbered ? 17 : 0;
        const height = lead + (lines.length - 1) * (size + 4) + 30;
        room(height + 26);
        y += numbered ? 20 : 24;
        if (numbered) {
          setFont(sans, "bold", 8, accent, 1.9);
          pdf.text(String(section).padStart(2, "0"), M, y);
          pdf.setCharSpace(0);
        }
        setFont(heading, "bold", size, INK);
        pdf.text(lines, M, y + lead);
        const underline = y + lead + (lines.length - 1) * (size + 4) + 9;
        pdf.setFillColor(...accent);
        pdf.rect(M, underline, 34, 1.7, "F");
        y = underline + 20;
        continue;
      }

      if (block.type === "h3") {
        const lines = plainLines(block.text.toUpperCase(), width, sans, "bold", 8.8);
        room(lines.length * 12 + 22);
        y += 14;
        setFont(sans, "bold", 8.8, accent, 1.3);
        lines.forEach((line, index) => pdf.text(line, M, y + index * 12));
        pdf.setCharSpace(0);
        y += (lines.length - 1) * 12 + 13;
        continue;
      }

      if (block.type === "li" || block.type === "ol") {
        const indent = 18;
        const lines = richLines(block.text, width - indent, body, 10.5);
        room(lines.length * 15.6 + 7);
        if (block.type === "li") {
          pdf.setFillColor(...accent);
          pdf.circle(M + 3.4, y - 3.4, 1.9, "F");
        } else {
          setFont(sans, "bold", 9.4, accent);
          pdf.text(`${block.number}.`, M, y);
        }
        lines.forEach((line, index) => drawRich(line, M + indent, y + index * 15.6, body, 10.5, INK));
        y += (lines.length - 1) * 15.6 + 19;
        continue;
      }

      if (block.type === "quote") {
        const quoteFace = serif;
        const lines = richLines(block.text, width - 46, quoteFace, 11.4, "italic");
        const height = (lines.length - 1) * 17 + 34;
        room(height + 16);
        pdf.setFillColor(...tint(accent, 0.93));
        pdf.rect(M, y - 17, width, height, "F");
        pdf.setFillColor(...accent);
        pdf.rect(M, y - 17, 2.6, height, "F");
        lines.forEach((line, index) => drawRich(line, M + 18, y + index * 17, quoteFace, 11.4, QUIET));
        y += height + 15;
        continue;
      }

      if (block.type === "table") {
        const columns = Math.max(1, block.headers.length);
        const rows = block.rows.map((row) => Array.from({ length: columns }, (_, index) => row[index] ?? ""));
        const weights = block.headers.map((header, index) =>
          Math.max(
            9,
            Math.min(44, Math.max(String(header).length, ...rows.map((row) => String(row[index] || "").length))),
          ),
        );
        const totalWeight = weights.reduce((sum, value) => sum + value, 0) || 1;
        const columnWidths = weights.map((value) => Math.max(44, (value / totalWeight) * width));
        const fit = width / columnWidths.reduce((sum, value) => sum + value, 0);
        const widths = columnWidths.map((value) => value * fit);
        const lefts = widths.map((_, index) => widths.slice(0, index).reduce((sum, value) => sum + value, 0));

        const headerCells = block.headers.map((header, index) =>
          richLines(header, widths[index] - 16, body, 8.8, "bold"),
        );
        const headerHeight = Math.max(...headerCells.map((lines) => lines.length)) * 12 + 16;

        const drawTableHead = () => {
          pdf.setFillColor(...tint(accent, 0.88));
          pdf.rect(M, y - 12, width, headerHeight, "F");
          headerCells.forEach((lines, index) => {
            lines.forEach((line, lineIndex) =>
              drawRich(line, M + lefts[index] + 8, y + lineIndex * 12, body, 8.8, deep(accent, 0.55)),
            );
          });
          y += headerHeight;
        };

        room(headerHeight + 30);
        drawTableHead();

        rows.forEach((row, rowIndex) => {
          const cells = row.map((cell, index) => richLines(cell, widths[index] - 16, body, 9.2));
          const rowHeight = Math.max(...cells.map((lines) => lines.length)) * 13 + 13;
          if (y + rowHeight > H - PAGE.bottom) {
            pdf.addPage();
            drawHeader();
            y = PAGE.top;
            drawTableHead();
          }
          if (rowIndex % 2 === 1) {
            pdf.setFillColor(...tint(accent, 0.97));
            pdf.rect(M, y - 10, width, rowHeight, "F");
          }
          cells.forEach((lines, index) => {
            lines.forEach((line, lineIndex) =>
              drawRich(line, M + lefts[index] + 8, y + lineIndex * 13, body, 9.2, INK),
            );
          });
          pdf.setDrawColor(...HAIR);
          pdf.setLineWidth(0.4);
          pdf.line(M, y + rowHeight - 11, M + width, y + rowHeight - 11);
          y += rowHeight;
        });
        y += 16;
        continue;
      }

      const lines = richLines(block.text, width, body, 10.5);
      room((lines.length - 1) * 16.5 + 24);
      lines.forEach((line, index) => drawRich(line, M, y + index * 16.5, body, 10.5, INK));
      y += (lines.length - 1) * 16.5 + 23;
    }
  }

  // --- Footers and page numbers -----------------------------------------
  const pages = pdf.getNumberOfPages();
  const bodyPages = Math.max(0, pages - 1);
  for (let page = 2; page <= pages; page += 1) {
    pdf.setPage(page);
    pdf.setDrawColor(...HAIR);
    pdf.setLineWidth(0.5);
    pdf.line(M, H - 46, W - M, H - 46);
    setFont(sans, "normal", 7.4, MUTED);
    pdf.text("ReflectIQ Workspace", M, H - 30);
    pdf.text(`Page ${page - 1} of ${bodyPages}`, W - M, H - 30, { align: "right" });
  }
  pdf.setPage(1);

  return pdf;
}

export async function downloadPdf(artifact) {
  const pdf = await documentPdf(artifact);
  pdf.save(`${String(artifact?.title || "reflectiq").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "reflectiq"}.pdf`);
}
