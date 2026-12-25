import { useState } from "react";
import { Search } from "lucide-react";
import StepIcon from "@/components/automations/StepIcon";
import { GROUPS, STEPS } from "@/lib/automations/catalog";

// Every step that can be added, by group and searchable. In the side library a
// step can also be dragged onto the canvas.
export default function StepList({ groups = GROUPS.map((group) => group.id), onPick, draggable = false, autoFocus = false }) {
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase();
  const matches = (step) => `${step.label} ${step.description}`.toLowerCase().includes(words);
  const shown = GROUPS.filter((group) => groups.includes(group.id))
    .map((group) => ({ ...group, steps: Object.entries(STEPS).filter(([, step]) => step.group === group.id && matches(step)) }))
    .filter((group) => group.steps.length);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <label className="relative mx-3 mb-2 block shrink-0">
        <span className="sr-only">Search steps</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
        <input
          autoFocus={autoFocus}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && shown[0]) onPick(shown[0].steps[0][0]);
          }}
          placeholder="Search steps"
          className="h-9 w-full rounded-xl border border-line bg-canvas pl-9 pr-3 text-[13px] text-ink outline-none placeholder:text-ink-muted focus:border-primary"
        />
      </label>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 pb-4">
        {shown.map((group) => (
          <section key={group.id} aria-label={group.label}>
            <h3 className="px-1 pb-1.5 text-xs font-semibold text-ink-muted">{group.label}</h3>
            <ul className="space-y-0.5">
              {group.steps.map(([kind, step]) => (
                <li key={kind}>
                  <button
                    type="button"
                    onClick={() => onPick(kind)}
                    draggable={draggable}
                    onDragStart={(event) => {
                      event.dataTransfer.setData("application/automation-step", kind);
                      event.dataTransfer.effectAllowed = "move";
                    }}
                    className="flex w-full items-start gap-2.5 rounded-xl p-2 text-left transition-colors hover:bg-canvas"
                  >
                    <StepIcon kind={kind} className="h-8 w-8" />
                    <span className="min-w-0">
                      <span className="block text-[13px] font-semibold text-ink">{step.label}</span>
                      <span className="block text-[11.5px] leading-snug text-ink-muted">{step.description}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!shown.length && <p className="px-1 text-[13px] text-ink-muted">No step matches “{query}”. An app action or HTTP request can reach most services.</p>}
      </div>
    </div>
  );
}
