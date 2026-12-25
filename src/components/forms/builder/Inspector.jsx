import { useState } from "react";
import { GitBranch, MousePointerClick, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import OptionList from "@/components/forms/builder/OptionList";
import { Field, INPUT, NumberField, PictureField, Section, Segmented, SelectField, TextField, Toggle } from "@/components/forms/builder/controls";
import { FILE_KINDS } from "@/components/forms/FileField";
import { QUESTION_GROUPS, QUESTION_TYPES, convertQuestion, fieldLabel, isLayout, isRequired, optionValues, typeOf } from "@/components/forms/form-schema";
import { NUMBER_TYPES, OPERATORS, SCORED_TYPES, calculate } from "@/lib/forms/form-logic";
import { cn } from "@/lib/utils";

const TYPED = ["textfield", "textarea", "email", "phoneNumber", "url", "number", "select"];
const PREFILLED = ["textfield", "textarea", "email", "phoneNumber", "url", "number", "day", "time", "hidden", "slider"];
const LISTS = ["radio", "selectboxes", "select", "ranking", "picture"];

function QuestionSettings({ component, components, quiz, onChange }) {
  const { type } = component;
  const rules = component.validate || {};
  const setRule = (patch) => onChange({ validate: { ...rules, ...patch } }, `rule-${Object.keys(patch)[0]}`);
  const set = (patch) => onChange(patch, Object.keys(patch)[0]);
  const layout = isLayout(component);
  const numbers = components.filter((item) => NUMBER_TYPES.includes(item.type) && item.key !== component.key);
  const badFormula = type === "calculated" && component.formula && calculate(component.formula, Object.fromEntries(components.map((item) => [item.key, 1]))) === null;

  return (
    <>
      <Section>
        <Field label="Block type">
          <select value={type} onChange={(event) => onChange(convertQuestion(component, event.target.value))} className={INPUT}>
            {QUESTION_GROUPS.map((group) => (
              <optgroup key={group.id} label={group.label}>
                {QUESTION_TYPES.filter((item) => item.group === group.id).map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </optgroup>
            ))}
          </select>
        </Field>
        {type === "image" && (
          <>
            <PictureField label="Picture" value={component.image} onChange={(image) => set({ image })} />
            <TextField label="Caption" value={component.label} onChange={(label) => set({ label })} />
          </>
        )}
        {!layout && !["hidden", "calculated"].includes(type) && (
          <Toggle label="Required" checked={isRequired(component)} onChange={(required) => setRule({ required })} />
        )}
        {TYPED.includes(type) && <TextField label="Placeholder" value={component.placeholder} onChange={(placeholder) => set({ placeholder })} />}
        {PREFILLED.includes(type) && <TextField label="Starting value" value={component.defaultValue} onChange={(defaultValue) => set({ defaultValue })} />}
        {!layout && type !== "hidden" && (
          <Segmented label="Width" value={component.width || "full"} onChange={(width) => set({ width })} options={[{ id: "full", label: "Full row" }, { id: "half", label: "Half row" }]} />
        )}
      </Section>

      {type === "calculated" && (
        <Section title="Calculation">
          <TextField label="Formula" value={component.formula} onChange={(formula) => set({ formula })} placeholder="{question1} * {question2}" area hint={badFormula ? "This formula isn't complete yet." : "Use + - * / and brackets."} />
          {numbers.length ? (
            <div className="flex flex-wrap gap-1">
              {numbers.map((item) => (
                <button key={item.key} type="button" onClick={() => set({ formula: `${component.formula || ""}{${item.key}}` })} className="max-w-full truncate rounded-lg border border-line bg-surface px-2 py-1 text-[12px] font-medium text-ink hover:border-brand-violet/50">
                  + {item.label}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-[12px] text-ink-muted">Add a number, rating or slider question to use in the formula.</p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <TextField label="Before" value={component.prefix} onChange={(prefix) => set({ prefix })} placeholder="$" />
            <TextField label="After" value={component.suffix} onChange={(suffix) => set({ suffix })} placeholder="kg" />
          </div>
        </Section>
      )}

      {LISTS.includes(type) && (
        <Section title="Choices">
          <div data-options>
            <OptionList values={optionValues(component)} pictures={type === "picture"} shape={type === "selectboxes" ? "square" : "circle"} onChange={(values) => onChange({ data: { ...component.data, values } }, "options")} />
          </div>
          {type !== "ranking" && <Toggle label="Mix up the order" hint="A new order for every visitor" checked={component.shuffle} onChange={(shuffle) => set({ shuffle })} />}
          {["radio", "selectboxes"].includes(type) && (
            <>
              <Toggle label="Let people write their own" checked={component.allowOther} onChange={(allowOther) => set({ allowOther })} />
              <Toggle label="Two columns" checked={component.columnsWide} onChange={(columnsWide) => set({ columnsWide })} />
            </>
          )}
        </Section>
      )}

      {type === "matrix" && (
        <>
          <Section title="Rows"><div data-options><OptionList values={component.rows || []} prefix="row" word="Row" onChange={(rows) => onChange({ rows }, "rows")} /></div></Section>
          <Section title="Columns"><div data-options><OptionList values={component.columns || []} prefix="col" word="Column" onChange={(columns) => onChange({ columns }, "columns")} /></div></Section>
        </>
      )}

      {["scale", "slider"].includes(type) && (
        <Section title="Range">
          <div className="grid grid-cols-2 gap-2">
            <NumberField label="From" value={component.min} onChange={(min) => set({ min })} />
            <NumberField label="To" value={component.max} onChange={(max) => set({ max })} />
          </div>
          {type === "slider" && <NumberField label="Step" min="0.1" value={component.step} onChange={(step) => set({ step })} />}
        </Section>
      )}
      {type === "rating" && (
        <Section title="Stars"><NumberField label="How many stars (3 to 10)" min="3" max="10" value={component.max} onChange={(max) => set({ max })} /></Section>
      )}
      {["scale", "nps"].includes(type) && (
        <Section title="End labels">
          <TextField label="Lowest" value={component.lowLabel} onChange={(lowLabel) => set({ lowLabel })} />
          <TextField label="Highest" value={component.highLabel} onChange={(highLabel) => set({ highLabel })} />
        </Section>
      )}

      {type === "file" && (
        <Section title="Files">
          <SelectField label="Accept" value={component.accept} onChange={(accept) => set({ accept })} options={FILE_KINDS} />
          <div className="grid grid-cols-2 gap-2">
            <NumberField label="Most files" min="1" max="10" value={component.maxFiles} onChange={(maxFiles) => set({ maxFiles })} />
            <NumberField label="Size limit (MB)" min="1" max="25" value={component.maxMb} onChange={(maxMb) => set({ maxMb })} />
          </div>
          <p className="text-[12px] leading-snug text-ink-muted">Files are stored privately. Only you can open them, from the responses page.</p>
        </Section>
      )}

      {["textfield", "textarea"].includes(type) && (
        <Section title="Length">
          <div className="grid grid-cols-2 gap-2">
            <NumberField label="Shortest" min="0" value={rules.minLength} onChange={(minLength) => setRule({ minLength })} />
            <NumberField label="Longest" min="1" value={rules.maxLength} onChange={(maxLength) => setRule({ maxLength })} />
          </div>
        </Section>
      )}
      {type === "number" && (
        <Section title="Allowed range">
          <div className="grid grid-cols-2 gap-2">
            <NumberField label="Lowest" value={rules.min} onChange={(min) => setRule({ min })} />
            <NumberField label="Highest" value={rules.max} onChange={(max) => setRule({ max })} />
          </div>
          <TextField label="Symbol in front" value={component.prefix} onChange={(prefix) => set({ prefix: prefix.slice(0, 4) })} placeholder="$" />
        </Section>
      )}
      {type === "selectboxes" && (
        <Section title="How many">
          <div className="grid grid-cols-2 gap-2">
            <NumberField label="At least" min="0" value={rules.minSelected} onChange={(minSelected) => setRule({ minSelected })} />
            <NumberField label="At most" min="1" value={rules.maxSelected} onChange={(maxSelected) => setRule({ maxSelected })} />
          </div>
        </Section>
      )}
      {type === "day" && (
        <Section title="Allowed dates">
          <Field label="From"><input type="date" value={rules.minDate || ""} onChange={(event) => setRule({ minDate: event.target.value })} className={INPUT} /></Field>
          <Field label="To"><input type="date" value={rules.maxDate || ""} onChange={(event) => setRule({ maxDate: event.target.value })} className={INPUT} /></Field>
        </Section>
      )}

      {quiz && SCORED_TYPES.includes(type) && <QuizAnswer component={component} onChange={onChange} />}

      {!layout && (
        <Section title="Field name">
          <button type="button" onClick={() => { navigator.clipboard?.writeText(`{${component.key}}`); toast.success("Copied"); }} className="w-full truncate rounded-lg bg-canvas px-2.5 py-2 text-left font-mono text-[12px] text-ink hover:bg-muted">
            {`{${component.key}}`}
          </button>
          <p className="text-[12px] leading-snug text-ink-muted">Paste this into a later question or the thank-you message to repeat the answer. Add <code>?{component.key}=value</code> to the link to fill it in advance.</p>
        </Section>
      )}
    </>
  );
}

function QuizAnswer({ component, onChange }) {
  const quiz = component.quiz || {};
  const set = (patch) => onChange({ quiz: { ...quiz, ...patch } }, `quiz-${Object.keys(patch)[0]}`);
  const choices = component.type === "yesno" ? [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }] : optionValues(component);
  const many = component.type === "selectboxes";
  const right = many ? quiz.answer || [] : quiz.answer;
  return (
    <Section title="Quiz answer">
      <NumberField label="Points" min="0" value={quiz.points} onChange={(points) => set({ points })} />
      {choices.length ? (
        <div className="space-y-1">
          <span className="block text-[12px] font-medium text-ink-muted">Right {many ? "answers" : "answer"}</span>
          {choices.map((option) => {
            const on = many ? right.includes(option.value) : right === option.value;
            return (
              <label key={option.value} className="flex items-center gap-2 py-1 text-[13px] text-ink">
                <input
                  type={many ? "checkbox" : "radio"}
                  checked={on}
                  onChange={() => set({ answer: many ? (on ? right.filter((item) => item !== option.value) : [...right, option.value]) : option.value })}
                  className="h-4 w-4 accent-[hsl(var(--brand-violet))]"
                />
                {option.label}
              </label>
            );
          })}
        </div>
      ) : (
        <TextField label="Right answer" hint="Capital letters don't matter" value={quiz.answer} onChange={(answer) => set({ answer })} />
      )}
    </Section>
  );
}

function Logic({ component, components, onChange }) {
  const index = components.findIndex((item) => item.key === component.key);
  const earlier = components.slice(0, index).filter((item) => !isLayout(item) && !["file", "signature", "matrix", "ranking", "address"].includes(item.type));
  const logic = { action: "show", match: "all", rules: [], ...component.logic };
  const set = (patch) => onChange({ logic: { ...logic, ...patch } }, "logic");
  const setRule = (at, patch) => set({ rules: logic.rules.map((rule, i) => (i === at ? { ...rule, ...patch } : rule)) });

  if (!earlier.length) {
    return (
      <Section>
        <p className="py-6 text-center text-[13px] leading-relaxed text-ink-muted">Conditions use answers given earlier in the form. Put a question above this one first.</p>
      </Section>
    );
  }

  return (
    <Section title={component.type === "pagebreak" ? "When this page appears" : "When this appears"} icon={GitBranch}>
      {logic.rules.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          <select value={logic.action} onChange={(event) => set({ action: event.target.value })} aria-label="Show or hide" className={INPUT}>
            <option value="show">Show it</option>
            <option value="hide">Hide it</option>
          </select>
          <select value={logic.match} onChange={(event) => set({ match: event.target.value })} aria-label="How many conditions must be met" className={INPUT}>
            <option value="all">if all are met</option>
            <option value="any">if any is met</option>
          </select>
        </div>
      )}
      {logic.rules.map((rule, at) => {
        const source = components.find((item) => item.key === rule.key);
        const choices = source?.type === "yesno" || source?.type === "checkbox" ? [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }] : optionValues(source);
        const bare = OPERATORS.find((item) => item.id === rule.op)?.bare;
        return (
          <div key={at} className="space-y-1.5 rounded-xl border border-line bg-canvas/60 p-2.5">
            <div className="flex gap-1.5">
              <select value={rule.key} onChange={(event) => setRule(at, { key: event.target.value, value: "" })} aria-label="Question" className={INPUT}>
                {!source && <option value="">Choose a question</option>}
                {earlier.map((item) => <option key={item.key} value={item.key}>{fieldLabel(item, components.indexOf(item))}</option>)}
              </select>
              <button type="button" onClick={() => set({ rules: logic.rules.filter((_, i) => i !== at) })} aria-label="Remove condition" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-ink-muted hover:bg-surface hover:text-destructive">
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <select value={rule.op} onChange={(event) => setRule(at, { op: event.target.value })} aria-label="Condition" className={INPUT}>
              {OPERATORS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
            {!bare && (choices.length && ["is", "isnot"].includes(rule.op) ? (
              <select value={rule.value ?? ""} onChange={(event) => setRule(at, { value: event.target.value })} aria-label="Answer" className={INPUT}>
                <option value="">Choose an answer</option>
                {choices.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            ) : (
              <input value={rule.value ?? ""} onChange={(event) => setRule(at, { value: event.target.value })} aria-label="Answer" placeholder="Answer" className={INPUT} />
            ))}
          </div>
        );
      })}
      <button type="button" onClick={() => set({ rules: [...logic.rules, { key: earlier.at(-1).key, op: "is", value: "" }] })} className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-line text-[12.5px] font-semibold text-brand-violet hover:border-brand-violet/50">
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        Add a condition
      </button>
      {!logic.rules.length && <p className="text-[12px] leading-snug text-ink-muted">Without a condition, everyone sees this.</p>}
    </Section>
  );
}

// Everything about the selected block, in two tabs: what it asks for and when
// it appears.
export default function Inspector({ component, components, quiz, onChange }) {
  const [tab, setTab] = useState("settings");
  if (!component) {
    return (
      <div className="grid h-full place-items-center px-6 text-center">
        <div>
          <MousePointerClick className="mx-auto h-6 w-6 text-ink-muted" aria-hidden="true" />
          <p className="mt-2 text-[13.5px] font-semibold text-ink">Select a question</p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-ink-muted">Its settings, rules and conditions open here.</p>
        </div>
      </div>
    );
  }
  const type = typeOf(component);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-line px-3 pt-2.5">
        <p className="truncate px-1 text-[13px] font-bold text-ink">{type.label}</p>
        <div role="tablist" className="mt-1 flex gap-1">
          {[["settings", "Settings", SlidersHorizontal], ["logic", "Conditions", GitBranch]].map(([id, label, Icon]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("inline-flex h-9 items-center gap-1.5 border-b-2 px-2 text-[12.5px] font-semibold", tab === id ? "border-brand-violet text-brand-violet" : "border-transparent text-ink-muted hover:text-ink")}>
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === "settings"
          ? <QuestionSettings key={component.key} component={component} components={components} quiz={quiz} onChange={onChange} />
          : <Logic component={component} components={components} onChange={onChange} />}
      </div>
    </div>
  );
}
