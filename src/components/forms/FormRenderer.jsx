import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import FieldInput from "@/components/forms/FieldInput";
import { FormHeader, LayoutBlock, lookStyle } from "@/components/forms/FormBlocks";
import { fieldLabel, lookOf, schemaOf } from "@/components/forms/form-schema";
import { answerError, answersErrors, isEmpty, isLayout, isRequired, pagesOf, pipeText, visibleComponents, withCalculations } from "@/lib/forms/form-logic";
import { cn } from "@/lib/utils";

function shuffled(list) {
  const next = [...list];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [next[index], next[other]] = [next[other], next[index]];
  }
  return next;
}

// Values the form starts with: its own defaults, then whatever the link carries
// (?question1=Lagos), which is also how a hidden field is filled.
function startingValues(components, prefill) {
  const values = {};
  for (const component of components) {
    if (isLayout(component)) continue;
    const given = prefill?.[component.key];
    const value = given ?? component.defaultValue;
    if (isEmpty(value)) continue;
    if (component.type === "selectboxes") values[component.key] = Array.isArray(value) ? value : String(value).split(",").map((item) => item.trim());
    else if (component.type === "checkbox") values[component.key] = value === true || value === "true";
    else if (typeof value !== "object") values[component.key] = String(value).slice(0, 2000);
  }
  return values;
}

// A form as a visitor answers it: pages or one question at a time, questions
// that appear as they become relevant, and a submit that hands the answers back
// to the page. Nothing here posts to an outside service.
export default function FormRenderer({ schema, title, description, onSubmit, onUpload, prefill, preview = false }) {
  const form = schemaOf(schema);
  const settings = form.settings || {};
  const look = lookOf(form);
  const [values, setValues] = useState(() => startingValues(form.components, prefill));
  const [errors, setErrors] = useState({});
  const [page, setPage] = useState(0);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(null);
  const [failure, setFailure] = useState("");
  const [trap, setTrap] = useState("");
  const top = useRef(null);
  const started = useRef(0);

  useEffect(() => {
    started.current = Date.now();
  }, []);

  // Shuffled once per visit, so options never jump while someone is choosing.
  const [mixed] = useState(() =>
    Object.fromEntries(form.components.filter((item) => item.shuffle && item.data?.values).map((item) => [item.key, shuffled(item.data.values)]))
  );

  const answers = useMemo(() => withCalculations(form.components, values), [form.components, values]);
  const visible = visibleComponents(form, answers);
  const questions = visible.filter((component) => !isLayout(component) && component.type !== "hidden");
  const steps = settings.layout === "steps";
  const pages = steps
    ? visible.filter((component) => !["divider", "pagebreak", "hidden"].includes(component.type)).map((component) => ({ items: [component] }))
    : pagesOf(visible.filter((component) => component.type !== "hidden"));
  const at = Math.min(page, Math.max(pages.length - 1, 0));
  const current = pages[at] || { items: [] };
  const last = at >= pages.length - 1;
  const answered = questions.filter((component) => !isEmpty(answers[component.key])).length;

  const set = (key, value) => {
    setValues((now) => ({ ...now, [key]: value }));
    setErrors((now) => (now[key] ? { ...now, [key]: "" } : now));
  };

  const show = (found) => {
    setErrors((now) => ({ ...now, ...found }));
    const key = Object.keys(found)[0];
    const card = document.getElementById(`field-${key}`);
    card?.scrollIntoView({ behavior: "smooth", block: "center" });
    card?.querySelector("input, textarea, select, button")?.focus({ preventScroll: true });
  };

  const turn = (next) => {
    setPage(next);
    top.current?.scrollIntoView({ block: "start" });
  };

  const submit = async (event) => {
    event.preventDefault();
    setFailure("");
    if (!questions.length && !visible.length) {
      setFailure("This form has no questions yet, so there is nothing to send. Ask the form owner to add some.");
      return;
    }
    const here = answersErrors(current.items, answers);
    if (Object.keys(here).length) return show(here);
    if (!last) return turn(at + 1);

    const found = answersErrors(visible, answers);
    const key = Object.keys(found)[0];
    if (key) {
      setPage(pages.findIndex((item) => item.items.some((component) => component.key === key)));
      setTimeout(() => show(found));
      return undefined;
    }

    const sent = {};
    for (const component of visible) {
      if (!isLayout(component) && !isEmpty(answers[component.key])) sent[component.key] = answers[component.key];
    }
    setSending(true);
    try {
      const result = await onSubmit(sent, { seconds: Math.round((Date.now() - started.current) / 1000), trap });
      if (settings.redirectUrl && /^https?:\/\//i.test(settings.redirectUrl) && !preview) {
        window.location.assign(settings.redirectUrl);
        return undefined;
      }
      setDone(result || {});
    } catch (problem) {
      setFailure(problem?.message || "We couldn't send your answers. Try again.");
    } finally {
      setSending(false);
    }
    return undefined;
  };

  const words = (text) => pipeText(text, form.components, answers);
  const button = "inline-flex h-11 items-center gap-2 px-6 text-[14px] font-semibold transition";

  if (done) {
    return (
      <div style={{ ...lookStyle(look), borderRadius: look.radius }} className="overflow-hidden border border-line bg-surface shadow-soft">
        <div className="h-2" style={{ backgroundColor: look.accent.value }} aria-hidden="true" />
        <div role="status" className="flex flex-col items-center gap-3 px-6 py-14 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full" style={{ backgroundColor: look.accent.soft }}>
            <CheckCircle2 className="h-7 w-7" style={{ color: look.accent.value }} aria-hidden="true" />
          </span>
          <p className="text-[21px] font-bold tracking-tight text-ink">{words(settings.thankTitle) || "Your response has been recorded"}</p>
          <p className="max-w-md whitespace-pre-wrap text-[14px] leading-relaxed text-ink-muted">
            {words(settings.thankText) || "The form owner can see your answers in their workspace."}
          </p>
          {done.max > 0 && (
            <p className="mt-2 rounded-2xl px-6 py-3 text-[15px] font-semibold" style={{ backgroundColor: look.accent.soft, color: look.accent.value }}>
              You scored {done.score} out of {done.max}
            </p>
          )}
          {settings.allowAnother && (
            <button
              type="button"
              onClick={() => {
                setValues(startingValues(form.components, prefill));
                setErrors({});
                setPage(0);
                setDone(null);
                started.current = Date.now();
              }}
              className="mt-2 text-[13.5px] font-semibold hover:underline"
              style={{ color: look.accent.value }}
            >
              Send another response
            </button>
          )}
        </div>
      </div>
    );
  }

  const field = (component) => {
    if (isLayout(component)) return <div key={component.key} className="col-span-2"><LayoutBlock component={{ ...component, label: words(component.label), description: words(component.description) }} /></div>;
    const { key } = component;
    const id = `input-${key}`;
    const error = errors[key];
    const drawn = mixed[key] ? { ...component, data: { ...component.data, values: mixed[key] } } : component;
    return (
      <div
        key={key}
        id={`field-${key}`}
        style={{ borderRadius: "var(--form-radius)" }}
        className={cn("col-span-2 min-w-0 border bg-surface px-5 py-5 shadow-soft transition-colors sm:px-6", component.width === "half" && !steps && "sm:col-span-1", error ? "border-destructive/60" : "border-line")}
      >
        {component.type !== "checkbox" && (
          <label id={`${id}-label`} htmlFor={id} className="block text-[15px] font-semibold leading-snug text-ink">
            {settings.numbers && <span className="mr-1.5 text-ink-muted">{questions.indexOf(component) + 1}.</span>}
            {words(fieldLabel(component, questions.indexOf(component)))}
            {isRequired(component) && <span className="ml-1 text-destructive" aria-hidden="true">*</span>}
          </label>
        )}
        {component.description && <p className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed text-ink-muted">{words(component.description)}</p>}
        <div className={cn(component.type !== "checkbox" && "mt-3")}>
          <FieldInput
            component={drawn}
            value={answers[key]}
            onChange={(value) => set(key, value)}
            onUpload={onUpload}
            id={id}
            invalid={Boolean(error)}
          />
        </div>
        {error && (
          <p id={`${id}-error`} role="alert" className="mt-2.5 flex items-center gap-1.5 text-[12.5px] font-medium text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}
      </div>
    );
  };

  return (
    <form
      ref={top}
      onSubmit={submit}
      onBlur={(event) => {
        // A wrong email is pointed out on leaving the box; an empty one is not.
        const key = event.target.id?.replace(/^input-/, "");
        const component = form.components.find((item) => item.key === key);
        if (component && !isEmpty(answers[key])) {
          const error = answerError(component, answers[key]);
          if (error) setErrors((now) => ({ ...now, [key]: error }));
        }
      }}
      style={lookStyle(look)}
      className="scroll-mt-6 space-y-3.5"
      noValidate
    >
      {(at === 0 || !steps) && <FormHeader look={look} title={title} description={at === 0 ? description : ""} />}

      {pages.length > 1 && settings.progress !== false && (
        <div className={cn("px-1", look.dark ? "text-white/80" : "text-ink-muted")}>
          <div className="mb-1.5 flex justify-between text-[12px] font-medium">
            <span>{steps ? `Question ${at + 1} of ${pages.length}` : `Page ${at + 1} of ${pages.length}`}</span>
            <span>{answered} of {questions.length} answered</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-black/10" role="progressbar" aria-valuenow={at + 1} aria-valuemin={1} aria-valuemax={pages.length} aria-label="Form progress">
            <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${((at + 1) / pages.length) * 100}%`, backgroundColor: look.accent.value }} />
          </div>
        </div>
      )}

      {current.title && (
        <div className={cn("px-1 pt-2", look.dark ? "text-white" : "text-ink")}>
          <h2 className="text-[19px] font-bold tracking-tight">{current.title}</h2>
          {current.description && <p className="mt-1 text-[13.5px] opacity-75">{current.description}</p>}
        </div>
      )}

      <div key={at} className="grid grid-cols-2 gap-3.5 animate-in fade-in duration-300">{current.items.map(field)}</div>

      {form.components.length === 0 && (
        <p className="border border-line bg-surface px-5 py-10 text-center text-[14px] text-ink-muted" style={{ borderRadius: "var(--form-radius)" }}>
          This form has no questions yet.
        </p>
      )}

      <input type="text" value={trap} onChange={(event) => setTrap(event.target.value)} name="company_site" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />

      {failure && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-surface px-4 py-3 text-[13px] text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-semibold">Your answers weren't sent</p>
            <p className="mt-0.5 leading-relaxed">{failure}</p>
          </div>
        </div>
      )}

      {pages.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 pt-1">
          {at > 0 && (
            <button type="button" onClick={() => turn(at - 1)} className={cn(button, "border border-line bg-surface text-ink hover:border-ink/30")} style={{ borderRadius: "calc(var(--form-radius) * 0.7)" }}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </button>
          )}
          <button type="submit" disabled={sending} className={cn(button, "text-white shadow-md hover:brightness-110 disabled:opacity-60")} style={{ backgroundColor: look.accent.value, borderRadius: "calc(var(--form-radius) * 0.7)" }}>
            {sending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {last ? settings.submitLabel || "Submit" : "Next"}
            {!last && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          </button>
          {questions.some(isRequired) && <p className={cn("text-[12px]", look.dark ? "text-white/70" : "text-ink-muted")}>* Required</p>}
        </div>
      )}
    </form>
  );
}
