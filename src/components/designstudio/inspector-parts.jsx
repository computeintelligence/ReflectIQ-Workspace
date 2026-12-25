import { inputClass } from "@/components/designstudio/ui";
import { cn } from "@/lib/utils";

// The small pieces every inspector section is built from.

export function Section({ title, children }) {
  return (
    <section className="space-y-3 border-b border-[#eeeef0] pb-4 last:border-0">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8a8a93]">{title}</h3>
      {children}
    </section>
  );
}

export function Row({ label, value, children }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[12px]">
        <span className="font-medium text-[#141418]">{label}</span>
        {value !== undefined && <span className="tabular-nums text-[#8a8a93]">{value}</span>}
      </div>
      {children}
    </div>
  );
}

export const Pick = ({ value, onChange, children }) => (
  <select value={value} onChange={(event) => onChange(event.target.value)} className={cn(inputClass, "h-9 cursor-pointer bg-[#f6f6f8]")}>
    {children}
  </select>
);

export const Color = ({ value, onChange, onStart, label }) => (
  <input
    type="color"
    aria-label={label}
    value={/^#[0-9a-f]{6}$/i.test(value || "") ? value : "#ffffff"}
    onPointerDown={onStart}
    onChange={(event) => onChange(event.target.value)}
    className="h-8 w-10 cursor-pointer rounded-lg border border-[#e8e8eb] bg-white p-0.5"
  />
);

export function Check({ label, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between text-[12px] font-medium text-[#141418]">
      {label}
      <input type="checkbox" checked={Boolean(checked)} onChange={(event) => onChange(event.target.checked)} className="h-3.5 w-3.5 accent-[#141418]" />
    </label>
  );
}
