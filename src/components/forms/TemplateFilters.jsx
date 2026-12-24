import { Check, ChevronDown } from "lucide-react";

// The template filter bar: a compact type dropdown, the checkbox facets, and the
// primary "create a blank form" action on the right.
export default function TemplateFilters({
  types,
  checks,
  type,
  onTypeChange,
  selectedChecks,
  onToggleCheck,
  onCreate,
  busy,
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 rounded-xl border border-line bg-surface px-2.5 py-2.5 sm:px-3">
      <label className="relative shrink-0">
        <span className="sr-only">Template type</span>
        <select
          value={type}
          onChange={(event) => onTypeChange(event.target.value)}
          className="h-10 w-full appearance-none rounded-lg border border-line bg-surface pl-3 pr-8 text-[13px] font-medium text-ink transition-colors hover:border-brand-violet/40 focus:border-brand-violet focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-surface sm:w-auto"
        >
          {types.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
          aria-hidden="true"
        />
      </label>

      {checks.map((check) => (
        <label
          key={check.id}
          className="flex cursor-pointer select-none items-center gap-2 text-[12.5px] text-ink-muted transition-colors hover:text-ink"
        >
          <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
            <input
              type="checkbox"
              checked={selectedChecks.includes(check.id)}
              onChange={() => onToggleCheck(check.id)}
              className="peer h-4 w-4 cursor-pointer appearance-none rounded-[4px] border border-line bg-surface transition-colors checked:border-brand-violet checked:bg-brand-violet focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-surface"
            />
            <Check
              className="pointer-events-none absolute h-3 w-3 text-white opacity-0 transition-opacity peer-checked:opacity-100"
              strokeWidth={3}
              aria-hidden="true"
            />
          </span>
          {check.label}
        </label>
      ))}

      <button
        type="button"
        onClick={onCreate}
        disabled={busy}
        className="ml-auto inline-flex h-10 w-full items-center justify-center rounded-lg bg-brand-violet px-4 text-[13px] font-semibold text-white transition-colors hover:bg-brand-violet/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        Create new form
      </button>
    </div>
  );
}
