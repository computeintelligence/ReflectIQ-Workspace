// Palettes and type pairings for the premium templates. `bg` and `ink` contrast,
// as do `bg` and `accent`; `accent2` is a supporting wash behind `ink`.
const theme = (label, bg, ink, accent, accent2, head = "playfair", body = "poppins", weight = 800) => ({ label, bg, ink, accent, accent2, head, body, weight });

export const THEMES = [
  theme("Ivory and terracotta", "#f6f1e7", "#22201c", "#b4532f", "#ead9c4"),
  theme("Midnight and gold", "#10131f", "#f5efe0", "#d4af5f", "#232a42"),
  theme("Sage and cream", "#eef0e6", "#233026", "#53704f", "#d3dcc7", "lora"),
  theme("Cobalt studio", "#f4f5fb", "#11163a", "#2743d6", "#d6dcfa", "montserrat"),
  theme("Plum evening", "#22102b", "#fbeefa", "#f08bc0", "#47204f"),
  theme("Blush editorial", "#fbe9e6", "#3a1520", "#b8324f", "#f5cbc5", "lora"),
  theme("Forest club", "#0f2a22", "#eef5e9", "#c7e36b", "#1d4639", "montserrat"),
  theme("Mono gallery", "#f2f2f0", "#111114", "#4b4b52", "#dcdcd8", "montserrat"),
  theme("Sunset poster", "#fff1dc", "#2b1608", "#d9480f", "#ffd59a", "oswald", "poppins", 700),
  theme("Ocean ink", "#062b3f", "#e8f7fb", "#4fd1c5", "#0d4763", "poppins"),
  theme("Lilac modern", "#f1ecff", "#221542", "#6b3fd4", "#ddd0ff", "poppins"),
  theme("Charcoal and lime", "#161618", "#f4f4f2", "#c6f432", "#2c2c31", "montserrat"),
  theme("Burgundy reserve", "#3b0d18", "#f8ead9", "#e0a96d", "#5c1a29"),
];
