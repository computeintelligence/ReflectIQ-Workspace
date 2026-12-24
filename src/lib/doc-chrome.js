// Header and footer designs for the printed sheet. Each one is a live preview of
// what prints: the page renders these same components, so nothing here is a
// picture of a layout the document never actually gets. Every design carries
// sample content — a name, an address, a contact line — which fills the fields
// when the author picks it and has not written their own yet.

export const HEADER_TEMPLATES = [
  { id: "none", label: "No header", note: "The page starts with the text" },
  {
    id: "minimal",
    label: "Minimal",
    note: "Title left, page number right",
    sample: { title: "The Quiet Hours", sub: "Chapter One" },
  },
  {
    id: "centered",
    label: "Centred title",
    note: "Small caps over a hairline",
    sample: { title: "The Quiet Hours", sub: "A novel by Amara Bello" },
  },
  {
    id: "letterhead",
    label: "Letterhead",
    note: "Logo, name and contact line",
    sample: { title: "Northwind Press", sub: "14 Harbour Lane, Lagos · hello@northwindpress.com" },
  },
  {
    id: "agency",
    label: "Agency letterhead",
    note: "Name left, address and contact right",
    sample: {
      title: "Meridian & Co.",
      sub: "12 Rue Verte, Paris\n+33 1 84 88 20 11\nhello@meridian.co",
    },
  },
  {
    id: "monogram",
    label: "Monogram",
    note: "Initials badge beside the name",
    sample: { title: "Studio Marrow", sub: "Brand and editorial design" },
  },
  {
    id: "masthead",
    label: "Masthead",
    note: "Name between two rules",
    sample: { title: "The Quiet Hours", sub: "Amara Bello · Issue 4 · Autumn" },
  },
  {
    id: "frame",
    label: "Framed letterhead",
    note: "Fine box around logo and contact",
    sample: { title: "Aster House", sub: "asterhouse.co · +234 801 555 0142" },
  },
  {
    id: "banner",
    label: "Image banner",
    note: "A full-width band above the text",
    sample: { title: "The Quiet Hours", sub: "Chapter One" },
  },
  {
    id: "band",
    label: "Tinted band",
    note: "Title on a soft band",
    sample: { title: "The Quiet Hours", sub: "Chapter One" },
  },
];

export const FOOTER_TEMPLATES = [
  { id: "none", label: "No footer", note: "Nothing under the text" },
  { id: "page", label: "Page number", note: "Centred, on its own" },
  {
    id: "rule",
    label: "Rule",
    note: "Text left, page number right",
    sample: { title: "© 2026 Amara Bello", sub: "All rights reserved" },
  },
  {
    id: "letterhead",
    label: "Letterhead",
    note: "Logo, copyright line, page number",
    sample: { title: "© 2026 Northwind Press", sub: "hello@northwindpress.com" },
  },
  {
    id: "contact",
    label: "Contact block",
    note: "Centred address and contact",
    sample: {
      title: "14 Harbour Lane, Lagos",
      sub: "hello@northwindpress.com · +234 801 555 0142",
    },
  },
  {
    id: "columns",
    label: "Three columns",
    note: "Copyright, contact and page number",
    sample: { title: "© 2026 Northwind Press", sub: "northwindpress.com" },
  },
  {
    id: "social",
    label: "Handle row",
    note: "Website and handles on one line",
    sample: { title: "northwindpress.com", sub: "@northwindpress" },
  },
  {
    id: "band",
    label: "Tinted band",
    note: "Text and page number on a band",
    sample: { title: "© 2026 Northwind Press", sub: "hello@northwindpress.com" },
  },
];

export const DEFAULT_HEADER = "minimal";
export const DEFAULT_FOOTER = "rule";

export const CHROME_ALIGNS = [
  { id: "left", label: "Left" },
  { id: "center", label: "Center" },
  { id: "right", label: "Right" },
];

export const CHROME_SIZES = [8, 9, 10, 11, 12, 14, 16];

export const CHROME_COLORS = ["", "#1a1a1f", "#6d4aff", "#1f6feb", "#0f766e", "#b91c1c", "#64748b"];

// Inline styles for the header and footer text, so the weight, slant, size,
// colour and alignment the author picks print exactly as chosen. Small previews
// in the gallery shrink with the sheet.
export function chromeStyles(prefs, prefix, compact = false) {
  const base = Number(prefs[`${prefix}Size`]) || 10;
  const factor = compact ? 0.55 : 1;
  const common = {
    fontWeight: prefs[`${prefix}Bold`] ? 700 : 400,
    fontStyle: prefs[`${prefix}Italic`] ? "italic" : "normal",
    color: prefs[`${prefix}Color`] || undefined,
    // Left unset the design keeps its own alignment; a pick overrides it.
    textAlign: prefs[`${prefix}Align`] || undefined,
  };
  return {
    title: { ...common, fontSize: `${Math.max(5, Math.round(base * factor))}px` },
    sub: { ...common, fontWeight: 400, fontSize: `${Math.max(5, Math.round((base - 1) * factor))}px` },
  };
}