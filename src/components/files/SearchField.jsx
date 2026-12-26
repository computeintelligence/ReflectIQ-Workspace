import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export default function SearchField({ value, onChange, label, className }) {
  return (
    <label className={cn("relative w-full sm:w-56", className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" strokeWidth={1.7} aria-hidden="true" />
      <input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={label} aria-label={label} className="h-10 w-full rounded-full bg-surface pl-10 pr-4 text-[16px] text-ink shadow-soft outline-none ring-1 ring-line/70 placeholder:text-ink-muted focus:ring-ink/30 sm:text-[13px] [&::-webkit-search-cancel-button]:hidden" />
    </label>
  );
}
