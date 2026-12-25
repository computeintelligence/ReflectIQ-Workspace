import { FilePlus2 } from "lucide-react";
import FormTemplateCard from "@/components/forms/FormTemplateCard";
import { FORM_TEMPLATES } from "@/components/forms/form-templates";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function TemplatesDialog({ open, onOpenChange, onPick }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88svh] max-w-4xl overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle>Start from a template</DialogTitle>
          <DialogDescription>It replaces the questions on this form. Undo brings them back.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <button type="button" onClick={() => onPick({ display: "form", components: [] })} className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-canvas text-[13px] font-semibold text-ink hover:border-brand-violet/50">
            <FilePlus2 className="h-6 w-6 text-brand-violet" aria-hidden="true" />
            Blank form
          </button>
          {FORM_TEMPLATES.map((template) => <FormTemplateCard key={template.id} template={template} onSelect={() => onPick(template.schema)} />)}
        </div>
      </DialogContent>
    </Dialog>
  );
}
