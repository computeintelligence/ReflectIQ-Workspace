import FormTemplateThumb from "@/components/forms/FormTemplateThumb";

// One template in the gallery: a light gray preview panel with the template's own
// form drawn inside, and two short lines of caption underneath.
export default function FormTemplateCard({ template, onSelect, disabled }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(template)}
      disabled={disabled}
      aria-busy={disabled || undefined}
      className="group flex h-full w-full min-w-0 flex-col rounded-2xl border border-line bg-surface p-2 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-violet/40 hover:shadow-lift focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:border-line disabled:hover:shadow-none"
    >
      <FormTemplateThumb template={template} />

      <span className="block min-w-0 px-1.5 pb-1 pt-2.5">
        <span className="block truncate text-[13px] font-semibold text-ink transition-colors group-hover:text-brand-violet">
          {template.name}
        </span>
        <span className="mt-0.5 block truncate text-[11.5px] leading-snug text-ink-muted">{template.description}</span>
      </span>
    </button>
  );
}
