import { useState } from "react";
import { ChoicePills, SearchPill, SelectPill } from "@/components/automations/controls";
import { PANEL } from "@/components/automations/helpers";
import AutomationRow, { CHECKBOX } from "@/components/automations/list/AutomationRow";
import BulkBar from "@/components/automations/list/BulkBar";
import { filterAutomations, hasStatus, labelsIn, SORTS, STATUSES } from "@/components/automations/list/filters";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

const FIRST = 8;
const ANY_LABEL = "any";
const labelId = (label) => `label:${label}`;

export default function AutomationList({ automations, actions, onDialog }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [label, setLabel] = useState("");
  const [sort, setSort] = useState("edited");
  const [all, setAll] = useState(false);
  const [selected, setSelected] = useState(() => new Set());

  const labels = labelsIn(automations);
  const activeLabel = labels.includes(label) ? label : "";
  const matching = filterAutomations(automations, { query, status, label: activeLabel, sort });
  const shown = all ? matching : matching.slice(0, FIRST);
  // Only rows in view count as chosen, so a bulk change never reaches a hidden one.
  const chosen = shown.filter((item) => selected.has(item.id));
  const select = (id, checked) =>
    setSelected((current) => {
      const next = new Set(current);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  const clearFilters = () => {
    setQuery("");
    setStatus("all");
    setLabel("");
  };

  return (
    <div>
      <section aria-label="Your automations" className={cn(PANEL, "overflow-hidden")}>
        <div className="space-y-3 border-b border-line/70 p-4 sm:px-5">
          <div className="flex flex-wrap gap-2">
            <SearchPill label="Search automations" value={query} onChange={setQuery} className="min-w-0 flex-1 basis-56" />
            {labels.length > 0 && (
              <SelectPill label="Filter by label" value={activeLabel ? labelId(activeLabel) : ANY_LABEL} onChange={(value) => setLabel(value === ANY_LABEL ? "" : value.slice(labelId("").length))} options={[[ANY_LABEL, "All labels"], ...labels.map((item) => [labelId(item), item])]} />
            )}
            <SelectPill label="Sort by" value={sort} onChange={setSort} options={SORTS} />
          </div>
          <div className="flex items-center gap-3">
            <Checkbox
              checked={chosen.length > 0 && (chosen.length === shown.length || "indeterminate")}
              disabled={!shown.length}
              onCheckedChange={(checked) => setSelected(new Set(checked === true ? shown.map((item) => item.id) : []))}
              aria-label="Select every automation shown"
              className={CHECKBOX}
            />
            <ChoicePills label="Status" value={status} onChange={setStatus} options={STATUSES.map(([id, text]) => [id, text, automations.filter((item) => hasStatus(item, id)).length])} />
          </div>
        </div>
        {shown.length ? (
          <ul className="divide-y divide-line/60">
            {shown.map((automation) => (
              <AutomationRow
                key={automation.id}
                automation={automation}
                selected={selected.has(automation.id)}
                busy={actions.bulk.isPending || (actions.toggle.isPending && actions.toggle.variables.id === automation.id)}
                actions={actions}
                onSelect={select}
                onDialog={onDialog}
              />
            ))}
          </ul>
        ) : (
          <div className="px-5 py-10 text-center text-[13px] text-ink-muted">
            No automation matches these filters.{" "}
            <button type="button" onClick={clearFilters} className="font-medium text-ink underline underline-offset-4">Clear filters</button>
          </div>
        )}
        {matching.length > FIRST && (
          <div className="border-t border-line/70 p-2 text-center">
            <button type="button" onClick={() => setAll((open) => !open)} className="h-9 rounded-full px-4 text-[13px] font-medium text-ink hover:bg-muted">
              {all ? "Show fewer" : `View all (${matching.length})`}
            </button>
          </div>
        )}
      </section>
      {chosen.length > 0 && (
        <BulkBar
          items={chosen}
          busy={actions.bulk.isPending}
          onApply={(action, items) => actions.bulk.mutate({ action, items }, { onSuccess: () => setSelected(new Set()) })}
          onDelete={(items) => onDialog("delete", items)}
          onClear={() => setSelected(new Set())}
        />
      )}
    </div>
  );
}
