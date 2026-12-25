import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DOC_TEMPLATES, DOC_TEMPLATE_CATEGORIES } from "@/lib/doc-templates";
import { cn } from "@/lib/utils";

// Ready-made documents. Each card is a miniature of the page it inserts.
export default function DocTemplates({ open, onClose, onInsert }) {
  const [category, setCategory] = useState("All");
  const shown = DOC_TEMPLATES.filter((t) => category === "All" || t.category === category);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[88vh] overflow-y-auto rounded-2xl sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Document templates</DialogTitle>
          <DialogDescription>Start from a finished structure and replace the [brackets] with your own words.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-1.5">
          {DOC_TEMPLATE_CATEGORIES.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setCategory(name)}
              className={cn(
                "rounded-full border px-3 py-1 text-[12px] font-medium",
                category === name ? "border-brand-violet bg-brand-violet/10 text-brand-violet" : "border-line text-ink-muted hover:bg-muted"
              )}
            >
              {name}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {shown.map((template) => (
            <button
              key={template.id}
              type="button"
              onClick={() => {
                onInsert(template.html);
                onClose();
              }}
              className="group overflow-hidden rounded-2xl border border-line bg-surface text-left shadow-soft transition-transform duration-200 hover:-translate-y-0.5 hover:border-brand-violet/40"
            >
              <div className="relative h-32 overflow-hidden bg-[#F6F7FA] p-3">
                <div className="h-full rounded-md bg-white p-2.5 shadow-sm">
                  <div className="mb-2 h-2 w-1/2 rounded-full" style={{ background: template.accent }} />
                  {[90, 100, 72, 100, 84, 60].map((w, i) => (
                    <div key={i} className="mb-1.5 h-1 rounded-full bg-[#E5E7EB]" style={{ width: `${w}%` }} />
                  ))}
                </div>
              </div>
              <div className="p-3">
                <p className="text-sm font-semibold text-ink">{template.name}</p>
                <p className="text-[11px] text-ink-muted">{template.blurb}</p>
              </div>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
