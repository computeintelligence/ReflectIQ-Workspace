import { useState } from "react";
import { ArrowDown, ArrowUp, Check, ImageIcon, Star } from "lucide-react";
import FileField from "@/components/forms/FileField";
import SignatureField from "@/components/forms/SignatureField";
import { OTHER, optionValues } from "@/lib/forms/form-logic";
import { cn } from "@/lib/utils";

const BOX =
  "w-full border border-line bg-canvas/50 px-3.5 text-[14px] text-ink outline-none transition placeholder:text-ink-muted/60 hover:border-ink/20 focus:border-[var(--form-accent)] focus:bg-surface focus:ring-4 focus:ring-[var(--form-soft)]";
const ROUND = { borderRadius: "calc(var(--form-radius) * 0.6)" };

const INPUT_TYPE = { day: "date", time: "time", datetime: "datetime-local", email: "email", phoneNumber: "tel", url: "url", number: "text" };
const AUTOFILL = { email: "email", phoneNumber: "tel", url: "url" };
const ADDRESS = [
  ["line1", "Street address", "address-line1", "sm:col-span-2"],
  ["line2", "Apartment, suite (optional)", "address-line2", "sm:col-span-2"],
  ["city", "City", "address-level2"],
  ["region", "State or province", "address-level1"],
  ["postal", "Postal code", "postal-code"],
  ["country", "Country", "country-name"],
];

function Tick({ on, round }) {
  return (
    <span
      aria-hidden="true"
      className={cn("grid h-[18px] w-[18px] shrink-0 place-items-center border-[1.5px] transition-colors", round ? "rounded-full" : "rounded-[5px]")}
      style={on ? { backgroundColor: "var(--form-accent)", borderColor: "var(--form-accent)" } : { borderColor: "hsl(var(--brand-ink-muted) / 0.45)" }}
    >
      {on && (round ? <span className="h-2 w-2 rounded-full bg-white" /> : <Check className="h-3 w-3 text-white" strokeWidth={3.5} />)}
    </span>
  );
}

const chosen = (on) => (on ? { borderColor: "var(--form-accent)", backgroundColor: "var(--form-soft)" } : {});

function Choices({ component, value, onChange, id }) {
  const many = component.type === "selectboxes";
  const list = Array.isArray(value) ? value : value ? [value] : [];
  const other = list.find((item) => String(item).startsWith(OTHER));
  const most = Number(component.validate?.maxSelected) || Infinity;

  const pick = (option) => {
    if (!many) return onChange(option);
    if (list.includes(option)) return onChange(list.filter((item) => item !== option));
    if (list.length < most) onChange([...list, option]);
    return undefined;
  };
  const setOther = (text) => {
    const next = OTHER + text;
    onChange(many ? [...list.filter((item) => !String(item).startsWith(OTHER)), next] : next);
  };

  return (
    <div role={many ? "group" : "radiogroup"} aria-labelledby={`${id}-label`} className={cn("grid gap-2", component.columnsWide && "sm:grid-cols-2")}>
      {optionValues(component).map((option) => {
        const on = list.includes(option.value);
        return (
          <label
            key={option.value}
            style={{ ...ROUND, ...chosen(on) }}
            className="flex min-h-11 cursor-pointer items-center gap-3 border border-line bg-surface px-3.5 py-2.5 text-[14px] text-ink transition-colors hover:border-ink/25 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[var(--form-soft)]"
          >
            <input type={many ? "checkbox" : "radio"} name={id} checked={on} onChange={() => pick(option.value)} className="sr-only" />
            <Tick on={on} round={!many} />
            <span className="min-w-0 break-words">{option.label}</span>
          </label>
        );
      })}
      {component.allowOther && (
        <div style={{ ...ROUND, ...chosen(other !== undefined) }} className="flex min-h-11 items-center gap-3 border border-line bg-surface px-3.5 py-1.5">
          <label className="flex cursor-pointer items-center gap-3 text-[14px] text-ink">
            <input
              type={many ? "checkbox" : "radio"}
              name={id}
              checked={other !== undefined}
              onChange={() => (many && other !== undefined ? onChange(list.filter((item) => item !== other)) : setOther(""))}
              className="sr-only"
            />
            <Tick on={other !== undefined} round={!many} />
            Other
          </label>
          <input
            value={other ? other.slice(OTHER.length) : ""}
            onChange={(event) => setOther(event.target.value)}
            aria-label="Your own answer"
            placeholder="Write your own"
            className="min-w-0 flex-1 bg-transparent py-1.5 text-[14px] text-ink outline-none placeholder:text-ink-muted/60"
          />
        </div>
      )}
    </div>
  );
}

function Pictures({ component, value, onChange, id }) {
  return (
    <div role="radiogroup" aria-labelledby={`${id}-label`} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {optionValues(component).map((option) => {
        const on = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(option.value)}
            style={{ ...ROUND, ...chosen(on) }}
            className="overflow-hidden border-2 border-line bg-surface text-left transition hover:border-ink/25"
          >
            <span className="grid aspect-[4/3] place-items-center overflow-hidden bg-canvas text-ink-muted/50">
              {option.image ? <img src={option.image} alt="" className="h-full w-full object-cover" /> : <ImageIcon className="h-7 w-7" aria-hidden="true" />}
            </span>
            <span className="flex items-center gap-2 px-3 py-2.5 text-[13px] font-medium text-ink">
              <Tick on={on} round />
              <span className="min-w-0 truncate">{option.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Stars({ component, value, onChange, id }) {
  const [over, setOver] = useState(0);
  const count = Math.min(Math.max(Number(component.max) || 5, 3), 10);
  const lit = over || Number(value) || 0;
  return (
    <div role="radiogroup" aria-labelledby={`${id}-label`} className="flex flex-wrap gap-1" onMouseLeave={() => setOver(0)}>
      {Array.from({ length: count }, (_, index) => index + 1).map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={Number(value) === star}
          aria-label={`${star} of ${count}`}
          onMouseEnter={() => setOver(star)}
          onClick={() => onChange(star)}
          className="rounded-lg p-1 transition-transform hover:scale-110"
        >
          <Star
            className="h-8 w-8 transition-colors"
            strokeWidth={1.5}
            style={star <= lit ? { fill: "#F5B301", color: "#E0A100" } : { fill: "transparent", color: "hsl(var(--brand-ink-muted) / 0.5)" }}
          />
        </button>
      ))}
    </div>
  );
}

function Scale({ component, value, onChange, id }) {
  const from = Number(component.min ?? 1);
  const to = Math.min(Number(component.max ?? 5), from + 10);
  const steps = Array.from({ length: Math.max(to - from + 1, 2) }, (_, index) => from + index);
  return (
    <div>
      <div role="radiogroup" aria-labelledby={`${id}-label`} className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map((step) => {
          const on = value !== undefined && value !== "" && Number(value) === step;
          return (
            <button
              key={step}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(step)}
              style={{ ...ROUND, ...(on ? { backgroundColor: "var(--form-accent)", borderColor: "var(--form-accent)", color: "#fff" } : {}) }}
              className="h-11 min-w-0 border border-line bg-surface text-[13.5px] font-semibold tabular-nums text-ink transition-colors hover:border-ink/30"
            >
              {step}
            </button>
          );
        })}
      </div>
      {(component.lowLabel || component.highLabel) && (
        <div className="mt-2 flex justify-between gap-4 text-[12px] text-ink-muted">
          <span>{component.lowLabel}</span>
          <span className="text-right">{component.highLabel}</span>
        </div>
      )}
    </div>
  );
}

function Grid({ component, value, onChange }) {
  const rows = component.rows || [];
  const columns = component.columns || [];
  const picks = value || {};
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className="w-full min-w-[26rem] text-[13px]">
        <thead>
          <tr>
            <td />
            {columns.map((column) => (
              <th key={column.value} scope="col" className="px-2 pb-2 text-center font-medium text-ink-muted">{column.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.value} className="border-t border-line">
              <th scope="row" className="py-3 pr-3 text-left font-medium text-ink">{row.label}</th>
              {columns.map((column) => {
                const on = picks[row.value] === column.value;
                return (
                  <td key={column.value} className="text-center">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={on}
                      aria-label={`${row.label}: ${column.label}`}
                      onClick={() => onChange({ ...picks, [row.value]: column.value })}
                      className="inline-grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-[var(--form-soft)]"
                    >
                      <Tick on={on} round />
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Ranking({ component, value, onChange }) {
  const options = optionValues(component);
  const started = Array.isArray(value) && value.length > 0;
  const order = [...(started ? value : []), ...options.map((option) => option.value).filter((item) => !started || !value.includes(item))]
    .filter((item) => options.some((option) => option.value === item));
  const move = (index, by) => {
    const next = [...order];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item);
    onChange(next);
  };
  return (
    <div>
      <ol className="space-y-2">
        {order.map((item, index) => {
          const label = options.find((option) => option.value === item)?.label;
          return (
            <li key={item} style={ROUND} className="flex min-h-11 items-center gap-3 border border-line bg-surface px-3 text-[14px] text-ink">
              <span
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] font-bold"
                style={started ? { backgroundColor: "var(--form-accent)", color: "#fff" } : { backgroundColor: "var(--form-soft)", color: "var(--form-accent)" }}
              >
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 break-words py-2">{label}</span>
              <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move ${label} up`} className="grid h-9 w-9 place-items-center rounded-lg text-ink-muted hover:bg-canvas hover:text-ink disabled:opacity-30">
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </button>
              <button type="button" onClick={() => move(index, 1)} disabled={index === order.length - 1} aria-label={`Move ${label} down`} className="grid h-9 w-9 place-items-center rounded-lg text-ink-muted hover:bg-canvas hover:text-ink disabled:opacity-30">
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ol>
      {!started && (
        <button type="button" onClick={() => onChange(order)} className="mt-2 text-[12.5px] font-semibold text-[var(--form-accent)] hover:underline">
          Keep this order
        </button>
      )}
    </div>
  );
}

function Slide({ component, value, onChange, id }) {
  const min = Number(component.min ?? 0);
  const max = Number(component.max ?? 100);
  const set = value !== undefined && value !== "";
  return (
    <div className="flex items-center gap-4">
      <span className="text-[12px] tabular-nums text-ink-muted">{min}</span>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={Number(component.step) || 1}
        value={set ? value : Math.round((min + max) / 2)}
        onChange={(event) => onChange(Number(event.target.value))}
        className={cn("h-11 min-w-0 flex-1 cursor-pointer", !set && "opacity-60")}
        style={{ accentColor: "var(--form-accent)" }}
      />
      <span className="text-[12px] tabular-nums text-ink-muted">{max}</span>
      <output className="min-w-14 rounded-lg bg-[var(--form-soft)] px-2.5 py-1.5 text-center text-[14px] font-bold tabular-nums text-[var(--form-accent)]">
        {set ? value : "–"}
      </output>
    </div>
  );
}

// One question's control. The same component draws the public form, the
// builder's canvas and its preview, so what the author sees is what is sent.
export default function FieldInput({ component, value, onChange, id, invalid, onUpload }) {
  const shared = { id, "aria-invalid": invalid || undefined, "aria-describedby": invalid ? `${id}-error` : undefined, style: ROUND };
  const rules = component.validate || {};

  switch (component.type) {
    case "textarea":
      return (
        <div>
          <textarea
            {...shared}
            rows={Number(component.rows) || 4}
            value={value || ""}
            maxLength={Number(rules.maxLength) || undefined}
            placeholder={component.placeholder || ""}
            onChange={(event) => onChange(event.target.value)}
            className={cn(BOX, "resize-y py-3 leading-relaxed")}
          />
          {Number(rules.maxLength) > 0 && (
            <p className="mt-1 text-right text-[11.5px] tabular-nums text-ink-muted">{String(value || "").length} / {rules.maxLength}</p>
          )}
        </div>
      );
    case "select":
      return (
        <select {...shared} value={value || ""} onChange={(event) => onChange(event.target.value)} className={cn(BOX, "h-11")}>
          <option value="">{component.placeholder || "Choose…"}</option>
          {optionValues(component).map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      );
    case "radio":
    case "selectboxes":
      return <Choices component={component} value={value} onChange={onChange} id={id} />;
    case "picture":
      return <Pictures component={component} value={value} onChange={onChange} id={id} />;
    case "yesno":
      return (
        <div role="radiogroup" aria-labelledby={`${id}-label`} className="grid max-w-sm grid-cols-2 gap-2">
          {[["yes", "Yes"], ["no", "No"]].map(([option, label]) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={value === option}
              onClick={() => onChange(option)}
              style={{ ...ROUND, ...(value === option ? { backgroundColor: "var(--form-accent)", borderColor: "var(--form-accent)", color: "#fff" } : {}) }}
              className="h-12 border border-line bg-surface text-[14px] font-semibold text-ink transition-colors hover:border-ink/30"
            >
              {label}
            </button>
          ))}
        </div>
      );
    case "ranking":
      return <Ranking component={component} value={value} onChange={onChange} />;
    case "matrix":
      return <Grid component={component} value={value} onChange={onChange} />;
    case "rating":
      return <Stars component={component} value={value} onChange={onChange} id={id} />;
    case "scale":
    case "nps":
      return <Scale component={component} value={value} onChange={onChange} id={id} />;
    case "slider":
      return <Slide component={component} value={value} onChange={onChange} id={id} />;
    case "checkbox":
      return (
        <label className="flex cursor-pointer items-start gap-3 text-[14px] leading-snug text-ink">
          <input id={id} type="checkbox" checked={Boolean(value)} onChange={(event) => onChange(event.target.checked)} className="peer sr-only" />
          <span className="rounded-[6px] peer-focus-visible:ring-4 peer-focus-visible:ring-[var(--form-soft)]"><Tick on={Boolean(value)} /></span>
          <span>
            {component.label || "Yes"}
            {rules.required && <span className="ml-1 text-destructive" aria-hidden="true">*</span>}
          </span>
        </label>
      );
    case "fullname":
      return (
        <div className="grid gap-2 sm:grid-cols-2">
          {[["first", "First name", "given-name"], ["last", "Last name", "family-name"]].map(([part, label, fill], index) => (
            <input
              key={part}
              {...shared}
              id={index ? `${id}-${part}` : id}
              value={value?.[part] || ""}
              onChange={(event) => onChange({ ...value, [part]: event.target.value })}
              placeholder={label}
              aria-label={label}
              autoComplete={fill}
              className={cn(BOX, "h-11")}
            />
          ))}
        </div>
      );
    case "address":
      return (
        <div className="grid gap-2 sm:grid-cols-2">
          {ADDRESS.map(([part, label, fill, wide], index) => (
            <input
              key={part}
              {...shared}
              id={index ? `${id}-${part}` : id}
              value={value?.[part] || ""}
              onChange={(event) => onChange({ ...value, [part]: event.target.value })}
              placeholder={label}
              aria-label={label}
              autoComplete={fill}
              className={cn(BOX, "h-11", wide)}
            />
          ))}
        </div>
      );
    case "file":
      return <FileField component={component} value={value} onChange={onChange} onUpload={onUpload} id={id} />;
    case "signature":
      return <SignatureField value={value} onChange={onChange} />;
    case "calculated":
      return (
        <output id={id} style={ROUND} className="flex h-12 items-center bg-[var(--form-soft)] px-4 text-[18px] font-bold tabular-nums text-[var(--form-accent)]">
          {component.prefix || ""}
          {value === undefined || value === "" ? "–" : Number(value).toLocaleString("en-US")}
          {component.suffix || ""}
        </output>
      );
    default:
      return (
        <div className="relative">
          {component.prefix && <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[14px] text-ink-muted">{component.prefix}</span>}
          <input
            {...shared}
            type={INPUT_TYPE[component.type] || "text"}
            inputMode={component.type === "number" ? "decimal" : undefined}
            autoComplete={AUTOFILL[component.type]}
            min={component.type === "day" ? rules.minDate || undefined : undefined}
            max={component.type === "day" ? rules.maxDate || undefined : undefined}
            maxLength={component.type === "textfield" ? Number(rules.maxLength) || undefined : undefined}
            value={value ?? ""}
            placeholder={component.placeholder || ""}
            onChange={(event) => onChange(event.target.value)}
            className={cn(BOX, "h-11")}
            style={{ ...ROUND, ...(component.prefix ? { paddingLeft: `${component.prefix.length * 0.6 + 1.5}rem` } : {}) }}
          />
        </div>
      );
  }
}
