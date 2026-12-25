import { linesToHtml, uid } from "@/lib/deck/model";

// Ready-made pieces the Insert tab drops on a slide.
const html = (text) => linesToHtml(String(text).split("\n"));
const node = (shape, x, y, w, h, text, fill = "a1", extra = {}) => ({ type: "shape", shape, x, y, w, h, fill, stroke: "paper", strokeW: 2, html: text ? html(text) : "", size: 22, align: "center", valign: "middle", color: "#ffffff", ...extra });
const line = (x, y, w, h, extra = {}) => ({ type: "shape", shape: "line", x, y, w: Math.max(1, w), h: Math.max(1, h), stroke: "a1", strokeW: 3, ...extra });
const A = (i) => `a${(i % 6) + 1}`;
const five = [0, 1, 2, 3, 4];

export const SMART_ART = [
  { id: "list", name: "Block list", build: () => [0, 1, 2, 3].map((i) => node("round", 140, 190 + i * 112, 1000, 96, `Point ${i + 1}`, A(i))) },
  { id: "process", name: "Process", build: () => [0, 1, 2, 3].map((i) => node(i ? "chevron" : "home", 90 + i * 274, 290, 290, 140, `Step ${i + 1}`, A(i))) },
  { id: "cycle", name: "Cycle", build: () => five.flatMap((i) => { const a = (-90 + i * 72) * 0.01745; const b = (-90 + i * 72 + 36) * 0.01745; return [node("ellipse", 640 + 210 * Math.cos(a) - 72, 400 + 210 * Math.sin(a) - 56, 144, 112, `Stage ${i + 1}`, A(i), { size: 20 }), node("arrowRight", 640 + 212 * Math.cos(b) - 22, 400 + 212 * Math.sin(b) - 15, 44, 30, "", "a3", { rot: Math.round(i * 72 + 36) })]; }) },
  { id: "hierarchy", name: "Hierarchy", build: () => [line(640, 290, 1, 50), line(290, 340, 700, 1), ...[290, 640, 990].map((x) => line(x, 340, 1, 60)), node("round", 500, 190, 280, 100, "Lead", "a1"), ...[150, 500, 850].map((x, i) => node("round", x, 400, 280, 100, `Team ${i + 1}`, A(i + 1)))] },
  { id: "pyramid", name: "Pyramid", build: () => [node("triangle", 550, 180, 180, 118, "", "a1"), ...[1, 2, 3].map((i) => node("trapezoid", 550 - i * 90, 180 + i * 122, 180 + i * 180, 118, `Level ${i + 1}`, A(i)))] },
  { id: "timeline", name: "Timeline", build: () => [line(110, 400, 1060, 1, { strokeW: 5 }), ...[0, 1, 2, 3].flatMap((i) => [node("ellipse", 200 + i * 260, 382, 38, 38, "", A(i)), node("rect", 120 + i * 260, i % 2 ? 440 : 260, 200, 100, `202${i + 5}\nMilestone`, "none", { color: "ink", strokeW: 0 })])] },
  { id: "matrix", name: "Matrix", build: () => [0, 1, 2, 3].map((i) => node("round", 300 + (i % 2) * 350, 180 + Math.floor(i / 2) * 230, 330, 212, ["Strengths", "Weaknesses", "Opportunities", "Threats"][i], A(i), { size: 28 })) },
  { id: "venn", name: "Venn", build: () => [[520, 180], [420, 340], [620, 340]].map(([x, y], i) => node("ellipse", x, y, 270, 270, `Idea ${i + 1}`, A(i), { opacity: 0.72 })) },
].map((item) => ({ ...item, build: () => { const group = uid(); return item.build().map((el) => ({ ...el, group })); } }));

export const TEXT_ART = [
  { fill: null, color: "a1", bold: true, glow: "" },
  { color: "a2", bold: true, outline: "ink" },
  { color: "paper", bold: true, outline: "a1" },
  { color: "ink", bold: true, glow: "a4" },
  { color: "a5", italic: true, bold: true, font: "Playfair Display" },
  { color: "a6", bold: true, caps: true, track: 6 },
  { color: "a3", bold: true, glow: "ink" },
  { color: "paper", bold: true, glow: "a1", outline: "a1" },
  { color: "a1", font: "Impact", outline: "a2" },
];

export const EQUATIONS = [
  ["Quadratic formula", "x = (−b ± √(b² − 4ac)) ∕ 2a"], ["Pythagoras", "a² + b² = c²"], ["Area of a circle", "A = πr²"],
  ["Mass–energy", "E = mc²"], ["Newton's second law", "F = ma"], ["Compound interest", "A = P(1 + r∕n)ⁿᵗ"],
  ["Euler's identity", "e^(iπ) + 1 = 0"], ["Mean", "x̄ = (Σxᵢ) ∕ n"], ["Standard deviation", "σ = √(Σ(xᵢ − μ)² ∕ N)"],
  ["Binomial theorem", "(x + a)ⁿ = Σₖ₌₀ⁿ (ⁿₖ) xᵏaⁿ⁻ᵏ"], ["Derivative", "f′(x) = lim ₕ→₀ (f(x + h) − f(x)) ∕ h"], ["Integral", "∫ₐᵇ f(x) dx = F(b) − F(a)"],
];

export const SYMBOLS = "© ® ™ § ¶ † • … – — “ ” ‘ ’ « » € £ ¥ ₦ R ¢ ° ± × ÷ ≈ ≠ ≤ ≥ ∞ √ ∑ ∏ ∫ ∂ ∆ ∇ ∈ ∉ ⊂ ∪ ∩ ∀ ∃ α β γ δ ε θ λ μ π σ φ ω Ω ← ↑ → ↓ ↔ ⇒ ⇔ ✓ ✗ ★ ☆ ♥ ♦ ♣ ♠ ½ ⅓ ¼ ¾ ¹ ² ³ ⁿ".split(" ");

const cells = (rows, cols) => Array.from({ length: rows }, () => Array.from({ length: cols }, () => ""));
export const newTable = (rows, cols, W) => ({ type: "table", rows: cells(rows, cols), w: Math.min(W - 160, Math.max(320, cols * 210)), h: rows * 56, size: 20, valign: "middle", color: "ink" });

export const LANGUAGES = [
  ["en-US", "English – United States"], ["en-GB", "English – United Kingdom"], ["en-ZA", "English – South Africa"], ["zu", "isiZulu"], ["xh", "isiXhosa"], ["af", "Afrikaans"], ["yo", "Yoruba"], ["ig", "Igbo"], ["ha", "Hausa"], ["sw", "Swahili"],
  ["fr", "French"], ["es", "Spanish"], ["pt-PT", "Portuguese"], ["de-DE", "German"], ["it", "Italian"], ["nl", "Dutch"], ["ar", "Arabic"], ["zh-CN", "Chinese"], ["ja-JP", "Japanese"], ["ru-RU", "Russian"],
];
export const langName = (id) => LANGUAGES.find(([code]) => code === id)?.[1] || "English – United States";
