// Presets for the graphics studio. A design is a small, saved object on the
// document it belongs to (format, theme, copy, background) rendered by
// DesignCanvas and exported as a PNG — no canvas library and nothing to keep in
// sync.

export const FORMATS = [
  { id: "cover", label: "Cover", width: 420, height: 630, aspect: "2:3", media: "image" },
  { id: "square", label: "Square post", width: 420, height: 420, aspect: "1:1", media: "image" },
  { id: "story", label: "Story", width: 340, height: 604, aspect: "9:16", media: "image" },
  { id: "quote", label: "Quote card", width: 400, height: 500, aspect: "4:5", media: "image" },
  { id: "thumbnail", label: "Video thumbnail", width: 480, height: 270, aspect: "16:9", media: "image" },
  { id: "video", label: "Vertical video", width: 340, height: 604, aspect: "9:16", media: "video" },
];

export const DESIGN_THEMES = [
  {
    id: "aurora",
    label: "Aurora",
    background: "linear-gradient(160deg, #6D4AFF 0%, #A64BD8 52%, #F06AA8 100%)",
    ink: "#FFFFFF",
    sub: "rgba(255,255,255,0.82)",
    rule: "rgba(255,255,255,0.55)",
  },
  {
    id: "midnight",
    label: "Midnight",
    background: "linear-gradient(170deg, #0B1020 0%, #131A33 60%, #1E2A4A 100%)",
    ink: "#F8FAFC",
    sub: "rgba(248,250,252,0.72)",
    rule: "#FBBF24",
  },
  {
    id: "paper",
    label: "Paper",
    background: "linear-gradient(180deg, #FBF7EF 0%, #F1E7D6 100%)",
    ink: "#2A241C",
    sub: "rgba(42,36,28,0.66)",
    rule: "#B8A98F",
  },
  {
    id: "forest",
    label: "Forest",
    background: "linear-gradient(165deg, #0F3D2E 0%, #14563F 55%, #0A2A20 100%)",
    ink: "#ECFDF5",
    sub: "rgba(236,253,245,0.75)",
    rule: "#6EE7B7",
  },
  {
    id: "noir",
    label: "Noir",
    background: "linear-gradient(180deg, #0A0A0A 0%, #171717 100%)",
    ink: "#FFFFFF",
    sub: "rgba(255,255,255,0.65)",
    rule: "#E11D48",
  },
  {
    id: "sunrise",
    label: "Sunrise",
    background: "linear-gradient(160deg, #F97316 0%, #E11D48 70%, #9F1239 100%)",
    ink: "#FFFFFF",
    sub: "rgba(255,255,255,0.85)",
    rule: "rgba(255,255,255,0.6)",
  },
  {
    id: "linen",
    label: "Linen",
    background: "linear-gradient(180deg, #F5F3FF 0%, #E0E7FF 100%)",
    ink: "#1E1B4B",
    sub: "rgba(30,27,75,0.62)",
    rule: "#6366F1",
  },
  {
    id: "cobalt",
    label: "Cobalt",
    background: "linear-gradient(170deg, #1D4ED8 0%, #1E3A8A 60%, #0F172A 100%)",
    ink: "#F8FAFC",
    sub: "rgba(248,250,252,0.76)",
    rule: "#93C5FD",
  },
];

export const DESIGN_FONTS = {
  display: 'Georgia, "Times New Roman", serif',
  serif: 'Georgia, Garamond, "Times New Roman", serif',
  sans: '"Helvetica Neue", Helvetica, Arial, sans-serif',
  mono: 'ui-monospace, "SFMono-Regular", Menlo, monospace',
};

export const FONT_CHOICES = [
  { value: "display", label: "Display serif" },
  { value: "serif", label: "Serif" },
  { value: "sans", label: "Sans" },
  { value: "mono", label: "Mono" },
];

export const DEFAULT_DESIGN = {
  format: "cover",
  theme: "aurora",
  align: "left",
  font: "display",
  headline: "",
  subhead: "",
  author: "",
  scale: 1,
  tracking: 0.02,
  uppercase: true,
  scrim: 0,
  background_url: "",
};

export function formatById(id) {
  return FORMATS.find((format) => format.id === id) || FORMATS[0];
}

export function themeById(id) {
  return DESIGN_THEMES.find((theme) => theme.id === id) || DESIGN_THEMES[0];
}

export function designForBook(book) {
  return {
    ...DEFAULT_DESIGN,
    headline: book?.title || "",
    subhead: book?.subtitle || "",
    author: book?.cover_author || "",
    ...(book?.design || {}),
  };
}