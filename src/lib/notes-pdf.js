import { notesFileName, notesSummary } from "./meet-notes.js";
import { fitsStandardFont, isRightToLeft, wrapText } from "./text-wrap.js";

// Meeting notes as an A4 PDF, in any script. The fonts built into PDF only cover
// Western European letters, so those lines are real, selectable text, and every
// other line is drawn by the browser, which shapes Arabic, Hindi or Chinese
// properly, and placed as a sharp picture.

const PAGE = { width: 595.28, height: 841.89, margin: 48 };
const WIDTH = PAGE.width - PAGE.margin * 2;
const BOTTOM = PAGE.height - 56;
const SCALE = 3;
const INK = "#1a1a1f";
const MUTED = "#667085";
const VIOLET = "#6d3bff";
const FONTS = '"Helvetica Neue", Arial, "Noto Sans", "Noto Sans Arabic", "Noto Sans Devanagari", "Noto Sans SC", sans-serif';

function createWriter(doc) {
  const canvas = typeof document === "undefined" ? null : document.createElement("canvas");
  const brush = canvas?.getContext("2d");
  let y = PAGE.margin;

  const room = (height) => {
    if (y + height <= BOTTOM) return;
    doc.addPage();
    y = PAGE.margin;
  };

  const drawn = (line, { size, bold, color, indent, rtl }) => {
    const height = size * 1.6;
    canvas.width = Math.ceil((WIDTH - indent) * SCALE);
    canvas.height = Math.ceil(height * SCALE);
    brush.fillStyle = "#ffffff";
    brush.fillRect(0, 0, canvas.width, canvas.height);
    brush.scale(SCALE, SCALE);
    brush.font = `${bold ? 700 : 400} ${size}px ${FONTS}`;
    brush.fillStyle = color;
    brush.textBaseline = "alphabetic";
    brush.direction = rtl ? "rtl" : "ltr";
    brush.textAlign = rtl ? "right" : "left";
    brush.fillText(line, rtl ? WIDTH - indent : 0, size * 1.15);
    doc.addImage(canvas.toDataURL("image/png"), "PNG", PAGE.margin + indent, y, WIDTH - indent, height, undefined, "FAST");
  };

  // Writes a paragraph, measured with the same fonts it is drawn in.
  const write = (text, { size = 10.5, bold = false, color = INK, indent = 0, gap = 0, keep = 0 } = {}) => {
    const value = String(text || "").trim();
    if (!value) return;
    const plain = fitsStandardFont(value) || !brush;
    const style = { size, bold, color, indent, rtl: isRightToLeft(value) };
    const height = size * (plain ? 1.4 : 1.6);

    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    if (!plain) brush.font = `${bold ? 700 : 400} ${size}px ${FONTS}`;
    const measure = plain ? (part) => doc.getTextWidth(part) : (part) => brush.measureText(part).width;
    // Drawing resizes the canvas and resets its font, so measure everything first.
    const rows = wrapText(value, WIDTH - indent - 1, measure);

    room(height + keep);
    for (const row of rows) {
      room(height);
      if (plain) {
        doc.setTextColor(color);
        doc.text(row, PAGE.margin + indent, y + size);
      } else {
        drawn(row, style);
      }
      y += height;
    }
    y += gap;
  };

  const rule = () => {
    doc.setDrawColor("#e4e7ec");
    doc.line(PAGE.margin, y, PAGE.margin + WIDTH, y);
    y += 14;
  };

  return { write, rule };
}

export async function notesPdf(notes) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true });
  const { write, rule } = createWriter(doc);

  write("ReflectIQ Meet · Meeting notes", { size: 9, bold: true, color: VIOLET, gap: 4 });
  write(notes.title, { size: 18, bold: true, gap: 4 });
  write(notesSummary(notes), { size: 9.5, color: MUTED, gap: 2 });
  if (notes.participants.length) {
    write(`Participants: ${notes.participants.join(", ")}`, { size: 9.5, color: MUTED });
  }
  rule();

  for (const [index, line] of notes.lines.entries()) {
    // `keep` stops a name being left alone at the foot of a page.
    write([line.time, line.author].filter(Boolean).join("  ·  "), { size: 9, bold: true, color: VIOLET, keep: 18 });
    write(line.text, { gap: line.original ? 1 : 8 });
    if (line.original) write(`Original: ${line.original}`, { size: 9, color: MUTED, indent: 12, gap: 8 });
    // A long meeting in a drawn script takes a while: let the page breathe.
    if (index % 40 === 39) await new Promise((resolve) => setTimeout(resolve));
  }

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(MUTED);
    doc.text(`Page ${page} of ${pages}`, PAGE.width / 2, PAGE.height - 28, { align: "center" });
  }
  return doc;
}

export async function downloadNotesPdf(notes) {
  const doc = await notesPdf(notes);
  doc.save(notesFileName(notes, "pdf"));
}
