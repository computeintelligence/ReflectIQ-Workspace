// The choices the slide editor offers: the layouts a slide can take, the
// transitions the presentation engine can play, and the papers and inks a
// single slide may use instead of the deck's theme.
export const LAYOUTS = [
  { id: "title", label: "Title" },
  { id: "section", label: "Section" },
  { id: "bullets", label: "Bullets" },
  { id: "two-column", label: "Two columns" },
  { id: "comparison", label: "Comparison" },
  { id: "quote", label: "Quote" },
  { id: "image", label: "Image" },
  { id: "media", label: "Media + caption" },
  { id: "blank", label: "Blank" },
];

export const TRANSITIONS = [
  { id: "fade", label: "Fade" },
  { id: "slide", label: "Slide" },
  { id: "zoom", label: "Zoom" },
  { id: "convex", label: "Convex" },
  { id: "concave", label: "Concave" },
  { id: "none", label: "None" },
];

export const BACKGROUNDS = ["#ffffff", "#f6f4ff", "#1a1a1f", "#fff7ed", "#ecfeff", "#fdf2f8"];
export const INKS = ["#1a1a1f", "#6d4aff", "#b91c1c", "#0f766e", "#ffffff"];