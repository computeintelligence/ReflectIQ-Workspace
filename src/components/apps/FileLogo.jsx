import AppLogo from "@/components/apps/AppLogo";

// Every saved file shows the logo of the app that owns it — the same live mark
// the homepage uses — so a list reads at a glance instead of in grey glyphs.
const APP_OF_KIND = {
  docx: "documents",
  sheet: "sheets",
  slides: "slides",
  form: "forms",
  design: "design",
  pdf: "sign",
  image: "storage",
  upload: "storage",
};

export function appForKind(kind) {
  return APP_OF_KIND[kind] || "documents";
}

export default function FileLogo({ kind, size = 32, className }) {
  return <AppLogo app={appForKind(kind)} size={size} className={className} />;
}
