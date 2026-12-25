// The colour and type a presentation is dressed in. A deck carries one theme and
// every slide follows it, unless a single slide sets its own background or ink.
export const DECK_THEMES = [
  { id: "violet", label: "Violet", primary: "#1a1a1f", accent: "#6d4aff", surface: "#ffffff", font: "sans" },
  { id: "midnight", label: "Midnight", primary: "#f8fafc", accent: "#818cf8", surface: "#12121a", font: "sans" },
  { id: "paper", label: "Paper", primary: "#2b2b2b", accent: "#a16207", surface: "#fdfaf3", font: "serif" },
  { id: "mint", label: "Mint", primary: "#0f2b25", accent: "#0f766e", surface: "#f2fdf9", font: "sans" },
  { id: "sunset", label: "Sunset", primary: "#3b1d2b", accent: "#db2777", surface: "#fff7fb", font: "sans" },
];

export const DECK_FONTS = [
  { id: "sans", label: "Sans", stack: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif" },
  { id: "serif", label: "Serif", stack: "Georgia, 'Times New Roman', serif" },
  { id: "mono", label: "Mono", stack: "ui-monospace, SFMono-Regular, Menlo, monospace" },
];

export function deckFont(id) {
  return (DECK_FONTS.find((font) => font.id === id) || DECK_FONTS[0]).stack;
}

// A deck may still hold a theme name from an earlier version, so both a name and
// a saved theme object resolve to a complete theme.
export function resolveDeckTheme(value) {
  const named = DECK_THEMES.find((theme) => theme.id === value);
  if (named) return { ...named };
  if (value && typeof value === "object") return { ...DECK_THEMES[0], ...value };
  return { ...DECK_THEMES[0] };
}