import DocHeader from "@/components/composer/docs/DocHeader";
import DocFooter from "@/components/composer/docs/DocFooter";
import { cn } from "@/lib/utils";

const SAMPLE = {
  header: "The long way home",
  headerSub: "Ana Rivera",
  footer: "© Ana Rivera · All rights reserved",
  footerSub: "hello@anarivera.com",
};

// The header and footer designs as a gallery of live previews — each tile is the
// real component, drawn at the size of a sheet in miniature and filled with the
// design's own sample content until the author writes their own.
export default function ChromeGallery({ kind = "header", templates, value, onPick, prefs }) {
  const Preview = kind === "header" ? DocHeader : DocFooter;
  const templateKey = kind === "header" ? "headerTemplate" : "footerTemplate";
  const textKey = kind === "header" ? "header" : "footer";
  const subKey = kind === "header" ? "headerSub" : "footerSub";

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {templates.map((template) => {
        const sample = template.sample || {};
        const previewPrefs = {
          ...SAMPLE,
          ...prefs,
          [templateKey]: template.id,
          [textKey]: String(prefs?.[textKey] || "").trim() || sample.title || SAMPLE[textKey],
          [subKey]: String(prefs?.[subKey] || "").trim() || sample.sub || "",
        };

        return (
          <button
            key={template.id}
            type="button"
            onClick={() => onPick(template.id)}
            aria-pressed={value === template.id}
            className={cn(
              "rounded-xl border p-2 text-left transition-colors",
              value === template.id
                ? "border-brand-violet bg-brand-violet/5"
                : "border-line hover:border-brand-violet/40"
            )}
          >
            <div className="mb-2 flex h-[64px] flex-col justify-center overflow-hidden rounded-md bg-white px-1.5 ring-1 ring-line">
              {template.id === "none" ? (
                <span className="text-center text-[8px] text-ink-muted">—</span>
              ) : (
                <Preview prefs={previewPrefs} pages={12} compact />
              )}
            </div>
            <span className="block text-[11px] font-semibold leading-tight text-ink">{template.label}</span>
            <span className="block text-[10px] leading-tight text-ink-muted">{template.note}</span>
          </button>
        );
      })}
    </div>
  );
}