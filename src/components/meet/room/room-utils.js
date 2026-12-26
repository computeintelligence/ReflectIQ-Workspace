// Small pure helpers shared by the meeting room's tiles, layouts and recorder.

export function initialsFor(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean).slice(0, 2);
  if (!parts.length) return "G";
  return parts.map((part) => part[0]).join("").toUpperCase();
}

const TINTS = ["#6d5bd0", "#2f6fde", "#0f8a7e", "#b4532a", "#a83a72", "#4b7a2b", "#8a5cc2", "#33718f"];

export function tintFor(name) {
  let sum = 0;
  for (const char of String(name || "")) sum = (sum * 31 + char.charCodeAt(0)) % 9973;
  return TINTS[sum % TINTS.length];
}

// The rows and columns that give `count` tiles the most room. Tall spaces, like
// a phone, may use squarer tiles so faces aren't reduced to a thin band.
export function bestGrid(count, width, height, gap) {
  const total = Math.max(1, count);
  const ratios = width < height ? [16 / 9, 4 / 3, 1, 4 / 5] : [16 / 9];
  let best = { cols: 1, rows: total, width: 0, height: 0 };
  for (const ratio of ratios) {
    for (let cols = 1; cols <= total; cols += 1) {
      const rows = Math.ceil(total / cols);
      const w = Math.min((width - gap * (cols - 1)) / cols, ((height - gap * (rows - 1)) / rows) * ratio);
      if (w > 0 && w * (w / ratio) > best.width * best.height) best = { cols, rows, width: w, height: w / ratio };
    }
  }
  return { ...best, width: Math.floor(best.width), height: Math.floor(best.height) };
}

export function durationLabel(ms) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  const pad = (value) => String(value).padStart(2, "0");
  const hours = Math.floor(seconds / 3600);
  const rest = `${pad(Math.floor((seconds % 3600) / 60))}:${pad(seconds % 60)}`;
  return hours ? `${hours}:${rest}` : rest;
}
