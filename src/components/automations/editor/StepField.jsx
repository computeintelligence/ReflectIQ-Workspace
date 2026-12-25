import { useId } from "react";
import { Plus, Trash2 } from "lucide-react";
import TemplateInput, { INPUT } from "@/components/automations/editor/TemplateInput";
import { AccountField, ColumnsField, FileField, ToolField, WebhookField } from "@/components/automations/editor/ConnectedFields";
import { OPERATORS } from "@/lib/automations/catalog";
import { cn } from "@/lib/utils";

const DAYS = [["1", "Mon"], ["2", "Tue"], ["3", "Wed"], ["4", "Thu"], ["5", "Fri"], ["6", "Sat"], ["0", "Sun"]];
const TIME_ZONES = ["UTC", ...Intl.supportedValuesOf("timeZone").filter((zone) => zone !== "UTC")];

function RowButton({ label, onClick, icon: Icon = Trash2, danger = true }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-muted hover:bg-canvas", danger && "hover:text-destructive")}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

function AddRow({ children, onClick }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[12.5px] font-semibold text-primary hover:bg-primary/10">
      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      {children}
    </button>
  );
}

const replaceAt = (list, index, changes) => list.map((item, at) => (at === index ? { ...item, ...changes } : item));
const without = (list, index) => list.filter((_, at) => at !== index);

function Rules({ value = [], onChange }) {
  return (
    <div className="space-y-2">
      {value.map((rule, index) => (
        <div key={index} className="space-y-1.5 rounded-xl border border-line bg-canvas/60 p-2">
          <TemplateInput label={`Condition ${index + 1}, value`} value={rule.left} onChange={(left) => onChange(replaceAt(value, index, { left }))} placeholder="Value to check" />
          <div className="flex items-center gap-1.5">
            <select aria-label={`Condition ${index + 1}, comparison`} value={rule.op} onChange={(event) => onChange(replaceAt(value, index, { op: event.target.value }))} className={cn(INPUT, "h-9")}>
              {OPERATORS.map((operator) => (
                <option key={operator.value} value={operator.value}>{operator.label}</option>
              ))}
            </select>
            {value.length > 1 && <RowButton label={`Remove condition ${index + 1}`} onClick={() => onChange(without(value, index))} />}
          </div>
          {!OPERATORS.find((operator) => operator.value === rule.op)?.unary && (
            <TemplateInput label={`Condition ${index + 1}, compared with`} value={rule.right} onChange={(right) => onChange(replaceAt(value, index, { right }))} placeholder="Compare with" />
          )}
        </div>
      ))}
      {value.length < 10 && <AddRow onClick={() => onChange([...value, { left: "", op: "equals", right: "" }])}>Add condition</AddRow>}
    </div>
  );
}

function Cases({ value = [], onChange }) {
  const add = () => {
    let number = value.length + 1;
    while (value.some((item) => item.id === `case_${number}`)) number += 1;
    onChange([...value, { id: `case_${number}`, value: "" }]);
  };
  return (
    <div className="space-y-1.5">
      {value.map((item, index) => (
        <div key={item.id} className="flex items-center gap-1.5">
          <input aria-label={`Path ${index + 1} when the value is`} value={item.value} onChange={(event) => onChange(replaceAt(value, index, { value: event.target.value }))} placeholder={`Path ${index + 1} when it is…`} className={cn(INPUT, "h-9")} />
          {value.length > 1 && <RowButton label={`Remove path ${index + 1}`} onClick={() => onChange(without(value, index))} />}
        </div>
      ))}
      {value.length < 6 && <AddRow onClick={add}>Add path</AddRow>}
      <p className="text-[11.5px] text-ink-muted">Anything else goes down its own path. Capital letters don't matter.</p>
    </div>
  );
}

function Pairs({ field, value = [], onChange }) {
  return (
    <div className="space-y-2">
      {value.map((pair, index) => (
        <div key={index} className="space-y-1.5 rounded-xl border border-line bg-canvas/60 p-2">
          <div className="flex items-center gap-1.5">
            <input aria-label={`${field.nameLabel || "Name"} ${index + 1}`} value={pair.name} onChange={(event) => onChange(replaceAt(value, index, { name: event.target.value }))} placeholder={field.namePlaceholder} className={cn(INPUT, "h-9 font-medium")} />
            <RowButton label={`Remove entry ${index + 1}`} onClick={() => onChange(without(value, index))} />
          </div>
          <TemplateInput label={`${field.valueLabel || "Value"} ${index + 1}`} value={pair.value} onChange={(next) => onChange(replaceAt(value, index, { value: next }))} placeholder={field.valuePlaceholder || "Value"} />
        </div>
      ))}
      {value.length < 20 && <AddRow onClick={() => onChange([...value, { name: "", value: "" }])}>Add {field.nameLabel === "Header" ? "header" : "value"}</AddRow>}
    </div>
  );
}

function Days({ value = [], onChange }) {
  return (
    <div className="flex flex-wrap gap-1">
      {DAYS.map(([day, label]) => {
        const on = value.includes(day);
        return (
          <button
            key={day}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((item) => item !== day) : [...value, day].sort())}
            className={cn("h-9 rounded-lg px-2.5 text-[12.5px] font-semibold transition-colors", on ? "bg-primary text-primary-foreground" : "bg-canvas text-ink-muted hover:text-ink")}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

// One setting, drawn from its description in the catalog. `onChange` takes the
// changed settings, so a field can also set the ones that go with it.
export default function StepField({ field, config, onChange, automation }) {
  const id = useId();
  const value = config[field.name];
  const set = (next) => onChange({ [field.name]: next });
  const controls = {
    text: () => <input id={id} value={value ?? ""} onChange={(event) => set(event.target.value)} placeholder={field.placeholder} className={cn(INPUT, "h-9")} />,
    number: () => <input id={id} type="number" min={field.min} max={field.max} value={value ?? ""} onChange={(event) => set(event.target.value)} className={cn(INPUT, "h-9")} />,
    time: () => <input id={id} type="time" value={value ?? ""} onChange={(event) => set(event.target.value)} className={cn(INPUT, "h-9")} />,
    json: () => <textarea id={id} rows={5} spellCheck={false} value={value ?? ""} onChange={(event) => set(event.target.value)} placeholder={field.placeholder} className={cn(INPUT, "resize-y py-2 font-mono text-[12px]")} />,
    select: () => (
      <select id={id} value={value ?? ""} onChange={(event) => set(event.target.value)} className={cn(INPUT, "h-9")}>
        {field.options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    ),
    timezone: () => (
      <select id={id} value={value ?? "UTC"} onChange={(event) => set(event.target.value)} className={cn(INPUT, "h-9")}>
        {TIME_ZONES.map((zone) => (
          <option key={zone} value={zone}>{zone.replaceAll("_", " ")}</option>
        ))}
      </select>
    ),
    template: () => <TemplateInput id={id} value={value} onChange={set} multiline={field.multiline} placeholder={field.placeholder} />,
    days: () => <Days value={value} onChange={set} />,
    rules: () => <Rules value={value} onChange={set} />,
    cases: () => <Cases value={value} onChange={set} />,
    pairs: () => <Pairs field={field} value={value} onChange={set} />,
    file: () => <FileField id={id} field={field} value={value} onChange={onChange} />,
    account: () => <AccountField id={id} field={field} value={value} onChange={onChange} />,
    columns: () => <ColumnsField config={config} onChange={set} />,
    tool: () => <ToolField config={config} onChange={onChange} />,
    webhook: () => <WebhookField automation={automation} />,
  };
  const single = ["text", "number", "time", "json", "select", "timezone", "template", "file", "account"].includes(field.type);
  const Label = single ? "label" : "p";

  return (
    <div>
      <Label htmlFor={single ? id : undefined} className="mb-1.5 block text-[12.5px] font-semibold text-ink">{field.label}</Label>
      {controls[field.type]()}
      {field.hint && <p className="mt-1 text-[11.5px] leading-snug text-ink-muted">{field.hint}</p>}
    </div>
  );
}
