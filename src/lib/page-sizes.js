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

export const PAGE_SIZES = ALL.reduce((map, size) => ({ ...map, [size.id]: { w: size.w, h: size.h } }), {});

export function pageSizeOf(id) {
  return PAGE_SIZES[id] || PAGE_SIZES.a4;
}

export function categoryOf(id) {
  return PAGE_CATEGORIES.find((category) => category.sizes.some((size) => size.id === id)) || PAGE_CATEGORIES[0];
}