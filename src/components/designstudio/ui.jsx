import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

// Small building blocks shared by every panel of the design studio, so the
// whole tool keeps one quiet, neutral look.

export function Panel({ className, children, ...props }) {
  return (
    <div className={cn("rounded-2xl border border-[#e8e8eb] bg-white shadow-[0_1px_2px_rgba(16,16,20,0.04)]", className)} {...props}>
      {children}
    </div>
  );
}

// The grey pill strip with a white active tab used at the top of every panel.
export function TabStrip({ tabs, value, onChange, className }) {
  const ref = useRef(null);
  // Bring the active tab into view when it is picked from elsewhere.
  useEffect(() => {
    const strip = ref.current;
    const active = strip?.querySelector('[aria-selected="true"]');
    if (!strip || !active) return;
    if (active.offsetLeft < strip.scrollLeft || active.offsetLeft + active.offsetWidth > strip.scrollLeft + strip.clientWidth) {
      strip.scrollTo({ left: active.offsetLeft - 8, behavior: "smooth" });
    }
  }, [value]);
  return (
    <div
      ref={ref}
      role="tablist"
      className={cn("no-scrollbar flex gap-1 overflow-x-auto rounded-xl bg-[#f3f3f5] p-1", className)}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              "flex shrink-0 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium transition-colors",
              tab.grow && "flex-1",
              active ? "bg-white text-[#141418] shadow-[0_1px_3px_rgba(16,16,20,0.12)]" : "text-[#6f6f78] hover:text-[#141418]"
            )}
          >
            {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export function IconButton({ label, active, className, children, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e8e8eb] bg-white text-[#2a2a30] transition-colors hover:bg-[#f3f3f5] disabled:cursor-not-allowed disabled:opacity-40",
        active && "border-[#141418] bg-[#141418] text-white hover:bg-[#141418]",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Field({ label, children, className }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-[12px] font-medium text-[#141418]">{label}</span>
      {children}
    </label>
  );
}

export const inputClass =
  "w-full rounded-xl border border-[#e8e8eb] bg-white px-3 py-2 text-[12.5px] text-[#141418] outline-none transition-colors placeholder:text-[#a0a0a8] focus:border-[#141418]";

export function Range({ value, min = 0, max = 1, step = 0.01, onChange, onStart, label }) {
  return (
    <input
      type="range"
      aria-label={label}
      min={min}
      max={max}
      step={step}
      value={value}
      onPointerDown={onStart}
      onChange={(event) => onChange(Number(event.target.value))}
      className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#e8e8eb] accent-[#141418]"
    />
  );
}

export function PillButton({ dark, className, children, ...props }) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        dark
          ? "bg-[#141418] text-white hover:bg-[#2a2a30]"
          : "border border-[#e8e8eb] bg-white text-[#141418] hover:bg-[#f3f3f5]",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
