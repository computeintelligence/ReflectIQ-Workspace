import { problemOf, stateOf } from "@/components/automations/helpers";
import { settingsOf } from "@/lib/automations/settings";

export const STATUSES = [["all", "All"], ["live", "Live"], ["off", "Off"], ["draft", "Drafts"], ["failing", "Failing"]];
export const SORTS = [["edited", "Last edited"], ["name", "Name"], ["run", "Last run"]];

export const hasStatus = (automation, status) =>
  status === "all" || (status === "failing" ? Boolean(problemOf(automation)) : stateOf(automation) === status);

export const labelsIn = (automations) =>
  [...new Set(automations.flatMap((item) => settingsOf(item.graph).labels))].sort((a, b) => a.localeCompare(b));

const time = (iso) => (iso ? new Date(iso).getTime() : 0);
const ORDER = {
  edited: (a, b) => time(b.updated_date) - time(a.updated_date),
  name: (a, b) => a.name.localeCompare(b.name),
  run: (a, b) => time(b.last_run_at) - time(a.last_run_at),
};

export function filterAutomations(automations, { query, status, label, sort }) {
  const words = query.trim().toLowerCase();
  return automations
    .filter((item) => hasStatus(item, status))
    .filter((item) => !label || settingsOf(item.graph).labels.includes(label))
    .filter((item) => `${item.name} ${item.description || ""}`.toLowerCase().includes(words))
    .sort(ORDER[sort]);
}
