// Helpers for the document-style chapter editor: typography choices, the
// outline built from Markdown headings, and small export utilities. Chapters
// stay stored as Markdown, so nothing here touches the saved format.

export const FONT_GROUPS = [
  { id: "serif", label: "Serif" },
  { id: "sans", label: "Sans serif" },
  { id: "mono", label: "Monospace" },
];

// The font gallery. System faces keep working offline; the rest load with the
// app, so every family previews in its own type.
export const DOCS_FONTS = [
  { id: "serif", label: "Georgia", group: "serif", stack: 'Georgia, "Times New Roman", serif' },
  { id: "times", label: "Times New Roman", group: "serif", stack: '"Times New Roman", Times, serif' },
  { id: "lora", label: "Lora", group: "serif", stack: 'Lora, Georgia, serif' },
  { id: "merriweather", label: "Merriweather", group: "serif", stack: 'Merriweather, Georgia, serif' },
  { id: "playfair", label: "Playfair Display", group: "serif", stack: '"Playfair Display", Georgia, serif' },
  {
    id: "librebaskerville",
    label: "Libre Baskerville",
    group: "serif",
    stack: '"Libre Baskerville", Georgia, serif',
  },
  { id: "crimson", label: "Crimson Text", group: "serif", stack: '"Crimson Text", Georgia, serif' },
  { id: "dmserif", label: "DM Serif Display", group: "serif", stack: '"DM Serif Display", Georgia, serif' },
  { id: "robotoslab", label: "Roboto Slab", group: "serif", stack: '"Roboto Slab", Rockwell, serif' },
  { id: "sans", label: "Arial", group: "sans", stack: 'Arial, "Helvetica Neue", Helvetica, sans-serif' },
  { id: "verdana", label: "Verdana", group: "sans", stack: "Verdana, Geneva, sans-serif" },
  { id: "trebuchet", label: "Trebuchet MS", group: "sans", stack: '"Trebuchet MS", Tahoma, sans-serif' },
  { id: "poppins", label: "Poppins", group: "sans", stack: "Poppins, Arial, sans-serif" },
  { id: "montserrat", label: "Montserrat", group: "sans", stack: "Montserrat, Arial, sans-serif" },
  { id: "sourcesans", label: "Source Sans 3", group: "sans", stack: '"Source Sans 3", Arial, sans-serif' },
  { id: "nunito", label: "Nunito", group: "sans", stack: "Nunito, Arial, sans-serif" },
  { id: "worksans", label: "Work Sans", group: "sans", stack: '"Work Sans", Arial, sans-serif' },
  { id: "roboto", label: "Roboto", group: "sans", stack: "Roboto, Arial, sans-serif" },
  { id: "opensans", label: "Open Sans", group: "sans", stack: '"Open Sans", Arial, sans-serif' },
  { id: "courier", label: "Courier New", group: "mono", stack: '"Courier New", ui-monospace, monospace' },
  { id: "jetbrains", label: "JetBrains Mono", group: "mono", stack: '"JetBrains Mono", ui-monospace, monospace' },
];

export function fontStack(id) {
  return (DOCS_FONTS.find((font) => font.id === id) || DOCS_FONTS[0]).stack;
}

export const DOCS_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 60, 72, 96];
export const DOCS_ZOOMS = [75, 90, 100, 110, 125, 150];

export const STYLE_OPTIONS = [
  { id: "normal", label: "Normal text" },
  { id: "h1", label: "Heading 1" },
  { id: "h2", label: "Heading 2" },
  { id: "h3", label: "Heading 3" },
  { id: "quote", label: "Quote" },
];

export const LINE_SPACING = [
  { id: "single", label: "Single", value: 1.4 },
  { id: "1.15", label: "1.15", value: 1.6 },
  { id: "1.5", label: "1.5", value: 1.9 },
  { id: "double", label: "Double", value: 2.3 },
];

// Which paragraph style the caret currently sits in.
export function styleAt(value, start) {
  const text = value || "";
  const from = text.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
  let to = text.indexOf("\n", start);
  if (to === -1) to = text.length;
  const line = text.slice(from, to);
  const heading = line.match(/^(#{1,6})\s+/);
  if (heading) return `h${Math.min(3, heading[1].length)}`;
  if (/^>\s?/.test(line)) return "quote";
  return "normal";
}

// Every Markdown heading, with the offset of its line so the outline can jump there.
export function outlineOf(content) {
  const items = [];
  let offset = 0;
  for (const line of (content || "").split("\n")) {
    const match = line.match(/^(#{1,3})\s+(.+)$/);
    if (match) items.push({ level: match[1].length, text: match[2].trim(), at: offset });
    offset += line.length + 1;
  }
  return items;
}

// The inline marks wrapping a selection — used by the paint-format button.
export function marksAt(value, start, end) {
  const pairs = [
    ["**", "**"],
    ["~~", "~~"],
    ["*", "*"],
    ["`", "`"],
  ];
  const found = pairs.filter(
    ([before, after]) =>
      start >= before.length &&
      value.slice(start - before.length, start) === before &&
      value.slice(end, end + after.length) === after
  );
  if (found.some(([before]) => before === "**")) return found.filter(([before]) => before !== "*");
  return found;
}

export function downloadMarkdown(name, content) {
  const safe = (name || "chapter").replace(/[^\w\s-]/g, "").trim() || "chapter";
  const blob = new Blob([content || ""], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safe}.md`;
  link.click();
  URL.revokeObjectURL(url);
}