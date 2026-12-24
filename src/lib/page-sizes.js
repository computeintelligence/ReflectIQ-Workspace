// The sheets a document can be written on: three families, each with the sizes
// people actually print on. Sizes are pixels at 96dpi, portrait.

export const PAGE_CATEGORIES = [
  {
    id: "a",
    label: "A series",
    note: "ISO 216",
    sizes: [
      { id: "a3", label: "A3", note: "297 × 420 mm", w: 1123, h: 1587 },
      { id: "a4", label: "A4", note: "210 × 297 mm", w: 794, h: 1123 },
      { id: "a5", label: "A5", note: "148 × 210 mm", w: 559, h: 794 },
      { id: "a6", label: "A6", note: "105 × 148 mm", w: 397, h: 559 },
      { id: "b5", label: "B5", note: "176 × 250 mm", w: 665, h: 945 },
    ],
  },
  {
    id: "letter",
    label: "Letter",
    note: "US letter",
    sizes: [
      { id: "letter", label: "Letter", note: "8.5 × 11 in", w: 816, h: 1056 },
      { id: "executive", label: "Executive", note: "7.25 × 10.5 in", w: 696, h: 1008 },
      { id: "statement", label: "Statement", note: "5.5 × 8.5 in", w: 528, h: 816 },
      { id: "gov-letter", label: "Government letter", note: "8 × 10.5 in", w: 768, h: 1008 },
    ],
  },
  {
    id: "legal",
    label: "Legal",
    note: "US legal",
    sizes: [
      { id: "legal", label: "Legal", note: "8.5 × 14 in", w: 816, h: 1344 },
      { id: "junior-legal", label: "Junior legal", note: "5 × 8 in", w: 480, h: 768 },
      { id: "tabloid", label: "Tabloid", note: "11 × 17 in", w: 1056, h: 1632 },
    ],
  },
];

const ALL = PAGE_CATEGORIES.flatMap((category) => category.sizes);

// Envelopes and oversize sheets the editor's Layout › Size menu also offers.
const EXTRA_SIZES = [
  { id: "envelope-10", w: 397, h: 912 },
  { id: "envelope-dl", w: 416, h: 831 },
  { id: "tabloid-oversize", w: 1123, h: 1728 },
  { id: "roc-16k", w: 744, h: 1032 },
  { id: "envelope-choukei-3", w: 453, h: 888 },
];

export const PAGE_SIZES = [...ALL, ...EXTRA_SIZES].reduce(
  (map, size) => ({ ...map, [size.id]: { w: size.w, h: size.h } }),
  {}
);

// The list the Layout tab's Size menu shows, in the reference's order, each
// with the dimensions printed beside its name.
export const DOC_PAGE_SIZES = [
  { id: "letter", label: "US Letter", note: '8.5" x 11"' },
  { id: "legal", label: "US Legal", note: '8.5" x 14"' },
  { id: "a4", label: "A4", note: '8.27" x 11.69"' },
  { id: "a5", label: "A5", note: '5.83" x 8.27"' },
  { id: "b5", label: "B5", note: '6.93" x 9.84"' },
  { id: "envelope-10", label: "Envelope #10", note: '4.13" x 9.5"' },
  { id: "envelope-dl", label: "Envelope DL", note: '4.33" x 8.66"' },
  { id: "tabloid", label: "Tabloid", note: '11" x 17"' },
  { id: "a3", label: "A3", note: '11.69" x 16.54"' },
  { id: "tabloid-oversize", label: "Tabloid Oversize", note: '11.69" x 18"' },
  { id: "roc-16k", label: "ROC 16K", note: '7.75" x 10.75"' },
  { id: "envelope-choukei-3", label: "Envelope Choukei 3", note: '4.72" x 9.25"' },
];

export function pageSizeOf(id) {
  return PAGE_SIZES[id] || PAGE_SIZES.a4;
}

export function categoryOf(id) {
  return PAGE_CATEGORIES.find((category) => category.sizes.some((size) => size.id === id)) || PAGE_CATEGORIES[0];
}