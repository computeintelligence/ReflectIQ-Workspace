import { useState } from "react";
import { FORM_TEMPLATES, TEMPLATE_CATEGORIES } from "@/components/forms/form-templates";
import FormTemplateCard from "@/components/forms/FormTemplateCard";
import Section from "@/components/files/Section";
import { cn } from "@/lib/utils";

const FEATURED = 4;

// Pick a template and its questions open in the builder, ready to edit.
export default function FormTemplateBrowser({ onOpen, busy }) {
  const [category, setCategory] = useState("all");
  const [all, setAll] = useState(false);
  const matching = FORM_TEMPLATES.filter((template) => !all || category === "all" || template.category === category);
  const shown = all ? matching : matching.slice(0, FEATURED);

  return (
    <Section title="Start from a template" total={matching.length} few={FEATURED} all={all} onAll={setAll} noun="templates">
      {all && (
        <div role="group" aria-label="Template type" className="flex flex-wrap gap-1">
          {TEMPLATE_CATEGORIES.map((item) => (
            <button key={item.id} type="button" aria-pressed={category === item.id} onClick={() => setCategory(item.id)} className={cn("h-9 rounded-full px-3.5 text-[13px] transition-colors", category === item.id ? "bg-ink text-surface" : "text-ink-muted hover:text-ink")}>
              {item.label}
            </button>
          ))}
        </div>
      )}
      <ul className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3 md:grid-cols-4">
        {shown.map((template) => <li key={template.id} className="min-w-0"><FormTemplateCard template={template} onSelect={onOpen} disabled={busy} /></li>)}
      </ul>
    </Section>
  );
}
