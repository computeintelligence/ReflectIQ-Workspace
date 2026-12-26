import { Search } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export function SearchPill({ label, value, onChange, className }) {
  return (
    <label className={cn("relative block", className)}>
      <span className="sr-only">{label}</span>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={label}
        className="h-9 w-full rounded-full bg-canvas pl-10 pr-4 text-[13px] text-ink outline-none ring-1 ring-line/70 transition-shadow placeholder:text-ink-muted focus:ring-ring"
      />
    </label>
  );
}

export function SelectPill({ label, value, onChange, options, className }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className={cn("h-9 w-auto max-w-full gap-2 rounded-full border-0 bg-surface px-4 text-[13px] text-ink shadow-none ring-1 ring-line/70", className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-w-[calc(100vw-2rem)] rounded-2xl border-line bg-surface">
        {options.map(([id, text]) => <SelectItem key={id} value={id} className="text-[13px]">{text}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

// One choice out of a few, always in view. Options are [id, label, count].
export function ChoicePills({ label, value, onChange, options }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map(([id, text, count]) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={cn("h-8 rounded-full px-3 text-[13px] transition-colors", value === id ? "bg-ink text-surface" : "text-ink-muted hover:bg-muted hover:text-ink")}
        >
          {text}
          {count !== undefined && <span className="ml-1.5 tabular-nums opacity-65">{count}</span>}
        </button>
      ))}
    </div>
  );
}
