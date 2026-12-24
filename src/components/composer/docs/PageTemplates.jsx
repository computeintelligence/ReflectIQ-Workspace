import { Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PAGE_TEMPLATES } from "@/lib/page-templates";
import { cn } from "@/lib/utils";

// A miniature of a page design, drawn with the very rules the page uses, so a
// thumbnail is a truthful picture of the finished page.
export function TemplatePreview({ id, className }) {
  return (
    <div className={cn("doc-page overflow-hidden", className)} data-template={id}>
      <div className="doc-surface p-3 text-[9px] leading-[1.55]">
        <h2>Chapter One</h2>
        <h1>The Quiet Harbour</h1>
        <p>The harbour was quiet before the boats came in, gulls turning over the grey water.</p>
        <blockquote>“Every morning began the same way.”</blockquote>
      </div>
    </div>
  );
}

// The template gallery: every design shown as a page you can look at, not a
// line of text in a list.
export default function PageTemplates({ open, onClose, value, onSelect }) {
  const choose = (id) => {
    onSelect(id);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[88vh] overflow-y-auto rounded-[24px] sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Page templates</DialogTitle>
          <DialogDescription>
            Every design restyles the page you are writing on straight away. Your words stay exactly as they are.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          {PAGE_TEMPLATES.map((template) => {
            const active = value === template.id;
            return (
              <button
                key={template.id}
                type="button"
                onClick={() => choose(template.id)}
                aria-pressed={active}
                className={cn(
                  "group overflow-hidden rounded-2xl border bg-surface text-left shadow-soft transition-transform duration-200 hover:-translate-y-0.5",
                  active ? "border-brand-violet ring-2 ring-brand-violet/30" : "border-line hover:border-brand-violet/40"
                )}
              >
                <TemplatePreview
                  id={template.id}
                  className="aspect-[4/5] w-full border-b border-line"
                />
                <span className="flex items-start justify-between gap-2 p-2.5">
                  <span className="min-w-0">
                    <span className="block text-[12.5px] font-semibold leading-tight text-ink">{template.name}</span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-ink-muted">{template.blurb}</span>
                  </span>
                  <span
                    className={cn(
                      "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full",
                      active ? "bg-brand-violet text-white" : "border border-line text-transparent"
                    )}
                  >
                    <Check className="h-2.5 w-2.5" aria-hidden="true" />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}