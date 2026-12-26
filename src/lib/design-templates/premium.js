// The premium collection: every layout below is paired with its own set of
// briefs and a rotating palette, so each template reads as its own design.

import { dot, grad, rect, shape, still, text } from "@/lib/design-templates/helpers";
import { BRIEFS } from "@/lib/design-templates/premium-copy";
import { THEMES } from "@/lib/design-templates/themes";
import { ratioById } from "@/lib/studio/project";

const clear = "rgba(0,0,0,0)";

// A text box whose type is sized to fit both its height and its longest line.
function fitted(ctx, content, x, y, w, h, style = {}) {
  const lines = content.split("\n");
  const longest = Math.max(...lines.map((line) => line.length), 1);
  const leading = style.leading || 1.15;
  const wide = style.font === "anton" || style.font === "bebas" || style.font === "oswald" ? 0.52 : 0.62;
  const size = Math.min(h / (lines.length * leading), (w * ctx.W) / (longest * (wide + (style.track || 0)) * ctx.H));
  return text(content, x, y, w, h, Math.round(size * 0.94 * 1000) / 1000, style);
}

// A circle `d` wide (as a share of the shorter side) centred on (cx, cy).
function circle({ W, H }, cx, cy, d, fill, extra) {
  const side = d * Math.min(W, H);
  return dot(cx - side / W / 2, cy - side / H / 2, side / W, fill, extra);
}

const head = (t, extra) => ({ font: t.head, weight: t.weight, color: t.ink, leading: 1.08, ...extra });
const body = (t, extra) => ({ font: t.body, weight: 400, color: t.ink, ...extra });
const eyebrow = (t, extra) => ({ font: t.body, weight: 800, color: t.accent, upper: true, track: 0.16, ...extra });

function pill(c, t, label, x, y, w, h, fill = t.accent, color = t.bg) {
  return [rect(x, y, w, h, fill, { radius: 0.5 }), fitted(c, label, x + w * 0.08, y + h * 0.24, w * 0.84, h * 0.52, { font: t.body, weight: 800, color })];
}

const LAYOUTS = {
  editorial: (c, t, b) => [
    rect(0.05, 0.04, 0.9, 0.92, clear, { stroke: t.ink, strokeW: 0.003 }),
    fitted(c, b.kicker, 0.12, 0.12, 0.76, 0.04, eyebrow(t)),
    fitted(c, b.title, 0.1, 0.24, 0.8, 0.4, head(t)),
    rect(0.42, 0.68, 0.16, 0.006, t.accent),
    fitted(c, b.sub, 0.12, 0.72, 0.76, 0.05, body(t)),
    fitted(c, b.cta, 0.12, 0.85, 0.76, 0.035, eyebrow(t, { color: t.ink })),
  ],
  split: (c, t, b) => [
    rect(0, 0, 1, 0.52, t.accent),
    circle(c, 0.72, 0.27, 0.55, t.accent2),
    circle(c, 0.72, 0.27, 0.3, t.bg),
    fitted(c, b.kicker, 0.08, 0.07, 0.5, 0.035, eyebrow(t, { align: "left", color: t.bg })),
    fitted(c, b.title, 0.08, 0.57, 0.84, 0.23, head(t, { align: "left" })),
    fitted(c, b.sub, 0.08, 0.82, 0.84, 0.045, body(t, { align: "left" })),
    fitted(c, b.cta, 0.08, 0.91, 0.84, 0.035, eyebrow(t, { align: "left" })),
  ],
  arch: (c, t, b) => [
    circle(c, 0.5, 0.3, 0.6, t.accent2),
    rect(0.5 - (0.3 * Math.min(c.W, c.H)) / c.W, 0.3, (0.6 * Math.min(c.W, c.H)) / c.W, 0.26, t.accent2),
    circle(c, 0.5, 0.33, 0.24, t.accent),
    fitted(c, b.kicker, 0.1, 0.04, 0.8, 0.035, eyebrow(t)),
    fitted(c, b.title, 0.08, 0.6, 0.84, 0.2, head(t)),
    fitted(c, b.sub, 0.1, 0.82, 0.8, 0.04, body(t)),
    ...pill(c, t, b.cta, 0.28, 0.9, 0.44, 0.06),
  ],
  poster: (c, t, b) => [
    rect(0, 0, 0.035, 1, t.accent),
    fitted(c, b.kicker, 0.1, 0.07, 0.8, 0.04, eyebrow(t, { align: "left" })),
    fitted(c, b.title, 0.1, 0.16, 0.82, 0.48, head(t, { font: "anton", weight: 400, upper: true, align: "left" })),
    rect(0.1, 0.68, 0.25, 0.018, t.accent),
    fitted(c, b.sub, 0.1, 0.74, 0.8, 0.05, body(t, { align: "left", weight: 600 })),
    ...pill(c, t, b.cta, 0.1, 0.85, 0.46, 0.08),
  ],
  orbit: (c, t, b) => [
    grad(0, 0, 1, 1, [t.bg, t.accent2], 165),
    circle(c, 0.85, 0.14, 0.75, clear, { stroke: t.accent, strokeW: 0.004 }),
    circle(c, 0.12, 0.9, 0.9, clear, { stroke: t.accent, strokeW: 0.004 }),
    circle(c, 0.2, 0.14, 0.09, t.accent),
    fitted(c, b.kicker, 0.1, 0.22, 0.8, 0.04, eyebrow(t)),
    fitted(c, b.title, 0.08, 0.3, 0.84, 0.3, head(t)),
    fitted(c, b.sub, 0.12, 0.64, 0.76, 0.05, body(t)),
    ...pill(c, t, b.cta, 0.3, 0.76, 0.4, 0.075),
  ],
  sidebar: (c, t, b) => [
    rect(0, 0, 0.3, 1, t.accent),
    circle(c, 0.3, 0.2, 0.26, t.accent2),
    circle(c, 0.15, 0.86, 0.14, t.bg),
    fitted(c, b.kicker, 0.38, 0.1, 0.55, 0.035, eyebrow(t, { align: "left" })),
    fitted(c, b.title, 0.38, 0.22, 0.56, 0.4, head(t, { align: "left" })),
    fitted(c, b.sub, 0.38, 0.67, 0.56, 0.05, body(t, { align: "left" })),
    rect(0.38, 0.78, 0.56, 0.003, t.ink),
    fitted(c, b.cta, 0.38, 0.82, 0.56, 0.045, eyebrow(t, { align: "left", color: t.ink })),
  ],
  card: (c, t, b) => [
    grad(0, 0, 1, 1, [t.accent, t.accent2], 135),
    rect(0.08, 0.1, 0.84, 0.8, t.bg, { radius: 0.06 }),
    circle(c, 0.5, 0.21, 0.12, t.accent),
    fitted(c, b.kicker, 0.16, 0.3, 0.68, 0.035, eyebrow(t)),
    fitted(c, b.title, 0.13, 0.37, 0.74, 0.25, head(t)),
    fitted(c, b.sub, 0.16, 0.65, 0.68, 0.045, body(t)),
    ...pill(c, t, b.cta, 0.28, 0.76, 0.44, 0.07),
  ],
  mosaic: (c, t, b) => [
    rect(0, 0, 0.5, 0.25, t.accent),
    rect(0.5, 0, 0.5, 0.25, t.accent2),
    rect(0, 0.25, 0.25, 0.17, t.ink),
    rect(0.25, 0.25, 0.75, 0.17, t.accent),
    circle(c, 0.25, 0.125, 0.18, t.bg),
    circle(c, 0.75, 0.125, 0.18, t.ink),
    shape("diamond", 0.57, 0.27, 0.13, 0.13, t.bg),
    fitted(c, b.kicker, 0.08, 0.47, 0.84, 0.035, eyebrow(t, { align: "left" })),
    fitted(c, b.title, 0.08, 0.55, 0.84, 0.25, head(t, { align: "left" })),
    fitted(c, b.sub, 0.08, 0.83, 0.84, 0.045, body(t, { align: "left" })),
    fitted(c, b.cta, 0.08, 0.91, 0.84, 0.035, eyebrow(t, { align: "left", color: t.ink })),
  ],
  ticket: (c, t, b) => [
    rect(0.07, 0.06, 0.86, 0.88, t.accent2, { radius: 0.05 }),
    circle(c, 0.07, 0.7, 0.09, t.bg),
    circle(c, 0.93, 0.7, 0.09, t.bg),
    rect(0.14, 0.7, 0.72, 0.003, clear, { stroke: t.ink, strokeW: 0.003, dash: true }),
    fitted(c, b.kicker, 0.14, 0.13, 0.72, 0.04, eyebrow(t)),
    fitted(c, b.title, 0.12, 0.22, 0.76, 0.34, head(t)),
    fitted(c, b.sub, 0.14, 0.6, 0.72, 0.05, body(t, { weight: 600 })),
    ...pill(c, t, b.cta, 0.26, 0.78, 0.48, 0.085, t.ink),
  ],
  quote: (c, t, b) => [
    circle(c, 0.5, 0.18, 0.22, t.accent2),
    fitted(c, "“", 0.38, 0.11, 0.24, 0.18, head(t, { font: "playfair", color: t.accent })),
    fitted(c, b.title, 0.1, 0.31, 0.8, 0.38, head(t, { font: "playfair", italic: true, weight: 400, leading: 1.25 })),
    rect(0.44, 0.73, 0.12, 0.006, t.accent),
    fitted(c, b.sub, 0.15, 0.77, 0.7, 0.045, body(t, { weight: 600 })),
    fitted(c, b.kicker, 0.15, 0.84, 0.7, 0.03, eyebrow(t)),
    fitted(c, b.cta, 0.15, 0.92, 0.7, 0.028, body(t)),
  ],
  offer: (c, t, b) => [
    circle(c, 0.5, 0.36, 0.78, t.accent2),
    circle(c, 0.5, 0.36, 0.64, t.accent),
    fitted(c, b.kicker, 0.1, 0.05, 0.8, 0.045, eyebrow(t)),
    fitted(c, b.title, 0.24, 0.24, 0.52, 0.24, head(t, { font: "anton", weight: 400, color: t.bg })),
    fitted(c, b.sub, 0.08, 0.7, 0.84, 0.07, head(t)),
    ...pill(c, t, b.cta, 0.25, 0.83, 0.5, 0.09, t.ink),
  ],
  band: (c, t, b) => [
    circle(c, 0.05, 0.05, 0.7, t.accent2),
    circle(c, 0.95, 0.95, 0.7, t.accent2),
    rect(0, 0.3, 1, 0.4, t.accent),
    fitted(c, b.kicker, 0.1, 0.17, 0.8, 0.045, eyebrow(t, { color: t.ink })),
    fitted(c, b.title, 0.07, 0.34, 0.86, 0.32, head(t, { color: t.bg })),
    fitted(c, b.sub, 0.1, 0.75, 0.8, 0.055, body(t, { weight: 600 })),
    fitted(c, b.cta, 0.1, 0.86, 0.8, 0.035, eyebrow(t, { color: t.ink })),
  ],
};

const slug = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const PREMIUM_STILLS = Object.entries(BRIEFS).flatMap(([layout, rows], l) =>
  rows.map(([name, category, size, kicker, title, sub, cta], i) => {
    const theme = THEMES[(i + l * 5) % THEMES.length];
    const { w: W, h: H } = ratioById(size);
    return still({
      id: `p-${layout}-${slug(name)}`,
      name,
      category,
      desc: `${theme.label} ${category.toLowerCase()} design: ${kicker.toLowerCase()}.`,
      size,
      bg: theme.bg,
      layers: () => LAYOUTS[layout]({ W, H }, theme, { kicker, title, sub, cta }),
    });
  })
);
