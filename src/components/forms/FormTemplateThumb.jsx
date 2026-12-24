// A small, real preview of the form a template builds: its own fields, drawn as
// the sheet the author will get, sitting on the light gray thumbnail panel.
// Spans only — this sits inside the card's <button>.
export default function FormTemplateThumb({ template }) {
  const fields = template.schema.components.slice(0, 3);

  return (
    <span className="relative flex h-40 w-full items-center justify-center overflow-hidden rounded-xl bg-canvas p-4">
      <span className="relative block w-full max-w-[124px] rounded-lg border border-line bg-surface p-2.5 shadow-soft transition-shadow duration-200 group-hover:shadow-lift">
        <span className="block truncate text-[8.5px] font-semibold leading-tight text-ink">{template.name}</span>
        <span className="mt-1.5 block space-y-1">
          {fields.map((field, index) => (
            <span key={`${field.key}-${index}`} className="block space-y-[3px]">
              <span className="block h-[3px] w-8 rounded-full bg-line" />
              <span className="block h-2.5 rounded-[3px] border border-line bg-canvas" />
            </span>
          ))}
        </span>
        <span className="mt-1.5 block h-2.5 rounded-[3px] bg-brand-violet" />
      </span>
    </span>
  );
}
