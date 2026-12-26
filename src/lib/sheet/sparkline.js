// A chart small enough for one cell, drawn from a range.
export const SPARK_KINDS = [["line", "Line"], ["column", "Column"], ["winloss", "Win or loss"]];

export function sparkValues(calc, index, source) {
  try { return calc.refFrom(source, index).grid().flat().map((value) => (typeof value === "number" ? value : null)); } catch { return []; }
}
export function sparkSvg(values, { type = "line", color = "#217346" }, w, h) {
  const nums = values.filter((value) => value !== null);
  if (!nums.length || w < 8 || h < 6) return "";
  const [low, high] = [Math.min(...nums), Math.max(...nums)];
  const [pw, ph] = [w - 8, h - 6];
  const each = pw / values.length;
  let body = "";
  if (type === "line") {
    const at = (value, i) => `${(4 + (values.length > 1 ? (i / (values.length - 1)) * pw : pw / 2)).toFixed(1)} ${(3 + ph - ((value - low) / (high - low || 1)) * ph).toFixed(1)}`;
    let open = false;
    const d = values.map((value, i) => { if (value === null) { open = false; return ""; } const step = `${open ? "L" : "M"}${at(value, i)}`; open = true; return step; }).join("");
    const last = values.findLastIndex((value) => value !== null);
    const [x, y] = at(values[last], last).split(" ");
    body = `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="${x}" cy="${y}" r="2.1" fill="#d92d20"/>`;
  } else {
    const top = type === "winloss" ? 1 : Math.max(0, high);
    const bottom = type === "winloss" ? -1 : Math.min(0, low);
    const span = top - bottom || 1;
    const zero = 3 + (top / span) * ph;
    body = values.map((value, i) => { if (value === null || !value) return ""; const n = type === "winloss" ? Math.sign(value) : value; const size = Math.max(1, (Math.abs(n) / span) * ph); return `<rect x="${(4 + i * each + each * 0.12).toFixed(1)}" y="${(n > 0 ? zero - size : zero).toFixed(1)}" width="${Math.max(1, each * 0.76).toFixed(1)}" height="${size.toFixed(1)}" fill="${n > 0 ? color : "#d92d20"}"/>`; }).join("");
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;
}
