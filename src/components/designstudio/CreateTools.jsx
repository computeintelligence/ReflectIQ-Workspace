import { TEXT_PRESETS } from "@/lib/studio/library";
import { cn } from "@/lib/utils";

// One-click building blocks made from the layer kinds the studio already draws:
// lines and shapes, editable text combinations, and (on still designs) charts,
// tables and frames added as vector pictures.

const clear = "rgba(0,0,0,0)";

const LINES = [
  { label: "Thin line", shape: "rect", w: 0.6, h: 0.003, fill: "#111111" },
  { label: "Bold line", shape: "rect", w: 0.6, h: 0.014, fill: "#111111", radius: 0.5 },
  { label: "Gradient line", shape: "rect", w: 0.6, h: 0.01, grad: ["#6d4aff", "#ff4d6d"], radius: 0.5 },
  { label: "Dashed line", shape: "rect", w: 0.6, h: 0.003, fill: clear, stroke: "#111111", strokeW: 0.003, dash: true },
  { label: "Outline box", shape: "rect", w: 0.5, h: 0.3, fill: clear, stroke: "#111111", strokeW: 0.006 },
  { label: "Dashed box", shape: "rect", w: 0.5, h: 0.3, fill: clear, stroke: "#111111", strokeW: 0.004, dash: true },
  { label: "Soft card", shape: "rect", w: 0.6, h: 0.36, fill: "#f1f5f9", radius: 0.1 },
  { label: "Gradient card", shape: "rect", w: 0.6, h: 0.36, grad: ["#38bdf8", "#6d4aff"], radius: 0.1 },
];

const style = (presetId, patch) => ({ ...TEXT_PRESETS.find((item) => item.id === presetId).style, shadow: false, ...patch });
const words = (sample, y, h, look, x = 0.08, w = 0.84) => ({ sample, label: sample, x, y, w, h, style: look });

const COMBOS = [
  {
    label: "Title + subtitle",
    texts: [
      words("Your big title", 0.34, 0.16, style("heading", { color: "#111111" })),
      words("A short line that explains it", 0.52, 0.08, style("subheading", { color: "#4b5563", weight: 400 })),
    ],
  },
  {
    label: "Eyebrow + headline",
    texts: [
      words("NEW THIS WEEK", 0.34, 0.06, style("eyebrow", { color: "#6d4aff" })),
      words("Something worth reading", 0.41, 0.2, style("heading", { color: "#111111", font: "playfair" })),
    ],
  },
  {
    label: "Quote + author",
    texts: [
      words("“Make it simple, then make it matter.”", 0.28, 0.3, style("quote", { color: "#111111", font: "playfair" })),
      words("— AUTHOR NAME", 0.62, 0.06, style("eyebrow", { color: "#6b7280" })),
    ],
  },
  {
    label: "Big number + label",
    texts: [
      words("87%", 0.28, 0.24, style("heading", { color: "#6d4aff", size: 0.18, font: "anton", weight: 400 })),
      words("of readers finish the story", 0.54, 0.08, style("subheading", { color: "#111111" })),
    ],
  },
  {
    label: "Button",
    shape: { label: "Button", shape: "rect", w: 0.4, h: 0.09, fill: "#111111", radius: 0.5 },
    texts: [words("Shop now", 0.455, 0.09, style("subheading", { color: "#ffffff", size: 0.032, weight: 700 }), 0.3, 0.4)],
  },
  {
    label: "Sale badge",
    shape: { label: "Sale burst", shape: "burst", w: 0.4, h: 0.4, fill: "#ef233c", square: true },
    texts: [words("-30%", 0.43, 0.14, style("heading", { color: "#ffffff", size: 0.08, font: "anton", weight: 400 }), 0.3, 0.4)],
  },
];

const svg = (w, h, body) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Arial, sans-serif">${body}</svg>`)}`;

const COLOURS = ["#6d4aff", "#ff4d6d", "#ffd60a", "#22c55e", "#38bdf8"];

const bars = svg(
  800,
  500,
  `<rect width="800" height="500" rx="24" fill="#fff"/>${[220, 300, 180, 380, 330].map((h, i) => `<rect x="${80 + i * 138}" y="${430 - h}" width="90" height="${h}" rx="8" fill="${COLOURS[i]}"/><text x="${125 + i * 138}" y="470" font-size="26" text-anchor="middle" fill="#555">${["Jan", "Feb", "Mar", "Apr", "May"][i]}</text>`).join("")}<path d="M60 430H760" stroke="#ccc" stroke-width="3"/>`
);

const donut = svg(
  600,
  600,
  `${[45, 30, 25].map((part, i) => `<circle cx="300" cy="300" r="220" fill="none" stroke="${COLOURS[i]}" stroke-width="110" stroke-dasharray="${part} ${100 - part}" stroke-dashoffset="${-[0, 45, 75][i]}" pathLength="100" transform="rotate(-90 300 300)"/>`).join("")}<text x="300" y="325" font-size="72" font-weight="700" text-anchor="middle" fill="#111">45%</text>`
);

const lineChart = svg(
  800,
  500,
  `<rect width="800" height="500" rx="24" fill="#fff"/>${[120, 220, 320, 420].map((y) => `<path d="M60 ${y}H740" stroke="#eee" stroke-width="3"/>`).join("")}<path d="M60 390L200 320L340 340L480 220L610 240L740 100" fill="none" stroke="#6d4aff" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>${[[60, 390], [200, 320], [340, 340], [480, 220], [610, 240], [740, 100]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12" fill="#fff" stroke="#6d4aff" stroke-width="7"/>`).join("")}`
);

const table = svg(
  900,
  420,
  `<rect width="900" height="420" fill="#fff"/><rect width="900" height="84" fill="#6d4aff"/>${[168, 336].map((y) => `<rect y="${y}" width="900" height="84" fill="#f3f0ff"/>`).join("")}${[0, 84, 168, 252, 336, 420].map((y) => `<path d="M0 ${y}H900" stroke="#d6d0f5" stroke-width="3"/>`).join("")}${[0, 300, 600, 900].map((x) => `<path d="M${x} 0V420" stroke="#d6d0f5" stroke-width="3"/>`).join("")}${[["Item", "Qty", "Price"], ["Starter", "1", "$20"], ["Standard", "2", "$45"], ["Premium", "1", "$80"], ["Total", "4", "$145"]].map((row, r) => row.map((cell, c) => `<text x="${150 + c * 300}" y="${54 + r * 84}" font-size="30" text-anchor="middle" font-weight="${r === 0 || r === 4 ? 700 : 400}" fill="${r ? "#222" : "#fff"}">${cell}</text>`).join("")).join("")}`
);

const holes = (y) => Array.from({ length: 12 }, (_, i) => `<rect x="${22 + i * 82}" y="${y}" width="42" height="34" rx="6" fill="#fff"/>`).join("");
const film = svg(1000, 640, `<path fill="#111" fill-rule="evenodd" d="M0 0H1000V640H0ZM40 90V550H960V90Z"/>${holes(28)}${holes(578)}`);
const polaroid = svg(800, 950, `<path fill="#fff" fill-rule="evenodd" d="M0 0H800V950H0ZM40 40V750H760V40Z"/><path d="M2 2H798V948H2Z" fill="none" stroke="#ddd" stroke-width="4"/>`);
const phone = svg(500, 1000, `<path fill="#111" fill-rule="evenodd" d="M70 0H430Q500 0 500 70V930Q500 1000 430 1000H70Q0 1000 0 930V70Q0 0 70 0ZM50 30Q24 30 24 56V944Q24 970 50 970H450Q476 970 476 944V56Q476 30 450 30Z"/><rect x="180" y="48" width="140" height="34" rx="17" fill="#111"/>`);
const grid = svg(800, 800, [[0, 0], [410, 0], [0, 410], [410, 410]].map(([x, y]) => `<rect x="${x}" y="${y}" width="390" height="390" rx="18" fill="#e5e7eb"/><path d="M${x + 110} ${y + 260}l60-80 40 45 35-30 45 65z" fill="#9ca3af"/><circle cx="${x + 160}" cy="${y + 140}" r="24" fill="#9ca3af"/>`).join(""));

const GRAPHICS = [
  ["Bar chart", bars],
  ["Line chart", lineChart],
  ["Donut chart", donut],
  ["Table", table],
  ["Photo grid", grid],
  ["Film frame", film],
  ["Polaroid frame", polaroid],
  ["Phone mockup", phone],
];

// The editor commits one addition per render, so the parts go in one at a time.
const nextFrame = () => new Promise((resolve) => setTimeout(resolve, 60));

function Title({ children, className }) {
  return <h3 className={cn("mb-2 mt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8a8a93]", className)}>{children}</h3>;
}

const tile = "rounded-xl bg-[#f1f1f3] transition-colors hover:bg-[#e9e9ec]";

export default function CreateTools({ actions, still = false }) {
  const addCombo = async (combo) => {
    if (combo.shape) {
      actions.addShape(combo.shape);
      await nextFrame();
    }
    for (const preset of combo.texts) {
      actions.addText(preset);
      await nextFrame();
    }
  };

  return (
    <div className="pb-2">
      <Title>Text combinations</Title>
      <div className="grid grid-cols-2 gap-2">
        {COMBOS.map((combo) => (
          <button key={combo.label} type="button" onClick={() => addCombo(combo)} className={cn(tile, "h-11 px-2 text-[11.5px] font-medium text-[#141418]")}>
            {combo.label}
          </button>
        ))}
      </div>

      <Title className="mt-4">Lines &amp; boxes</Title>
      <div className="grid grid-cols-4 gap-2">
        {LINES.map((item) => (
          <button key={item.label} type="button" onClick={() => actions.addShape(item)} title={`Add ${item.label.toLowerCase()}`} aria-label={`Add ${item.label.toLowerCase()}`} className={cn(tile, "flex aspect-square items-center justify-center")}>
            <span
              className="block w-9"
              style={{
                height: item.h > 0.1 ? 24 : Math.max(2, item.h * 500),
                background: item.grad ? `linear-gradient(90deg, ${item.grad.join(",")})` : item.fill,
                border: item.stroke ? `2px ${item.dash ? "dashed" : "solid"} ${item.stroke}` : undefined,
                borderRadius: (item.radius || 0) * 20,
              }}
            />
          </button>
        ))}
      </div>

      {still && (
        <>
          <Title className="mt-4">Charts, tables &amp; frames</Title>
          <div className="grid grid-cols-2 gap-2">
            {GRAPHICS.map(([label, src]) => (
              <button key={label} type="button" onClick={() => actions.addMedia({ type: "image", src, thumb: src, label })} className={cn(tile, "p-2 text-left")}>
                <img src={src} alt="" className="h-16 w-full object-contain" />
                <span className="mt-1 block truncate text-[11px] font-medium text-[#141418]">{label}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
