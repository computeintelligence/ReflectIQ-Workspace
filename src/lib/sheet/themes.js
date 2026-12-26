// Colour themes. Changing one recolours what was made with the last.
export const THEMES = [
  { id: "office", name: "Office", colors: ["#4472c4", "#ed7d31", "#a5a5a5", "#ffc000", "#5b9bd5", "#70ad47"] },
  { id: "forest", name: "Forest", colors: ["#217346", "#8ab833", "#c0cf3a", "#029676", "#4ab5c4", "#0989b1"] },
  { id: "violet", name: "Violet", colors: ["#6d28d9", "#a855f7", "#3b82f6", "#ec4899", "#14b8a6", "#f59e0b"] },
  { id: "warm", name: "Warm", colors: ["#b5533c", "#e08e45", "#f2c14e", "#8d6a9f", "#5f7a61", "#3d5a80"] },
  { id: "ocean", name: "Ocean", colors: ["#0f4c81", "#1d8a99", "#5bc0be", "#f4a259", "#bc4b51", "#5b8e7d"] },
  { id: "mono", name: "Greyscale", colors: ["#262626", "#595959", "#7f7f7f", "#a6a6a6", "#bfbfbf", "#404040"] },
  { id: "bright", name: "Bright", colors: ["#e11d48", "#f97316", "#facc15", "#22c55e", "#0ea5e9", "#7c3aed"] },
];
export const themeOf = (doc) => THEMES.find((theme) => theme.id === doc.theme) || THEMES[0];
export const mix = (hex, share) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - share) + 255 * share).toString(16).padStart(2, "0")).join("")}`;

export function changeTheme(doc, id) {
  const from = themeOf(doc).colors;
  const to = (THEMES.find((theme) => theme.id === id) || THEMES[0]).colors;
  const map = new Map(from.flatMap((color, i) => [0, 0.4, 0.6, 0.8].map((share) => [mix(color, share), mix(to[i], share)])));
  const swap = (color) => map.get(String(color).toLowerCase()) || color;
  const paint = (s) => { const next = { ...s }; ["bg", "color"].forEach((key) => { if (s[key]) next[key] = swap(s[key]); }); ["bt", "bb", "bl", "br"].forEach((key) => { if (s[key]) next[key] = s[key].replace(/#[0-9a-f]{6}/i, swap); }); return next; };
  return {
    ...doc, theme: id,
    sheets: doc.sheets.map((sheet) => ({
      ...sheet,
      cells: Object.fromEntries(Object.entries(sheet.cells).map(([key, cell]) => [key, cell.s ? { ...cell, s: paint(cell.s) } : cell])),
      objects: sheet.objects.map((item) => (item.kind === "shape" ? { ...item, data: { ...item.data, fill: swap(item.data.fill), line: swap(item.data.line), color: swap(item.data.color) } } : item.kind === "chart" && item.data.colors ? { ...item, data: { ...item.data, colors: to } } : item)),
    })),
  };
}

const T = THEMES[0].colors;
const line = (color, size = 1, how = "solid") => `${size}px ${how} ${color}`;
const box = (color) => ({ bt: line(color), bb: line(color), bl: line(color), br: line(color) });
export function cellStyles(colors = T) {
  return [
    ["Good, bad and neutral", [["Normal", {}], ["Neutral", { bg: "#ffeb9c", color: "#9c5700" }], ["Bad", { bg: "#ffc7ce", color: "#9c0006" }], ["Good", { bg: "#c6efce", color: "#006100" }]]],
    ["Data and model", [["Input", { bg: "#ffcc99", color: "#3f3f76", ...box("#7f7f7f") }], ["Output", { bg: "#f2f2f2", color: "#3f3f3f", b: true, ...box("#3f3f3f") }], ["Calculation", { bg: "#f2f2f2", color: "#fa7d00", b: true, ...box("#7f7f7f") }], ["Check cell", { bg: "#a5a5a5", color: "#ffffff", b: true, ...box("#3f3f3f") }], ["Linked cell", { color: "#fa7d00", bb: line("#ff8001", 3, "double") }], ["Note", { bg: "#ffffcc", ...box("#b2b2b2") }], ["Warning", { color: "#ff0000" }], ["Explanation", { i: true, color: "#7f7f7f" }]]],
    ["Titles and headings", [["Title", { size: 18, color: "#44546a" }], ["Heading 1", { b: true, size: 15, color: "#44546a", bb: line(colors[0], 2) }], ["Heading 2", { b: true, size: 13, color: "#44546a", bb: line(mix(colors[0], 0.5), 2) }], ["Heading 3", { b: true, color: "#44546a", bb: line(mix(colors[0], 0.6)) }], ["Heading 4", { b: true, color: "#44546a" }], ["Total", { b: true, bt: line(colors[0]), bb: line(colors[0], 3, "double") }]]],
    ["Theme cells", [0.8, 0.6, 0.4, 0].flatMap((share) => colors.map((color, i) => [share ? `${100 - share * 100}% accent ${i + 1}` : `Accent ${i + 1}`, { bg: mix(color, share), color: share < 0.5 ? "#ffffff" : "#000000" }]))],
  ];
}
