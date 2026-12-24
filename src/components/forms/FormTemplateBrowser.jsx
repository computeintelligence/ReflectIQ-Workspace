import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { FORM_TEMPLATES } from "@/components/office/FormTemplates";
import FormTemplateThumb from "@/components/forms/FormTemplateThumb";
import { createDoc, docPath } from "@/lib/office";

const CATEGORY = {
  contact: "leads",
  signup: "leads",
  feedback: "feedback",
  rsvp: "event",
  application: "hiring",
  quote: "sales",
};

const TYPES = [
  { id: "all", label: "All types" },
  { id: "leads", label: "Contact & leads" },
  { id: "feedback", label: "Feedback" },
  { id: "event", label: "Events" },
  { id: "hiring", label: "Hiring" },
  { id: "sales", label: "Sales" },
];

const hasType = (template, types) => template.schema.components.some((field) => types.includes(field.type));

const CHECKS = [
  { id: "email", label: "Collect emails", test: (template) => hasType(template, ["email"]) },
  { id: "number", label: "Collect a number", test: (template) => hasType(template, ["number"]) },
  { id: "choices", label: "With choices", test: (template) => hasType(template, ["radio", "select"]) },
];

// Browse templates: pick one and its fields open in the builder, ready to edit.
export default function FormTemplateBrowser() {
  const navigate = useNavigate();
  const [type, setType] = useState("all");
  const [checks, setChecks] = useState([]);
  const [busy, setBusy] = useState(false);

  const shown = FORM_TEMPLATES.filter((template) => {
    if (type !== "all" && CATEGORY[template.id] !== type) return false;
    return CHECKS.every((check) => !checks.includes(check.id) || check.test(template));
  });

  const open = async (template) => {
    if (busy) return;
    setBusy(true);
    try {
      const record = await createDoc("form", {
        title: template ? template.name : "Untitled form",
        snapshot: template ? template.schema : { display: "form", components: [] },
      });
      navigate({ to: docPath(record) });
    } catch (error) {
      toast.error(error?.message || "We couldn't create that form.");
    } finally {
      setBusy(false);
    }
  };

  const toggle = (id) =>
    setChecks((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));

  return (
    <section className="space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <h2 className="text-[15px] font-bold text-ink">Browse templates</h2>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line pb-3">
        <label className="relative">
          <span className="sr-only">Template type</span>
          <select
            value={type}
            onChange={(event) => setType(event.target.value)}
            className="h-8 rounded-lg border border-line bg-surface pl-2.5 pr-6 text-[12px] font-medium text-ink focus:outline-none"
          >
            {TYPES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        {CHECKS.map((check) => (
          <label key={check.id} className="flex cursor-pointer items-center gap-1.5 text-[12px] text-ink-muted">
            <input
              type="checkbox"
              checked={checks.includes(check.id)}
              onChange={() => toggle(check.id)}
              className="h-3.5 w-3.5 rounded border-line accent-brand-violet"
            />
            {check.label}
          </label>
        ))}

        <button
          type="button"
          onClick={() => open(null)}
          disabled={busy}
          className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-violet px-3.5 text-[12px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Create new form
        </button>
      </div>

      {shown.length === 0 ? (
        <p className="py-6 text-center text-[12px] text-ink-muted">
          No template matches those filters. Clear one to see more.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {shown.map((template) => (
            <li key={template.id}>
              <button
                type="button"
                onClick={() => open(template)}
                disabled={busy}
                className="group w-full rounded-xl text-left transition-transform duration-300 hover:-translate-y-0.5 disabled:opacity-60"
              >
                <FormTemplateThumb template={template} />
                <p className="mt-2.5 truncate text-[12.5px] font-bold text-ink transition-colors group-hover:text-brand-violet">
                  {template.name}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-ink-muted">{template.description}</p>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}