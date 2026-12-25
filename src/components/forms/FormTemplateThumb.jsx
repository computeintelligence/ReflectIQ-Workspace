import { isLayout, lookOf } from "@/components/forms/form-schema";

const BARS = ["70%", "52%", "62%"];

function Mini({ type, accent }) {
  if (["radio", "selectboxes", "yesno"].includes(type)) {
    return <span className="flex gap-1">{[0, 1].map((n) => <span key={n} className="flex h-3 flex-1 items-center gap-1 rounded-[3px] border border-slate-200 px-1"><span className={type === "selectboxes" ? "h-1.5 w-1.5 rounded-[2px]" : "h-1.5 w-1.5 rounded-full"} style={{ backgroundColor: n ? "#CBD5E1" : accent }} /></span>)}</span>;
  }
  if (["rating", "nps", "scale"].includes(type)) {
    return <span className="flex gap-0.5">{Array.from({ length: 7 }, (_, n) => <span key={n} className="h-3 flex-1 rounded-[2px] border border-slate-200" style={n === 5 ? { backgroundColor: accent } : undefined} />)}</span>;
  }
  if (type === "textarea" || type === "signature") return <span className="block h-5 rounded-[3px] border border-slate-200 bg-slate-50" />;
  return <span className="block h-3 rounded-[3px] border border-slate-200 bg-slate-50" />;
}

// A small, real preview of the form a template builds: its own first fields in
// its own colours. Spans only, since this sits inside the card's <button>.
export default function FormTemplateThumb({ template }) {
  const look = lookOf(template.schema);
  const fields = template.schema.components.filter((field) => !isLayout(field)).slice(0, 3);
  return (
    <span className="flex h-36 w-full min-w-0 items-start justify-center overflow-hidden rounded-xl px-4 pt-4" style={{ background: template.schema.settings?.backdrop ? look.backdrop : look.accent.soft }}>
      <span className="block w-full max-w-[150px] overflow-hidden rounded-t-lg bg-white shadow-[0_6px_20px_-8px_rgba(15,23,42,0.35)] transition-transform duration-200 group-hover:-translate-y-0.5">
        <span className="block h-1.5" style={{ backgroundColor: look.accent.value }} />
        <span className="block space-y-2 p-2.5">
          <span className="block h-1.5 w-2/3 rounded-full bg-slate-700" />
          {fields.map((field, index) => (
            <span key={field.key} className="block space-y-1">
              <span className="block h-1 rounded-full bg-slate-300" style={{ width: BARS[index] }} />
              <Mini type={field.type} accent={look.accent.value} />
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}
