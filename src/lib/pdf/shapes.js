// The points of each drawn shape, as strokes in view points, so the preview and
// what is written into the PDF are the same.
const arc = (cx, cy, rx, ry, from, to, steps = 8) =>
  Array.from({ length: steps + 1 }, (_, step) => {
    const angle = from + ((to - from) * step) / steps;
    return [cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)];
  });

const rounded = ({ x, y, w, h }) => {
  const r = Math.min(14, w / 4, h / 4);
  const q = Math.PI / 2;
  const line = [...arc(x + w - r, y + r, r, r, -q, 0), ...arc(x + w - r, y + h - r, r, r, 0, q), ...arc(x + r, y + h - r, r, r, q, 2 * q), ...arc(x + r, y + r, r, r, 2 * q, 3 * q)];
  return [...line, line[0]];
};

function head(from, to, width) {
  const turn = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const long = 6 + width * 2.5;
  const barb = (side) => [to[0] - long * Math.cos(turn + side), to[1] - long * Math.sin(turn + side)];
  return [barb(0.5), to, barb(-0.5)];
}

export function strokes(kind, { start, end, box }, width) {
  if (kind === "line") return [[start, end]];
  if (kind === "arrow") return [[start, end], head(start, end, width)];
  if (kind === "doublearrow") return [[start, end], head(start, end, width), head(end, start, width)];
  const { x, y, w, h } = box;
  if (kind === "roundrect") return [rounded(box)];
  if (kind === "triangle") return [[[x + w / 2, y], [x + w, y + h], [x, y + h], [x + w / 2, y]]];
  if (kind === "star") {
    const line = Array.from({ length: 11 }, (_, step) => {
      const angle = -Math.PI / 2 + (step * Math.PI) / 5;
      const size = step % 2 ? 0.2 : 0.5;
      return [x + w / 2 + w * size * Math.cos(angle), y + h / 2 + h * size * Math.sin(angle)];
    });
    return [line];
  }
  if (kind === "callout") {
    const body = y + h * 0.75;
    return [[[x, y], [x + w, y], [x + w, body], [x + w * 0.4, body], [x + w * 0.15, y + h], [x + w * 0.22, body], [x, body], [x, y]]];
  }
  // cloud: bumps around an oval
  const [cx, cy, rx, ry] = [x + w / 2, y + h / 2, w * 0.42, h * 0.4];
  const bumps = Math.max(8, Math.round((w + h) / 30));
  const knot = (step) => [cx + rx * Math.cos((step / bumps) * 2 * Math.PI), cy + ry * Math.sin((step / bumps) * 2 * Math.PI)];
  const line = [];
  for (let step = 0; step < bumps; step += 1) {
    const a = knot(step);
    const b = knot(step + 1);
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const radius = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
    const from = Math.atan2(a[1] - mid[1], a[0] - mid[0]);
    line.push(...arc(mid[0], mid[1], radius, radius, from, from + Math.PI, 6));
  }
  return [line];
}
