import { ArrowDown, ArrowUp, Copy, GitBranch, GripVertical, Trash2 } from "lucide-react";
import FieldInput from "@/components/forms/FieldInput";
import OptionList from "@/components/forms/builder/OptionList";
import { isLayout, isRequired, optionValues, typeOf } from "@/components/forms/form-schema";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const LISTS = ["radio", "selectboxes", "select", "ranking"];
const PLAIN = ["divider", "image"];

function IconButton({ label, icon: Icon, danger, ...rest }) {
  return (
    <button type="button" aria-label={label} title={label} className={cn("grid h-8 w-8 place-items-center rounded-lg text-ink-muted transition-colors disabled:opacity-30", danger ? "hover:bg-destructive/10 hover:text-destructive" : "hover:bg-canvas hover:text-ink")} {...rest}>
      <Icon className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

// One block on the canvas, drawn as visitors will see it. Its words are always
// editable; selecting it opens its choices here and its rules in the side panel.
export default function QuestionCard({ component, number, index, total, active, dragging, handle, onSelect, onChange, onRemove, onDuplicate, onMove }) {
  const type = typeOf(component);
  const layout = isLayout(component);
  const quiet = component.type === "pagebreak";
  const rules = component.logic?.rules?.filter((rule) => rule.key).length || 0;

  return (
    <div
      onFocus={onSelect}
      onClick={onSelect}
      data-question={component.key}
      style={{ borderRadius: "var(--form-radius)" }}
      className={cn(
        "group relative border bg-surface transition-[border-color,box-shadow]",
        active ? "border-brand-violet shadow-[0_0_0_3px_hsl(var(--brand-violet)/0.12)]" : "border-line shadow-soft hover:border-brand-violet/40",
        dragging && "rotate-[0.6deg] shadow-lift",
        quiet && "border-dashed bg-canvas/70"
      )}
    >
      <div className="flex items-center gap-2 px-3 pt-2.5 text-ink-muted">
        <span {...handle} aria-label={`Drag ${component.label || type.label}`} className="grid h-7 w-6 cursor-grab place-items-center rounded-md hover:bg-canvas hover:text-ink active:cursor-grabbing">
          <GripVertical className="h-4 w-4" aria-hidden="true" />
        </span>
        <type.icon className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="text-[12px] font-medium">{type.label}</span>
        {rules > 0 && (
          <span className="inline-flex items-center gap-1 rounded-md bg-brand-violet/10 px-1.5 py-0.5 text-[11px] font-semibold text-brand-violet">
            <GitBranch className="h-3 w-3" aria-hidden="true" />
            {rules} {rules === 1 ? "condition" : "conditions"}
          </span>
        )}
        <div className={cn("ml-auto flex items-center transition-opacity", !active && "md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100")}>
          <IconButton label="Move up" icon={ArrowUp} onClick={() => onMove(-1)} disabled={index === 0} />
          <IconButton label="Move down" icon={ArrowDown} onClick={() => onMove(1)} disabled={index === total - 1} />
          <IconButton label="Duplicate" icon={Copy} onClick={onDuplicate} />
          <IconButton label="Delete" icon={Trash2} danger onClick={(event) => { event.stopPropagation(); onRemove(); }} />
        </div>
      </div>

      <div className="px-5 pb-5 pt-1 sm:px-6">
        {component.type === "divider" && <hr className="my-3 border-line" />}
        {component.type === "image" && (component.image
          ? <img src={component.image} alt={component.label || ""} className="mx-auto my-2 max-h-64 rounded-xl object-contain" />
          : <p className="my-2 rounded-xl bg-canvas py-8 text-center text-[13px] text-ink-muted">Add a picture from the side panel</p>)}

        {!PLAIN.includes(component.type) && (
          <div className="flex items-start gap-1.5">
            {number > 0 && <span className="pt-1 text-[15px] font-semibold text-ink-muted">{number}.</span>}
            <textarea
              value={component.label || ""}
              onChange={(event) => onChange({ label: event.target.value }, "label")}
              onKeyDown={(event) => event.key === "Enter" && component.type !== "content" && event.preventDefault()}
              rows={1}
              placeholder={layout ? "Write something" : "Ask your question"}
              aria-label={layout ? type.label : `Question ${index + 1}`}
              className={cn(
                "min-w-0 flex-1 resize-none bg-transparent py-1 text-ink outline-none [field-sizing:content] placeholder:text-ink-muted/50",
                component.type === "heading" ? "text-[19px] font-bold tracking-tight" : component.type === "content" ? "text-[14px] leading-relaxed" : "text-[15px] font-semibold leading-snug"
              )}
            />
            {isRequired(component) && <span className="pt-1 text-destructive" title="Required">*</span>}
          </div>
        )}

        {!PLAIN.includes(component.type) && component.type !== "content" && (active || component.description) && (
          <textarea
            value={component.description || ""}
            onChange={(event) => onChange({ description: event.target.value }, "description")}
            rows={1}
            placeholder="Add help text (optional)"
            aria-label={`Help text for question ${index + 1}`}
            className="w-full resize-none bg-transparent py-0.5 text-[13px] leading-relaxed text-ink-muted outline-none [field-sizing:content] placeholder:text-ink-muted/60"
          />
        )}

        {!layout && component.type !== "hidden" && (
          <div className="mt-2.5">
            {active && LISTS.includes(component.type) ? (
              <div data-options>
                <OptionList
                  values={optionValues(component)}
                  shape={component.type === "selectboxes" ? "square" : "circle"}
                  onChange={(values) => onChange({ dataSrc: "values", data: { ...component.data, values } }, "options")}
                />
              </div>
            ) : (
              <div inert className="pointer-events-none select-none">
                <FieldInput component={{ ...component, rows: component.type === "textarea" ? 2 : component.rows }} value={component.defaultValue} onChange={() => {}} id={`canvas-${component.key}`} />
              </div>
            )}
          </div>
        )}
        {component.type === "hidden" && <p className="mt-1 text-[12.5px] text-ink-muted">Visitors never see this. It takes its value from the link: <code className="rounded bg-canvas px-1">?{component.key}=…</code></p>}
      </div>

      {active && !layout && !["hidden", "calculated"].includes(component.type) && (
        <div className="flex items-center justify-end gap-2.5 border-t border-line px-5 py-2.5">
          <label htmlFor={`required-${component.key}`} className="cursor-pointer text-[12.5px] font-medium text-ink-muted">Required</label>
          <Switch id={`required-${component.key}`} checked={isRequired(component)} onCheckedChange={(required) => onChange({ validate: { ...component.validate, required } })} />
        </div>
      )}
    </div>
  );
}
