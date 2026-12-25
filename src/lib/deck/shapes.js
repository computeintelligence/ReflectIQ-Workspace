// Shape outlines, drawn to the box they are given. Each entry returns an SVG
// path for a width and height, so a shape stretches without distorting its line.
const poly = (points) => (w, h) => `M${points.map(([x, y]) => `${x * w} ${y * h}`).join("L")}Z`;
const ngon = (n, turn = -90) => {
  const pts = Array.from({ length: n }, (_, i) => { const a = ((turn + (360 / n) * i) * Math.PI) / 180; return [Math.cos(a), Math.sin(a)]; });
  const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return poly(pts.map(([x, y]) => [(x - x0) / (x1 - x0), (y - y0) / (y1 - y0)]));
};
const star = (n, inner) => poly(Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + (Math.PI / n) * i; const r = i % 2 ? inner : 0.5; return [0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)]; }));
const round = (w, h, r) => `M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`;
const ellipse = (w, h) => `M0 ${h / 2}A${w / 2} ${h / 2} 0 1 1 ${w} ${h / 2}A${w / 2} ${h / 2} 0 1 1 0 ${h / 2}Z`;

export const SHAPES = {
  rect: { name: "Rectangle", g: "Basic shapes", d: (w, h) => `M0 0H${w}V${h}H0Z` },
  ellipse: { name: "Oval", g: "Basic shapes", d: ellipse },
  round: { name: "Rounded rectangle", g: "Basic shapes", d: (w, h) => round(w, h, Math.min(w, h) * 0.16) },
  pill: { name: "Pill", g: "Basic shapes", d: (w, h) => round(w, h, Math.min(w, h) / 2) },
  triangle: { name: "Triangle", g: "Basic shapes", d: poly([[0.5, 0], [1, 1], [0, 1]]) },
  rtriangle: { name: "Right triangle", g: "Basic shapes", d: poly([[0, 0], [1, 1], [0, 1]]) },
  diamond: { name: "Diamond", g: "Basic shapes", d: poly([[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]]) },
  parallelogram: { name: "Parallelogram", g: "Basic shapes", d: poly([[0.22, 0], [1, 0], [0.78, 1], [0, 1]]) },
  trapezoid: { name: "Trapezoid", g: "Basic shapes", d: poly([[0.2, 0], [0.8, 0], [1, 1], [0, 1]]) },
  pentagon: { name: "Pentagon", g: "Basic shapes", d: ngon(5) },
  hexagon: { name: "Hexagon", g: "Basic shapes", d: ngon(6, 0) },
  octagon: { name: "Octagon", g: "Basic shapes", d: ngon(8, 22.5) },
  plus: { name: "Plus", g: "Basic shapes", d: poly([[0.33, 0], [0.67, 0], [0.67, 0.33], [1, 0.33], [1, 0.67], [0.67, 0.67], [0.67, 1], [0.33, 1], [0.33, 0.67], [0, 0.67], [0, 0.33], [0.33, 0.33]]) },
  minus: { name: "Minus", g: "Basic shapes", d: poly([[0, 0.36], [1, 0.36], [1, 0.64], [0, 0.64]]) },
  heart: { name: "Heart", g: "Basic shapes", d: (w, h) => `M${w / 2} ${h}C${-w * 0.35} ${h * 0.45} ${w * 0.12} ${-h * 0.25} ${w / 2} ${h * 0.22}C${w * 0.88} ${-h * 0.25} ${w * 1.35} ${h * 0.45} ${w / 2} ${h}Z` },
  cloud: { name: "Cloud", g: "Basic shapes", d: (w, h) => `M${w * 0.24} ${h * 0.9}C${-w * 0.08} ${h * 0.9} ${-w * 0.03} ${h * 0.42} ${w * 0.2} ${h * 0.44}C${w * 0.2} ${h * 0.05} ${w * 0.56} ${-h * 0.05} ${w * 0.64} ${h * 0.28}C${w * 0.86} ${h * 0.18} ${w * 0.95} ${h * 0.42} ${w * 0.88} ${h * 0.54}C${w * 1.06} ${h * 0.62} ${w} ${h * 0.92} ${w * 0.8} ${h * 0.9}Z` },
  donut: { name: "Ring", g: "Basic shapes", d: (w, h) => `${ellipse(w, h)}M${w * 0.25} ${h / 2}A${w / 4} ${h / 4} 0 1 0 ${w * 0.75} ${h / 2}A${w / 4} ${h / 4} 0 1 0 ${w * 0.25} ${h / 2}Z` },
  arrowRight: { name: "Right arrow", g: "Block arrows", d: poly([[0, 0.28], [0.6, 0.28], [0.6, 0], [1, 0.5], [0.6, 1], [0.6, 0.72], [0, 0.72]]) },
  arrowLeft: { name: "Left arrow", g: "Block arrows", d: poly([[1, 0.28], [0.4, 0.28], [0.4, 0], [0, 0.5], [0.4, 1], [0.4, 0.72], [1, 0.72]]) },
  arrowUp: { name: "Up arrow", g: "Block arrows", d: poly([[0.28, 1], [0.28, 0.4], [0, 0.4], [0.5, 0], [1, 0.4], [0.72, 0.4], [0.72, 1]]) },
  arrowDown: { name: "Down arrow", g: "Block arrows", d: poly([[0.28, 0], [0.28, 0.6], [0, 0.6], [0.5, 1], [1, 0.6], [0.72, 0.6], [0.72, 0]]) },
  arrowBoth: { name: "Double arrow", g: "Block arrows", d: poly([[0, 0.5], [0.25, 0], [0.25, 0.3], [0.75, 0.3], [0.75, 0], [1, 0.5], [0.75, 1], [0.75, 0.7], [0.25, 0.7], [0.25, 1]]) },
  chevron: { name: "Chevron", g: "Block arrows", d: poly([[0, 0], [0.75, 0], [1, 0.5], [0.75, 1], [0, 1], [0.25, 0.5]]) },
  home: { name: "Pentagon arrow", g: "Block arrows", d: poly([[0, 0], [0.75, 0], [1, 0.5], [0.75, 1], [0, 1]]) },
  burst: { name: "Explosion", g: "Stars & callouts", d: star(9, 0.26) },
  burst2: { name: "Starburst", g: "Stars & callouts", d: star(14, 0.36) },
  star4: { name: "4-point star", g: "Stars & callouts", d: star(4, 0.18) },
  star: { name: "5-point star", g: "Stars & callouts", d: star(5, 0.21) },
  callout: { name: "Speech bubble", g: "Stars & callouts", d: (w, h) => `M0 0H${w}V${h * 0.76}H${w * 0.4}L${w * 0.2} ${h}V${h * 0.76}H0Z` },
  calloutRound: { name: "Rounded bubble", g: "Stars & callouts", d: (w, h) => { const r = Math.min(w, h) * 0.2; const b = h * 0.78; return `M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${b - r}Q${w} ${b} ${w - r} ${b}H${w * 0.45}L${w * 0.22} ${h}L${w * 0.26} ${b}H${r}Q0 ${b} 0 ${b - r}V${r}Q0 0 ${r} 0Z`; } },
  banner: { name: "Ribbon", g: "Stars & callouts", d: poly([[0, 0], [1, 0], [0.92, 0.5], [1, 1], [0, 1], [0.08, 0.5]]) },
  document: { name: "Document", g: "Flowchart", d: (w, h) => `M0 0H${w}V${h * 0.84}C${w * 0.7} ${h * 0.68} ${w * 0.35} ${h * 1.12} 0 ${h * 0.9}Z` },
  cylinder: { name: "Data store", g: "Flowchart", d: (w, h) => { const r = h * 0.12; return `M0 ${r}A${w / 2} ${r} 0 0 1 ${w} ${r}V${h - r}A${w / 2} ${r} 0 0 1 0 ${h - r}ZM0 ${r}A${w / 2} ${r} 0 0 0 ${w} ${r}`; } },
  delay: { name: "Delay", g: "Flowchart", d: (w, h) => `M0 0H${w * 0.5}A${w * 0.5} ${h / 2} 0 0 1 ${w * 0.5} ${h}H0Z` },
  line: { name: "Line", g: "Lines", line: true, d: (w, h) => `M0 0L${w} ${h}` },
  lineArrow: { name: "Arrow", g: "Lines", line: true, end: true, d: (w, h) => `M0 0L${w} ${h}` },
  lineBoth: { name: "Double-headed arrow", g: "Lines", line: true, end: true, start: true, d: (w, h) => `M0 0L${w} ${h}` },
  curve: { name: "Curve", g: "Lines", line: true, d: (w, h) => `M0 0C${w * 0.5} 0 ${w * 0.5} ${h} ${w} ${h}` },
  elbow: { name: "Elbow arrow", g: "Lines", line: true, end: true, d: (w, h) => `M0 0H${w / 2}V${h}H${w}` },
};

export const QUICK_SHAPES = ["rect", "ellipse", "arrowRight", "arrowLeft", "plus", "minus", "burst", "burst2", "callout", "calloutRound", "line", "lineArrow"];
export const SHAPE_GROUP_NAMES = ["Basic shapes", "Block arrows", "Stars & callouts", "Flowchart", "Lines"];
