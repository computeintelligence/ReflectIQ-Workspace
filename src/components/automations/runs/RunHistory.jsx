import { useState } from "react";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { FileDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ChoicePills, SearchPill, SelectPill } from "@/components/automations/controls";
import { PANEL, saveFile } from "@/components/automations/helpers";
import { runsToCsv } from "@/components/automations/runs/csv";
import RunRow from "@/components/automations/runs/RunRow";
import { cancelAutomationRun } from "@/lib/automation-fns";
import { isActive, keys, listRuns } from "@/lib/automations/client";
import { cn } from "@/lib/utils";

const PAGE = 60;
const STATUSES = [["all", "All"], ["succeeded", "Succeeded"], ["failed", "Failed"], ["active", "In progress"], ["cancelled", "Stopped"]];
const hasStatus = (run, status) => status === "all" || (status === "active" ? isActive(run.status) : run.status === status);
const Message = ({ children }) => <div className="px-5 py-10 text-center text-[13px] text-ink-muted">{children}</div>;

export default function RunHistory({ automations, actions }) {
  const stopCall = useServerFn(cancelAutomationRun);
  const [status, setStatus] = useState("all");
  const [automationId, setAutomationId] = useState("all");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const only = automations.some((item) => item.id === automationId) ? automationId : null;
  const { data: runs, isPending, isError, isPlaceholderData, refetch } = useQuery({
    queryKey: [...keys.runs(only), limit],
    queryFn: () => listRuns(only, limit),
    placeholderData: keepPreviousData,
    refetchInterval: (current) => (current.state.data?.some((run) => isActive(run.status)) ? 4000 : 20000),
  });
  const stop = useMutation({
    mutationFn: (id) => stopCall({ data: { id } }),
    onSuccess: () => toast.success("Run stopped."),
    onError: (error) => toast.error(error.message),
    onSettled: actions.refresh,
  });

  const names = new Map(automations.map((item) => [item.id, item.name]));
  const nameOf = (run) => names.get(run.automation_id) || run.automations?.name || "Automation";
  const words = query.trim().toLowerCase();
  const shown = (runs || []).filter((run) => (!only || run.automation_id === only) && hasStatus(run, status) && `${nameOf(run)} ${run.error || ""}`.toLowerCase().includes(words));
  const more = runs?.length >= limit;

  return (
    <section aria-label="Run history" className={cn(PANEL, "overflow-hidden")}>
      <div className="space-y-3 border-b border-line/70 p-4 sm:px-5">
        <div className="flex flex-wrap gap-2">
          <SearchPill label="Search runs" value={query} onChange={setQuery} className="min-w-0 flex-1 basis-56" />
          <SelectPill
            label="Filter by automation"
            value={only || "all"}
            onChange={(value) => {
              setAutomationId(value);
              setLimit(PAGE);
            }}
            options={[["all", "All automations"], ...automations.map((item) => [item.id, item.name])]}
            className="max-w-[220px]"
          />
          <button type="button" disabled={!shown.length} onClick={() => saveFile("automation-runs.csv", runsToCsv(shown, nameOf), "text/csv;charset=utf-8")} className="inline-flex h-9 items-center gap-2 rounded-full px-4 text-[13px] text-ink ring-1 ring-line/70 transition-colors hover:bg-muted disabled:opacity-40">
            <FileDown className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" /> Export CSV
          </button>
        </div>
        <ChoicePills label="Status" value={status} onChange={setStatus} options={STATUSES} />
      </div>

      {isPending && <Message>Loading runs…</Message>}
      {isError && !runs && <Message>We couldn't load the runs. <button type="button" onClick={() => refetch()} className="font-medium text-ink underline underline-offset-4">Try again</button></Message>}
      {runs && !shown.length && (
        <Message>{runs.length ? `None of the latest ${runs.length} runs match these filters.` : "Nothing has run yet. Runs are kept here for 30 days."}</Message>
      )}
      {shown.length > 0 && (
        <ul className={cn("divide-y divide-line/60", isPlaceholderData && "opacity-60")}>
          {shown.map((run) => <RunRow key={run.id} run={run} name={nameOf(run)} onAgain={() => actions.runAgain(run.id)} onStop={() => stop.mutate(run.id)} />)}
        </ul>
      )}
      {more && (
        <div className="border-t border-line/70 p-2 text-center">
          <button type="button" disabled={isPlaceholderData} onClick={() => setLimit((count) => count + PAGE)} className="inline-flex h-9 items-center gap-2 rounded-full px-4 text-[13px] font-medium text-ink hover:bg-muted">
            {isPlaceholderData && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Load more
          </button>
        </div>
      )}
    </section>
  );
}
