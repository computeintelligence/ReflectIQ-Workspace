import { useState } from "react";
import { ChoicePills, SearchPill } from "@/components/automations/controls";
import TemplateGrid from "@/components/automations/templates/TemplateGrid";
import { TEMPLATE_CATEGORIES, TEMPLATES } from "@/lib/automations/templates";

const CHOICES = [["all", "All"], ...TEMPLATE_CATEGORIES.filter((name) => TEMPLATES.some((template) => template.category === name)).map((name) => [name, name])];

export default function TemplateGallery({ busy, onPick }) {
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase();
  const shown = TEMPLATES.filter((template) => (category === "all" || template.category === category) && `${template.name} ${template.description}`.toLowerCase().includes(words));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ChoicePills label="Category" value={category} onChange={setCategory} options={CHOICES} />
        <SearchPill label="Search templates" value={query} onChange={setQuery} className="w-full sm:w-60" />
      </div>
      {shown.length ? <TemplateGrid templates={shown} busy={busy} onPick={onPick} /> : <p className="py-10 text-center text-[13px] text-ink-muted">No template matches. Try describing what you need in the box above.</p>}
    </div>
  );
}
