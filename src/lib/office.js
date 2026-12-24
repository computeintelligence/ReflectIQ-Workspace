import { backend } from "@/api/backend";
import { resolveDeckTheme } from "@/lib/deck-theme";

export const KIND_META = {
  docx: { label: "DOCX", one: "document", route: "/composer" },
  sheet: { label: "Spreadsheet", one: "spreadsheet", route: "/sheets" },
  slides: { label: "Presentation", one: "presentation", route: "/slides" },
  form: { label: "Form", one: "form", route: "/forms" },
  design: { label: "Design", one: "design", route: "/design" },
  pdf: { label: "PDF", one: "PDF", route: "/sign" },
  image: { label: "Image", one: "image", route: "/storage" },
  upload: { label: "File", one: "file", route: "/storage" },
};

export function formatBytes(bytes) {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${Math.round(value / 1024)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

export function kindFromFile(file) {
  const name = String(file?.name || "").toLowerCase();
  const type = String(file?.type || "");
  if (type.startsWith("image/")) return "image";
  if (type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  return "upload";
}

// A new file in the workspace: the record Storage lists, and the thing the
// editor saves into.
export function createDoc(kind, extra = {}) {
  return backend.entities.DocFile.create({
    kind,
    folder: "My files",
    title: `Untitled ${KIND_META[kind]?.one || "file"}`,
    ...extra,
  });
}

export function docPath(file) {
  if (!file) return "/storage";
  if (file.kind === "sheet") return `/sheets/${file.id}`;
  if (file.kind === "slides") return `/slides/${file.id}`;
  if (file.kind === "form") return `/forms/${file.id}`;
  if (file.kind === "pdf") return `/sign?file=${file.id}`;
  return "/storage";
}

// A private file is read through the app itself, so a PDF viewer or a download
// never depends on storage handing a browser a cross-origin file.
export function fileUrl(uri) {
  return `/api/file?uri=${encodeURIComponent(uri || "")}`;
}

export const BLANK_SLIDE = {
  layout: "title",
  title: "Slide title",
  body: "",
  image_url: "",
  background: "#ffffff",
  color: "#1a1a1f",
};

export const BLANK_DECK = {
  theme: "violet",
  slides: [
    { ...BLANK_SLIDE, layout: "title", title: "Your presentation", body: "A subtitle line" },
    { ...BLANK_SLIDE, layout: "bullets", title: "Agenda", body: "First point\nSecond point\nThird point" },
  ],
};

export function deckOf(snapshot) {
  if (snapshot && Array.isArray(snapshot.slides) && snapshot.slides.length) {
    return { ...snapshot, theme: resolveDeckTheme(snapshot.theme) };
  }
  return { ...BLANK_DECK, theme: resolveDeckTheme(BLANK_DECK.theme) };
}