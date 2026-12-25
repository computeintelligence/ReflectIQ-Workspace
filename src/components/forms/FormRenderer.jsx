import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { accentOf, fieldLabel, isRequired, optionValues, schemaOf } from "@/components/forms/form-schema";
import { cn } from "@/lib/utils";

// A form as a visitor answers it: the title it was given, one card per question
// and a submit that hands the answers back to the page. Nothing here posts to an
// outside service — the answers belong to the workspace the form came from.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function isEmpty(value) {
  if (Array.isArray(value)) return value.length === 0;
  return value === undefined || value === null || String(value).trim() === "";
}

export default function FormRenderer({ schema, title, description, onSubmit }) {
  const form = schemaOf(schema);
  const accent = accentOf(form);
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [failure, setFailure] = useState("");

  const set = (key, value) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => (current[key] ? { ...current, [key]: "" } : current));
  };

  const validate = () => {
    const found = {};
    form.components.forEach((component) => {
      const value = values[component.key];
      if (isRequired(component) && isEmpty(value)) {
        found[component.key] = "This question is required.";
        return;
      }
      if (!isEmpty(value) && component.type === "email" && !EMAIL.test(String(value))) {
        found[component.key] = "Enter an email address like name@example.com.";
      }
      if (!isEmpty(value) && component.type === "number" && Number.isNaN(Number(value))) {
        found[component.key] = "Enter a number.";
      }
    });
    return found;
  };

  const submit = async (event) => {
    event.preventDefault();
    setFailure("");
    // A form with no questions has nothing to send, and the owner would never
    // see an empty row anyway — say so instead of posting it.
    if (!form.components.length) {
      setFailure("This form has no questions yet, so there is nothing to send. Ask the form owner to add some.");
      return;
    }
    const found = validate();
    setErrors(found);
    const firstKey = Object.keys(found)[0];
    if (firstKey) {
      document.getElementById(`field-${firstKey}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const answers = {};
    for (const component of form.components) {
      const value = values[component.key];
      if (!isEmpty(value)) answers[component.key] = value;
    }

    setSending(true);
    try {
      await onSubmit(answers);
      setDone(true);
    } catch (problem) {
      setFailure(problem?.message || "We couldn't send your answers. Try again.");
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-soft">
        <div className="h-2" style={{ backgroundColor: accent.value }} aria-hidden="true" />
        <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <span
            className="grid h-12 w-12 place-items-center rounded-full"
            style={{ backgroundColor: accent.soft }}
          >
            <CheckCircle2 className="h-6 w-6" style={{ color: accent.value }} aria-hidden="true" />
          </span>
          <p className="text-lg font-bold tracking-tight text-ink">Your response has been recorded</p>
          <p className="max-w-sm text-[13px] leading-relaxed text-ink-muted">
            Thanks — the form owner can see your answers in their workspace.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-soft">
        <div className="h-2" style={{ backgroundColor: accent.value }} aria-hidden="true" />
        <div className="px-5 py-5">
          <h1 className="text-[20px] font-bold leading-tight tracking-tight text-ink sm:text-[22px]">
            {title || "Untitled form"}
          </h1>
          {description ? (
            <p className="mt-1.5 whitespace-pre-wrap text-[13px] leading-relaxed text-ink-muted">{description}</p>
          ) : null}
        </div>
      </div>

      {form.components.map((component, index) => {
        const key = component.key;
        const error = errors[key];
        const value = values[key];
        const choices = optionValues(component);

        return (
          <div
            key={key}
            id={`field-${key}`}
            className={cn(
              "rounded-2xl border bg-surface px-5 py-4 shadow-soft transition-colors",
              error ? "border-destructive/45" : "border-line"
            )}
          >
            <label htmlFor={`input-${key}`} className="block text-[13.5px] font-semibold leading-snug text-ink">
              {fieldLabel(component, index)}
              {isRequired(component) && (
                <span className="ml-1 text-destructive" aria-hidden="true">
                  *
                </span>
              )}
            </label>
            {component.description ? (
              <p className="mt-1 text-[12px] leading-relaxed text-ink-muted">{component.description}</p>
            ) : null}

            <div className="mt-2.5">
              {component.type === "textarea" ? (
                <textarea
                  id={`input-${key}`}
                  value={value || ""}
                  onChange={(event) => set(key, event.target.value)}
                  rows={4}
                  className="w-full resize-y rounded-xl border border-line bg-canvas/40 px-3 py-2 text-[13px] leading-relaxed text-ink outline-none transition-colors focus:border-ink/25 focus:bg-surface"
                />
              ) : component.type === "select" ? (
                <select
                  id={`input-${key}`}
                  value={value || ""}
                  onChange={(event) => set(key, event.target.value)}
                  className="h-10 w-full rounded-xl border border-line bg-canvas/40 px-2.5 text-[13px] text-ink outline-none transition-colors focus:border-ink/25 focus:bg-surface"
                >
                  <option value="">Choose…</option>
                  {choices.map((option, at) => (
                    <option key={at} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              ) : component.type === "radio" || component.type === "selectboxes" ? (
                <div className="space-y-1.5">
                  {choices.map((option, at) => {
                    const checked =
                      component.type === "radio"
                        ? value === option.value
                        : Array.isArray(value) && value.includes(option.value);
                    return (
                      <label
                        key={at}
                        className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1 text-[13px] text-ink transition-colors hover:bg-canvas/60"
                      >
                        <input
                          type={component.type === "radio" ? "radio" : "checkbox"}
                          name={key}
                          checked={checked}
                          onChange={() => {
                            if (component.type === "radio") {
                              set(key, option.value);
                              return;
                            }
                            const current = Array.isArray(value) ? value : [];
                            set(
                              key,
                              checked ? current.filter((item) => item !== option.value) : [...current, option.value]
                            );
                          }}
                          className="h-3.5 w-3.5"
                          style={{ accentColor: accent.value }}
                        />
                        <span>{option.label}</span>
                      </label>
                    );
                  })}
                </div>
              ) : component.type === "checkbox" ? (
                <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-ink">
                  <input
                    id={`input-${key}`}
                    type="checkbox"
                    checked={Boolean(value)}
                    onChange={(event) => set(key, event.target.checked)}
                    className="h-3.5 w-3.5"
                    style={{ accentColor: accent.value }}
                  />
                  <span>{component.label || "Yes"}</span>
                </label>
              ) : (
                <input
                  id={`input-${key}`}
                  type={component.type === "day" ? "date" : component.type === "number" ? "number" : component.type === "email" ? "email" : "text"}
                  value={value || ""}
                  onChange={(event) => set(key, event.target.value)}
                  className="h-10 w-full rounded-xl border border-line bg-canvas/40 px-3 text-[13px] text-ink outline-none transition-colors focus:border-ink/25 focus:bg-surface"
                />
              )}
            </div>

            {error ? (
              <p className="mt-2 flex items-center gap-1.5 text-[11.5px] font-medium text-destructive">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {error}
              </p>
            ) : null}
          </div>
        );
      })}

      {form.components.length === 0 && (
        <p className="rounded-2xl border border-line bg-surface px-5 py-8 text-center text-[13px] text-ink-muted">
          This form has no questions yet, so there is nothing to submit. Ask the form owner to add some.
        </p>
      )}

      {failure && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-[12.5px] text-destructive"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-semibold">Your answers weren't sent</p>
            <p className="mt-0.5 leading-relaxed">{failure}</p>
          </div>
        </div>
      )}

      {form.components.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="submit"
            disabled={sending}
            className="inline-flex h-10 items-center gap-2 rounded-xl px-5 text-[13px] font-semibold text-white shadow-sm transition-opacity hover:opacity-90 disabled:opacity-60"
            style={{ backgroundColor: accent.value }}
          >
            {sending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Submit
          </button>
          <p className="text-[11px] text-ink-muted">
            {isRequiredAny(form) ? "* Required question" : "Your answers go straight to the form owner."}
          </p>
        </div>
      )}
    </form>
  );
}

function isRequiredAny(form) {
  return form.components.some((component) => isRequired(component));
}
