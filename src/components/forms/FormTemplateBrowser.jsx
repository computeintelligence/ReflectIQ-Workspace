import { useState } from "react";
import { FORM_TEMPLATES, TEMPLATE_CATEGORIES } from "@/components/forms/form-templates";
import FormTemplateCard from "@/components/forms/FormTemplateCard";
import { cn } from "@/lib/utils";

const FEATURED = 8;

// Pick a template and its questions open in the builder, ready to edit.
export default function FormTemplateBrowser({ onOpen, busy }) {
  const [category, setCategory] = useState("all");
  const [all, setAll] = useState(false);
  const matching = FORM_TEMPLATES.filter((template) => category === "all" || template.category === category);
  const shown = all || category !== "all" ? matching : matching.slice(0, FEATURED);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold text-ink">Start from a template</h2>
        <div role="group" aria-label="Template type" className="flex flex-wrap gap-1">
          {TEMPLATE_CATEGORIES.map((item) => (
            <button key={item.id} type="button" aria-pressed={category === item.id} onClick={() => setCategory(item.id)} className={cn("h-8 rounded-full px-3 text-[12.5px] font-semibold transition-colors", category === item.id ? "bg-ink text-surface" : "text-ink-muted hover:bg-surface hover:text-ink")}>
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <ul className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3 lg:grid-cols-4">
        {shown.map((template) => <li key={template.id} className="min-w-0"><FormTemplateCard template={template} onSelect={onOpen} disabled={busy} /></li>)}
      </ul>
      {matching.length > shown.length && (
        <button type="button" onClick={() => setAll(true)} className="text-[13px] font-semibold text-brand-violet hover:underline">Show all {matching.length} templates</button>
      )}
    </section>
  );
}
