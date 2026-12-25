import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

// A field typed straight into. What is written goes into the PDF's own field on
// leaving it, so any PDF reader sees the answer.
function TextBox({ field, zoom, style, onFill }) {
  const [value, setValue] = useState(field.value);
  useEffect(() => setValue(field.value), [field.value]);
  const Tag = field.multiline ? "textarea" : "input";
  const done = () => value !== field.value && onFill(field, value);
  return (
    <Tag
      value={value}
      onChange={(event) => setValue(event.target.value)}
      onBlur={done}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Enter" && !field.multiline) event.currentTarget.blur();
      }}
      aria-label={field.label || "Text field"}
      required={field.required}
      className="absolute z-10 resize-none rounded-[2px] border border-brand-violet/40 bg-[#EEF0FF] px-1 text-slate-900 outline-none focus:border-brand-violet focus:bg-white focus:ring-2 focus:ring-brand-violet/30"
      style={{ ...style, fontSize: Math.min(field.multiline ? 12 : field.box.h * 0.62, 14) * zoom, lineHeight: 1.2 }}
    />
  );
}

export default function FieldLayer({ fields, zoom, onFill }) {
  return fields.map((field) => {
    const style = { left: field.box.x * zoom, top: field.box.y * zoom, width: field.box.w * zoom, height: field.box.h * zoom };
    const key = `${field.index}-${field.name}`;
    if (field.locked || field.type === "signature") return null;
    if (field.type === "text") return <TextBox key={key} field={field} zoom={zoom} style={style} onFill={onFill} />;
    if (field.type === "select" || field.type === "list") {
      return (
        <select
          key={key}
          value={field.options.indexOf(field.value)}
          onChange={(event) => onFill(field, Number(event.target.value))}
          onPointerDown={(event) => event.stopPropagation()}
          aria-label={field.label || "Choice field"}
          className="absolute z-10 rounded-[2px] border border-brand-violet/40 bg-[#EEF0FF] px-0.5 text-slate-900 outline-none focus:ring-2 focus:ring-brand-violet/30"
          style={{ ...style, fontSize: Math.min(field.box.h * 0.6, 14) * zoom }}
        >
          <option value={-1} disabled>Choose…</option>
          {field.options.map((option, index) => <option key={`${option}-${index}`} value={index}>{option}</option>)}
        </select>
      );
    }
    return (
      <button
        key={key}
        type="button"
        role={field.type}
        aria-checked={field.checked}
        aria-label={field.label || "Box"}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => onFill(field, field.type === "radio" ? true : !field.checked)}
        className={cn("absolute z-10 grid place-items-center border border-brand-violet/50 bg-[#EEF0FF] text-slate-900 hover:border-brand-violet", field.type === "radio" ? "rounded-full" : "rounded-[2px]")}
        style={style}
      >
        {field.checked && (field.type === "radio" ? <span className="h-1/2 w-1/2 rounded-full bg-slate-900" /> : <Check className="h-full w-full" strokeWidth={3} aria-hidden="true" />)}
      </button>
    );
  });
}
