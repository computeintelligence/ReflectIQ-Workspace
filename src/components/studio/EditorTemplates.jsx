import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

// A literal map so Tailwind keeps every gradient.
const ACCENTS = {
  violet: "from-violet-500 via-purple-500 to-fuchsia-500",
  sky: "from-sky-500 via-cyan-500 to-teal-400",
  emerald: "from-emerald-500 via-teal-500 to-cyan-500",
  amber: "from-amber-400 via-orange-500 to-rose-500",
  rose: "from-rose-500 via-pink-500 to-fuchsia-500",
  slate: "from-slate-700 via-slate-800 to-slate-900",
  indigo: "from-indigo-500 via-blue-600 to-violet-600",
};

// The template gallery each studio opens: visual cards, one click to load.
export default function EditorTemplates({ open, onOpenChange, templates = [], onPick, title, description, blankLabel }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((template) => (
            <button
              key={template.id}
              type="button"
              onClick={() => onPick(template)}
              className="group overflow-hidden rounded-2xl border border-line bg-surface text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-violet/40 hover:shadow-lg"
            >
              <div
                className={cn(
                  "relative flex h-24 items-end bg-gradient-to-br p-3",
                  ACCENTS[template.accent] || ACCENTS.violet
                )}
              >
                <span className="text-2xl drop-shadow-sm" aria-hidden="true">
                  {template.emoji}
                </span>
                <span className="absolute right-2 top-2 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur">
                  {template.kind}
                </span>
              </div>
              <div className="space-y-1 p-3">
                <p className="text-sm font-semibold text-ink">{template.name}</p>
                <p className="text-[11px] leading-snug text-ink-muted">{template.description}</p>
                <p className="pt-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-violet">
                  {template.meta}
                </p>
              </div>
            </button>
          ))}

          {blankLabel && (
            <button
              type="button"
              onClick={() => onPick(null)}
              className="flex min-h-[172px] flex-col items-start justify-end gap-1 rounded-2xl border border-dashed border-line bg-canvas p-3 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-violet/40"
            >
              <span className="text-2xl" aria-hidden="true">
                ✨
              </span>
              <span className="text-sm font-semibold text-ink">{blankLabel}</span>
              <span className="text-[11px] leading-snug text-ink-muted">Start empty and build it yourself.</span>
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}