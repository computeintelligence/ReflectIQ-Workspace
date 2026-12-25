import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Copy, GripVertical, Plus, Trash2, X } from "lucide-react";
import { CHOICE_TYPES, QUESTION_TYPES, isRequired, optionValues, setOptions, typeOf } from "@/components/forms/form-schema";
import { cn } from "@/lib/utils";

// One question on the form: the words it asks, the choices it offers and the
// rules it keeps. Everything is edited in place, the way a form builder should
// feel — the field you are looking at is the field you are changing.
export default function FormQuestion({
  component,
  index,
  total,
  active,
  accent,
  onSelect,
  onChange,
  onDelete,
  onDuplicate,
  onMove,
  onDragStart,
  onDragOver,
  onDrop,
  dragging,
}) {
  const [handleHeld, setHandleHeld] = useState(false);
  const type = typeOf(component);
  const choices = optionValues(component);
  const required = isRequired(component);

  // The card becomes draggable only while its handle is held, so text inside the
  // fields still selects normally.
  useEffect(() => {
    if (!handleHeld) return undefined;
    const release = () => setHandleHeld(false);
    window.addEventListener("mouseup", release);
    return () => window.removeEventListener("mouseup", release);
  }, [handleHeld]);

  const change = (patch) => onChange(patch);

  const changeOption = (at, label) => {
    change({ data: { ...(component.data || {}), values: choices.map((option, i) => (i === at ? { ...option, label } : option)) } });
  };

  // A new choice gets a value nothing else on the question holds: deleting an
  // option leaves a gap, so counting from the list would hand out a value that
  // is still in use and two choices would answer as one.
  const addOption = () => {
    const taken = new Set(choices.map((option) => String(option.value)));
    let number = choices.length + 1;
    while (taken.has(`option${number}`)) number += 1;
    const next = [...choices, { label: `Option ${number}`, value: `option${number}` }];
    onChange(setOptions(component, next));
  };

  const removeOption = (at) => {
    const next = choices.filter((_, i) => i !== at);
    onChange(setOptions(component, next.length ? next : [{ label: "Option 1", value: "option1" }]));
  };

  return (
    <div
      draggable={handleHeld}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={() => setHandleHeld(false)}
      onFocus={onSelect}
      onClick={onSelect}
      className={cn(
        "group relative rounded-2xl border bg-surface shadow-soft transition-shadow",
        active ? "border-brand-violet/45 shadow-[0_0_0_1px_rgba(109,74,255,0.18)]" : "border-line hover:border-line/80",
        dragging && "opacity-60"
      )}
    >
      <div
        aria-hidden="true"
        className="absolute inset-y-3 left-0 w-[3px] rounded-full"
        style={{ backgroundColor: active ? accent.value : "transparent" }}
      />

      <div className="flex items-start gap-2 px-3 py-3 sm:px-4">
        <button
          type="button"
          onMouseDown={() => setHandleHeld(true)}
          aria-label="Drag to reorder this question"
          className="mt-1 hidden cursor-grab rounded p-1 text-ink-muted/50 transition-colors hover:bg-canvas hover:text-ink-muted sm:block"
        >
          <GripVertical className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="grid h-5 min-w-5 place-items-center rounded-md bg-canvas px-1 text-[10.5px] font-bold text-ink-muted">
              {index + 1}
            </span>
            <input
              value={component.label || ""}
              onChange={(event) => change({ label: event.target.value })}
              placeholder="Question"
              aria-label={`Question ${index + 1}`}
              className="min-w-0 flex-1 rounded-md border-b border-transparent bg-transparent py-1 text-[14px] font-semibold text-ink outline-none transition-colors placeholder:text-ink-muted/60 focus:border-brand-violet/40"
            />
          </div>

          <input
            value={component.description || ""}
            onChange={(event) => change({ description: event.target.value })}
            placeholder="Help text (optional)"
            aria-label={`Help text for question ${index + 1}`}
            className="mt-1 w-full rounded-md border-b border-transparent bg-transparent py-1 pl-7 text-[12px] text-ink-muted outline-none transition-colors placeholder:text-ink-muted/50 focus:border-brand-violet/30"
          />

          <div className="mt-2 pl-7">
            {CHOICE_TYPES.includes(component.type) ? (
              <div className="space-y-1.5">
                {choices.map((option, at) => (
                  <div key={at} className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-3.5 w-3.5 shrink-0 border border-ink-muted/40",
                        component.type === "selectboxes" ? "rounded-[3px]" : "rounded-full"
                      )}
                    />
                    <input
                      value={option.label || ""}
                      onChange={(event) => changeOption(at, event.target.value)}
                      aria-label={`Option ${at + 1}`}
                      className="min-w-0 flex-1 rounded-md border-b border-transparent bg-transparent py-1 text-[12.5px] text-ink outline-none transition-colors focus:border-brand-violet/40"
                    />
                    <button
                      type="button"
                      onClick={() => removeOption(at)}
                      aria-label={`Remove option ${at + 1}`}
                      className="grid h-6 w-6 place-items-center rounded text-ink-muted/60 transition-colors hover:bg-canvas hover:text-ink"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addOption}
                  className="inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-[12px] font-medium text-brand-violet transition-colors hover:bg-brand-violet/10"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add option
                </button>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-line bg-canvas/40 px-2.5 py-2 text-[12px] text-ink-muted/70">
                {component.type === "textarea"
                  ? "Long answer text"
                  : component.type === "day"
                    ? "Day, month, year"
                    : component.type === "email"
                      ? "name@example.com"
                      : component.type === "number"
                        ? "123"
                        : "Short answer text"}
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <select
            value={component.type}
            onChange={(event) => {
              const next = event.target.value;
              const patch = { type: next };
              if (CHOICE_TYPES.includes(next) && !optionValues(component).length) {
                patch.dataSrc = "values";
                patch.data = {
                  values: [
                    { label: "Option 1", value: "option1" },
                    { label: "Option 2", value: "option2" },
                  ],
                };
              }
              onChange(patch);
            }}
            aria-label={`Type of question ${index + 1}`}
            className="h-7 max-w-[130px] rounded-lg border border-line bg-surface px-1.5 text-[11.5px] text-ink outline-none focus:border-brand-violet/40"
          >
            {QUESTION_TYPES.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => onMove(-1)}
              disabled={index === 0}
              aria-label="Move this question up"
              className="grid h-6 w-6 place-items-center rounded text-ink-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-30"
            >
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onMove(1)}
              disabled={index === total - 1}
              aria-label="Move this question down"
              className="grid h-6 w-6 place-items-center rounded text-ink-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-30"
            >
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onDuplicate}
              aria-label="Duplicate this question"
              className="grid h-6 w-6 place-items-center rounded text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              aria-label="Delete this question"
              className="grid h-6 w-6 place-items-center rounded text-ink-muted transition-colors hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line px-3 py-2 sm:px-4">
        <span className="truncate text-[11px] text-ink-muted">{type.hint}</span>
        <button
          type="button"
          onClick={() => change({ validate: { ...(component.validate || {}), required: !required } })}
          aria-pressed={required}
          className="inline-flex items-center gap-2 text-[11.5px] font-medium text-ink-muted transition-colors hover:text-ink"
        >
          Required
          <span
            className={cn(
              "relative h-4 w-7 rounded-full transition-colors",
              required ? "bg-brand-violet" : "bg-line"
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all",
                required ? "left-[14px]" : "left-0.5"
              )}
            />
          </span>
        </button>
      </div>
    </div>
  );
}
