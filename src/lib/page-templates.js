// Page designs for the writing surface. The look itself lives in index.css
// under .doc-page[data-template="…"], so the gallery previews and the real page
// are drawn from one set of rules.
export const PAGE_TEMPLATES = [
  { id: "plain", name: "Plain page", blurb: "Just your words on white" },
  { id: "classic", name: "Classic Manuscript", blurb: "Cream paper, serif titles, drop cap" },
  { id: "editorial", name: "Modern Editorial", blurb: "Accent rule, tracked section labels" },
  { id: "magazine", name: "Magazine Feature", blurb: "Display headline, oversized pull quotes" },
  { id: "minimal", name: "Quiet Minimal", blurb: "Airy spacing, letterspaced titles" },
  { id: "vintage", name: "Vintage Press", blurb: "Aged paper, ornamental double rules" },
  { id: "zine", name: "Bold Zine", blurb: "Heavy uppercase titles, highlighter accent" },
];

export const DEFAULT_PAGE_TEMPLATE = "plain";

export function pageTemplate(id) {
  return PAGE_TEMPLATES.find((template) => template.id === id) || PAGE_TEMPLATES[0];
}