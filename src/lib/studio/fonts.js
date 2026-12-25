import { FONTS } from "@/lib/studio/library";

// The studio's web fonts load from Google Fonts the first time a design is
// opened. Canvases don't wait for fonts, so callers get a promise to redraw on.
let loading = null;

export function loadStudioFonts() {
  if (typeof document === "undefined") return Promise.resolve();
  if (!loading) {
    const families = Object.values(FONTS)
      .filter((font) => font.web)
      .map((font) => `family=${font.web}`)
      .join("&");
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
    document.head.appendChild(link);
    loading = new Promise((resolve) => {
      link.onload = () => {
        const faces = Object.values(FONTS)
          .filter((font) => font.web)
          .flatMap((font) => {
            const name = font.css.split(",")[0].replace(/'/g, "").trim();
            return [`400 20px "${name}"`, `700 20px "${name}"`];
          });
        Promise.allSettled(faces.map((face) => document.fonts.load(face))).then(resolve);
      };
      link.onerror = () => resolve();
      setTimeout(resolve, 8000);
    });
  }
  return loading;
}
