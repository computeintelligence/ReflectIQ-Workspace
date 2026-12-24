import { deckFont } from "@/lib/deck-theme";

// reveal.js is the presentation engine under the slide editor: it owns the
// fixed 16:9 surface, the transitions, the keyboard and the progress. These two
// helpers translate the deck's own vocabulary into the engine's.
export function revealTransition(id) {
  return ["fade", "slide", "zoom", "convex", "concave", "none"].includes(id) ? id : "fade";
}

// The deck's theme becomes the engine's design tokens, so the paper, ink and
// accent the author chose drive the presentation itself — no theme file needed.
export function revealThemeVars(theme) {
  return {
    "--r-background-color": theme.surface,
    "--r-main-color": theme.primary,
    "--r-heading-color": theme.primary,
    "--r-link-color": theme.accent,
    "--r-selection-color": "#ffffff",
    "--r-selection-background-color": theme.accent,
    "--r-main-font": deckFont(theme.font),
    "--r-heading-font": deckFont(theme.font),
    "--r-main-font-size": "40px",
    "--r-main-line-height": "1.4",
    "--r-block-margin": "0px",
    "--r-heading-text-transform": "none",
    "--r-heading-text-shadow": "none",
    "--r-heading-font-weight": "700",
    "--r-controls-color": theme.primary,
  };
}

// A fixed 1280 × 720 slide that the engine scales to whatever space it is given
// — the same behaviour on the editing canvas and on a projector.
export function revealConfig({ transition }) {
  return {
    embedded: true,
    width: 1280,
    height: 720,
    margin: 0,
    minScale: 0.1,
    maxScale: 2,
    center: false,
    controls: false,
    progress: false,
    slideNumber: false,
    keyboard: false,
    touch: false,
    overview: false,
    hash: false,
    history: false,
    respondToHashChanges: false,
    transition: revealTransition(transition),
    transitionSpeed: "default",
    backgroundTransition: "fade",
    fragments: true,
    autoSlide: 0,
    loop: false,
    shuffle: false,
  };
}