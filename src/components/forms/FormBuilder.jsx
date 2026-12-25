import { useEffect, useRef, useState } from "react";
import { Check, Palette, Plus, Sparkles } from "lucide-react";
import FormQuestion from "@/components/forms/FormQuestion";
import {
  ACCENTS,
  QUESTION_TYPES,
  accentOf,
  addQuestion,
  duplicateQuestion,
  moveQuestion,
  removeQuestion,
  schemaOf,
  updateQuestion,
} from "@/components/forms/form-schema";
import { cn } from "@/lib/utils";

// The form builder: the form as the person filling it in will see it, with every
// question edited in place. A question can be dragged, reordered, duplicated or
// removed, its choices written beside it, and the form's accent picked on the
// right. Each change is handed straight back to the page, which saves it.
function TypePicker({ onPick, compact }) {
  return (
    <div className={cn("grid gap-1", compact ? "grid-cols-2" : "grid-cols-1")}>
      {QUESTION_TYPES.map((type) => (
        <button
          key={type.id}
          type="button"
          onClick={() => onPick(type.id)}
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] text-ink transition-colors hover:bg-canvas"
        >
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md border border-line bg-canvas text-ink-muted">
            <type.icon className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="min-w-0 truncate">{type.label}</span>
        </button>
      ))}
    </div>
  );
}

export default function FormBuilder({ schema, onChange, title, description, onMeta }) {
  const [form, setForm] = useState(() => schemaOf(schema));
  const [meta, setMeta] = useState({ title: title || "", description: description || "" });
  const [activeKey, setActiveKey] = useState("");
  const [dragFrom, setDragFrom] = useState(-1);
  const changeRef = useRef(onChange);
  const metaRef = useRef(onMeta);
  const metaTimer = useRef(null);
  const editing = useRef("");
  const pending = useRef({});
  changeRef.current = onChange;
  metaRef.current = onMeta;

  const accent = accentOf(form);
  const components = form.components;

  const apply = (next) => {
    setForm(next);
    changeRef.current?.(next);
  };

  // The title and description belong to the form's record rather than its
  // schema, so they are written back as they are typed — a short pause after the
  // last keystroke, never on every letter.
  const commitMeta = (patch) => {
    setMeta((current) => ({ ...current, ...patch }));
    pending.current = { ...pending.current, ...patch };
    if (!metaRef.current) return;
    if (metaTimer.current) clearTimeout(metaTimer.current);
    metaTimer.current = setTimeout(() => {
      const next = pending.current;
      pending.current = {};
      metaRef.current?.(next);
    }, 700);
  };

  // A value that arrives from the record is only shown when the writer is not in
  // that field, so saving never moves the caret mid-sentence.
  useEffect(() => {
    if (editing.current === "title" || !title || meta.title === title) return;
    setMeta((current) => ({ ...current, title }));
  }, [title, meta.title]);

  useEffect(() => {
    const next = description || "";
    if (editing.current === "description" || meta.description === next) return;
    setMeta((current) => ({ ...current, description: next }));
  }, [description, meta.description]);

  // Leaving the builder inside the 700ms window must not drop what was typed:
  // the last pending title and description are written on the way out.
  useEffect(() => () => {
    if (metaTimer.current) clearTimeout(metaTimer.current);
    metaTimer.current = null;
    const next = pending.current;
    pending.current = {};
    if (next && Object.keys(next).length) metaRef.current?.(next);
  }, []);

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_236px]">
      <div className="min-w-0 space-y-3">
        {/* The form's own heading: what the person filling it in reads first. */}
        <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-soft">
          <div className="h-2" style={{ backgroundColor: accent.value }} aria-hidden="true" />
          <div className="space-y-1.5 px-4 py-4">
            <input
              value={meta.title}
              onChange={(event) => commitMeta({ title: event.target.value })}
              onFocus={() => {
                editing.current = "title";
              }}
              onBlur={() => {
                editing.current = "";
                if (!meta.title.trim()) commitMeta({ title: "Untitled form" });
              }}
              placeholder="Form title"
              aria-label="Form title"
              className="w-full rounded-md border-b border-transparent bg-transparent py-1 text-[19px] font-bold leading-tight tracking-tight text-ink outline-none transition-colors placeholder:text-ink-muted/50 focus:border-brand-violet/40"
            />
            <textarea
              value={meta.description}
              onChange={(event) => commitMeta({ description: event.target.value })}
              onFocus={() => {
                editing.current = "description";
              }}
              onBlur={() => {
                editing.current = "";
              }}
              rows={2}
              placeholder="Add a description — what is this form for?"
              aria-label="Form description"
              className="w-full resize-y rounded-md border-b border-transparent bg-transparent py-1 text-[12.5px] leading-relaxed text-ink-muted outline-none transition-colors placeholder:text-ink-muted/50 focus:border-brand-violet/30"
            />
          </div>
        </div>

        {components.length === 0 && (
          <div className="rounded-2xl border border-dashed border-line bg-surface/60 px-4 py-10 text-center">
            <Sparkles className="mx-auto h-6 w-6 text-brand-violet/60" aria-hidden="true" />
            <p className="mt-2 text-[13px] font-semibold text-ink">Your form is empty</p>
            <p className="mt-1 text-[12px] text-ink-muted">
              Add a question from the list, or start from a template.
            </p>
          </div>
        )}

        {components.map((component, index) => (
          <FormQuestion
            key={component.key || index}
            component={component}
            index={index}
            total={components.length}
            active={activeKey === (component.key || String(index))}
            accent={accent}
            dragging={dragFrom === index}
            onSelect={() => setActiveKey(component.key || String(index))}
            onChange={(patch) => apply(updateQuestion(form, index, patch))}
            onDelete={() => apply(removeQuestion(form, index))}
            onDuplicate={() => apply(duplicateQuestion(form, index))}
            onMove={(direction) => apply(moveQuestion(form, index, index + direction))}
            onDragStart={() => setDragFrom(index)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => {
              if (dragFrom >= 0 && dragFrom !== index) apply(moveQuestion(form, dragFrom, index));
              setDragFrom(-1);
            }}
          />
        ))}

        <button
          type="button"
          onClick={() => apply(addQuestion(form, "textfield"))}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-surface/60 py-3 text-[12.5px] font-semibold text-ink-muted transition-colors hover:border-brand-violet/40 hover:text-brand-violet"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add question
        </button>
      </div>

      <aside className="space-y-3 xl:sticky xl:top-3">
        <div className="rounded-2xl border border-line bg-surface p-3 shadow-soft">
          <p className="px-1 pb-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-ink-muted">
            Add a question
          </p>
          <TypePicker onPick={(type) => apply(addQuestion(form, type))} />
        </div>

        <div className="rounded-2xl border border-line bg-surface p-3 shadow-soft">
          <p className="flex items-center gap-1.5 px-1 pb-2 text-[10.5px] font-semibold uppercase tracking-wide text-ink-muted">
            <Palette className="h-3.5 w-3.5" aria-hidden="true" />
            Form colour
          </p>
          <div className="flex flex-wrap gap-1.5 px-1">
            {ACCENTS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => apply({ ...form, settings: { ...(form.settings || {}), accent: option.id } })}
                aria-label={`${option.label} form colour`}
                aria-pressed={accent.id === option.id}
                title={option.label}
                className="grid h-7 w-7 place-items-center rounded-full border border-black/5 transition-transform hover:scale-105"
                style={{ backgroundColor: option.value }}
              >
                {accent.id === option.id && <Check className="h-3.5 w-3.5 text-white" aria-hidden="true" />}
              </button>
            ))}
          </div>
          <p className="mt-2 px-1 text-[11px] leading-snug text-ink-muted">
            This colour leads the shared form and its buttons.
          </p>
        </div>
      </aside>
    </div>
  );
}
