// Page-layout presets for the book designer. A layout is stored on the book and
// drives the print/PDF view and the EPUB stylesheet, so a template is a real
// change to the finished book rather than a cosmetic preview.

export const PAGE_SIZES = {
  a5: { label: "A5 · 148 × 210 mm", print: "A5" },
  sixbynine: { label: "6 × 9 in · trade paperback", print: "6in 9in" },
  a4: { label: "A4 · 210 × 297 mm", print: "A4" },
  letter: { label: "Letter · 8.5 × 11 in", print: "letter" },
  ebook: { label: "Ebook · flowing pages", print: "" },
};

export const FONTS = {
  serif: { label: "Serif", stack: 'Georgia, "Times New Roman", serif' },
  garamond: { label: "Garamond", stack: 'Garamond, "EB Garamond", Georgia, serif' },
  sans: { label: "Sans", stack: '"Helvetica Neue", Helvetica, Arial, sans-serif' },
  humanist: { label: "Humanist", stack: 'Optima, "Segoe UI", Candara, sans-serif' },
  slab: { label: "Slab", stack: 'Rockwell, "Courier New", Georgia, serif' },
  mono: { label: "Mono", stack: 'ui-monospace, "SFMono-Regular", Menlo, monospace' },
};

export const OPENERS = [
  { value: "plain", label: "Plain title" },
  { value: "rule", label: "Rule above" },
  { value: "number", label: "Chapter number" },
  { value: "ornament", label: "Ornament" },
];

export const PAGE_NUMBERS = [
  { value: "none", label: "No page numbers" },
  { value: "center", label: "Centered footer" },
  { value: "outer", label: "Outer corners" },
];

export const RUNNING_HEADS = [
  { value: "none", label: "No running head" },
  { value: "title", label: "Book title" },
  { value: "author", label: "Author name" },
];

const BASE = {
  page: "a5",
  margin: 18,
  bodyFont: "serif",
  headingFont: "sans",
  bodySize: 11,
  lineHeight: 1.6,
  indent: 1.4,
  spacing: 0,
  justify: true,
  dropCap: false,
  opener: "plain",
  pageNumbers: "center",
  runningHead: "title",
};

export const TEMPLATES = [
  {
    id: "classic",
    label: "Classic novel",
    description: "Serif, indented paragraphs, an ornament at each chapter.",
    settings: { ...BASE, page: "a5", bodyFont: "serif", headingFont: "serif", bodySize: 11, lineHeight: 1.65, indent: 1.4, opener: "ornament" },
  },
  {
    id: "literary",
    label: "Literary",
    description: "Garamond body, a drop cap to open, generous margins and a centered folio.",
    settings: { ...BASE, page: "sixbynine", margin: 20, bodyFont: "garamond", headingFont: "serif", bodySize: 11.5, lineHeight: 1.72, indent: 1.5, spacing: 0, justify: true, dropCap: true, opener: "ornament", pageNumbers: "center", runningHead: "title" },
  },
  {
    id: "hardcover",
    label: "Hardcover",
    description: "Airy trade size, spaced paragraphs and the author's name in the running head.",
    settings: { ...BASE, page: "sixbynine", margin: 22, bodyFont: "serif", headingFont: "serif", bodySize: 11.5, lineHeight: 1.66, indent: 0, spacing: 0.75, justify: false, opener: "plain", pageNumbers: "outer", runningHead: "author" },
  },
  {
    id: "editorial",
    label: "Editorial",
    description: "Magazine-style pages: sans titles, justified text, a drop cap and outer folios.",
    settings: { ...BASE, page: "a4", margin: 22, bodyFont: "serif", headingFont: "sans", bodySize: 11, lineHeight: 1.6, indent: 0, spacing: 0.9, justify: true, dropCap: true, opener: "rule", pageNumbers: "outer", runningHead: "title" },
  },
  {
    id: "modern",
    label: "Modern trade",
    description: "Airy sans body, flush-left paragraphs, a rule above titles.",
    settings: { ...BASE, page: "sixbynine", bodyFont: "sans", headingFont: "sans", bodySize: 11, lineHeight: 1.7, indent: 0, spacing: 0.9, justify: false, opener: "rule", pageNumbers: "center" },
  },
  {
    id: "manuscript",
    label: "Manuscript",
    description: "Double-spaced, no indent — the format editors ask for.",
    settings: { ...BASE, page: "letter", margin: 25, bodyFont: "serif", headingFont: "serif", bodySize: 12, lineHeight: 2, indent: 0, spacing: 0, justify: false, opener: "number", pageNumbers: "none", runningHead: "none" },
  },
  {
    id: "workbook",
    label: "Workbook",
    description: "Room to breathe, spaced blocks, clear numbered chapters.",
    settings: { ...BASE, page: "a4", bodyFont: "humanist", headingFont: "humanist", bodySize: 11, lineHeight: 1.6, indent: 0, spacing: 1, justify: false, opener: "number", pageNumbers: "center" },
  },
  {
    id: "children",
    label: "Children's",
    description: "Large type, generous leading, short comfortable lines.",
    settings: { ...BASE, page: "a5", bodyFont: "humanist", headingFont: "humanist", bodySize: 14, lineHeight: 1.9, indent: 0, spacing: 1.1, justify: false, opener: "plain", pageNumbers: "center", runningHead: "none" },
  },
  {
    id: "largeprint",
    label: "Large print",
    description: "16 pt on wide leading for accessible reading, with a centered folio.",
    settings: { ...BASE, page: "a5", margin: 20, bodyFont: "humanist", headingFont: "sans", bodySize: 15, lineHeight: 2, indent: 0, spacing: 1.15, justify: false, opener: "number", pageNumbers: "center" },
  },
  {
    id: "brief",
    label: "Business brief",
    description: "A4, numbered chapters, tight spacing and the author in the footer head.",
    settings: { ...BASE, page: "a4", margin: 24, bodyFont: "humanist", headingFont: "sans", bodySize: 11, lineHeight: 1.6, indent: 0, spacing: 1.05, justify: false, opener: "number", pageNumbers: "outer", runningHead: "author" },
  },
  {
    id: "magazine",
    label: "Magazine",
    description: "Drop caps, justified columns and a slab heading.",
    settings: { ...BASE, page: "a4", bodyFont: "garamond", headingFont: "slab", bodySize: 11.5, lineHeight: 1.55, indent: 0, spacing: 0.8, justify: true, dropCap: true, opener: "number", pageNumbers: "outer" },
  },
];

export const DEFAULT_LAYOUT = { ...TEMPLATES[0].settings, template: TEMPLATES[0].id };

export function resolveLayout(book) {
  const stored = book?.layout || {};
  const template = TEMPLATES.find((item) => item.id === stored.template);
  return { ...DEFAULT_LAYOUT, ...(template ? template.settings : {}), ...stored };
}

export function fontStack(key, fallback = "serif") {
  return (FONTS[key] || FONTS[fallback]).stack;
}

// Text that repeats at the top of a printed page, or "" when the layout hides it.
export function runningHeadText(layout, book) {
  if (layout.runningHead === "title") return book?.title || "";
  if (layout.runningHead === "author") return book?.cover_author || "";
  return "";
}