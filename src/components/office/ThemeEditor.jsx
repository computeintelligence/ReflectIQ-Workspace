import { DECK_FONTS, DECK_THEMES } from "@/lib/deck-theme";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const SWATCHES = {
  primary: ["#1a1a1f", "#f8fafc", "#0f2b25", "#3b1d2b", "#1e3a8a"],
  accent: ["#6d4aff", "#0f766e", "#db2777", "#a16207", "#2563eb"],
  surface: ["#ffffff", "#fdfaf3", "#f2fdf9", "#fff7fb", "#12121a"],
};

const ROWS = [
  { key: "primary", label: "Text" },
  { key: "accent", label: "Accent" },
  { key: "surface", label: "Background" },
];

// The deck's design system: the three colours and the typeface every slide
// follows. Changing one here restyles the whole presentation.
export default function ThemeEditor({ open, onOpenChange, theme, onApply }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Theme</DialogTitle>
          <DialogDescription>The colours and type every slide in this deck follows.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Presets</p>
            <div className="grid grid-cols-5 gap-1.5">
              {DECK_THEMES.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApply({ ...preset })}
                  aria-label={preset.label}
                  className={cn(
                    "rounded-lg border p-1 transition-colors",
                    theme.primary === preset.primary && theme.surface === preset.surface
                      ? "border-brand-violet ring-2 ring-brand-violet/30"
                      : "border-line hover:border-brand-violet/40"
                  )}
                >
                  <span
                    className="flex h-8 w-full items-end justify-start rounded"
                    style={{ background: preset.surface, border: "1px solid rgba(0,0,0,0.08)" }}
                  >
                    <span className="m-1 h-2 w-2 rounded-full" style={{ background: preset.accent }} />
                  </span>
                  <span className="mt-1 block truncate text-[9px] font-semibold text-ink-muted">{preset.label}</span>
                </button>
              ))}
            </div>
          </div>

          {ROWS.map((row) => (
            <div key={row.key}>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{row.label}</p>
              <div className="flex items-center gap-1.5">
                {SWATCHES[row.key].map((color) => (
                  <button
                    key={`${row.key}-${color}`}
                    type="button"
                    aria-label={`${row.label} ${color}`}
                    onClick={() => onApply({ [row.key]: color })}
                    style={{ background: color }}
                    className={cn(
                      "h-7 w-7 rounded-md border transition-transform hover:scale-110",
                      theme[row.key] === color ? "border-brand-violet ring-2 ring-brand-violet/30" : "border-line"
                    )}
                  />
                ))}
                <label className="ml-1 inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-line px-2 text-[10px] font-semibold text-ink-muted hover:text-ink">
                  Custom
                  <input
                    type="color"
                    value={theme[row.key] || "#ffffff"}
                    onChange={(event) => onApply({ [row.key]: event.target.value })}
                    className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                    aria-label={`Custom ${row.label.toLowerCase()} colour`}
                  />
                </label>
              </div>
            </div>
          ))}

          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Typeface</p>
            <div className="grid grid-cols-3 gap-1.5">
              {DECK_FONTS.map((font) => (
                <button
                  key={font.id}
                  type="button"
                  onClick={() => onApply({ font: font.id })}
                  style={{ fontFamily: font.stack }}
                  className={cn(
                    "rounded-lg border px-2 py-2 text-xs font-semibold transition-colors",
                    (theme.font || "sans") === font.id
                      ? "border-brand-violet bg-brand-violet/10 text-brand-violet"
                      : "border-line text-ink-muted hover:border-brand-violet/40 hover:text-ink"
                  )}
                >
                  {font.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}