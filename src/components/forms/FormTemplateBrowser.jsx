import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { FORM_TEMPLATES } from "@/components/office/FormTemplates";
import FormTemplateCard from "@/components/forms/FormTemplateCard";
import TemplateFilters from "@/components/forms/TemplateFilters";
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
    <section className="space-y-4">
      <h2 className="text-[15px] font-bold text-ink">Browse templates</h2>

      <TemplateFilters
        types={TYPES}
        checks={CHECKS}
        type={type}
        onTypeChange={setType}
        selectedChecks={checks}
        onToggleCheck={toggle}
        onCreate={() => open(null)}
        busy={busy}
      />

      {shown.length === 0 ? (
        <p className="py-6 text-center text-[12px] text-ink-muted">
          No template matches those filters. Clear one to see more.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {shown.map((template) => (
            <li key={template.id}>
              <FormTemplateCard template={template} onSelect={open} disabled={busy} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
