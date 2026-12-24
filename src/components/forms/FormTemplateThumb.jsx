import { cn } from "@/lib/utils";

// Each template's tint, so the browser reads like a gallery of real designs.
const TINT = {
  contact: "from-sky-200 via-sky-100 to-white",
  feedback: "from-amber-200 via-amber-100 to-white",
  rsvp: "from-rose-200 via-rose-100 to-white",
  application: "from-violet-200 via-violet-100 to-white",
  quote: "from-emerald-200 via-emerald-100 to-white",
  signup: "from-lime-200 via-lime-100 to-white",
};

// A small, real preview of the form a template builds: its own fields, drawn as
// the sheet the author will get, floating on the template's colour.
export default function FormTemplateThumb({ template }) {
  const fields = template.schema.components.slice(0, 3);

  return (
    <div
      className={cn(
        "relative flex h-40 items-center justify-center overflow-hidden rounded-xl border border-line bg-gradient-to-br p-4",
        TINT[template.id] || "from-canvas via-canvas to-white"
      )}
    >
      <span className="absolute -left-8 -top-8 h-24 w-24 rounded-full bg-white/45" aria-hidden="true" />
      <span className="absolute -bottom-10 -right-6 h-24 w-24 rounded-full bg-white/35" aria-hidden="true" />

      <div className="relative w-full max-w-[136px] rounded-lg bg-surface p-3 shadow-lift">
        <p className="truncate text-[9px] font-bold leading-tight text-ink">{template.name}</p>
        <div className="mt-2 space-y-1.5">
          {fields.map((field, index) => (
            <div key={`${field.key}-${index}`} className="space-y-0.5">
              <span className="block h-1 w-9 rounded-full bg-line" />
              <span className="block h-3 rounded-[3px] border border-line bg-canvas/70" />
            </div>
          ))}
        </div>
        <span className="mt-2 block h-3 rounded-[3px] bg-brand-violet" />
      </div>
    </div>
  );
}