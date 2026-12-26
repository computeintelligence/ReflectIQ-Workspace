import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, CircleCheck, Timer, Zap } from "lucide-react";
import { howLong, PANEL } from "@/components/automations/helpers";
import Attention from "@/components/automations/overview/Attention";
import { DAYS, summarise } from "@/components/automations/overview/activity";
import RunsChart from "@/components/automations/overview/RunsChart";
import { keys, listActivity } from "@/lib/automations/client";
import { cn } from "@/lib/utils";

function Stat({ icon: Icon, label, value, note }) {
  return (
    <div className={cn(PANEL, "min-w-0 p-4 sm:p-5")}>
      <dt className="flex items-center gap-2 text-[13px] text-ink-muted">
        <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
        <span className="truncate">{label}</span>
      </dt>
      <dd className="mt-3 truncate text-[24px] font-medium leading-tight tracking-[-0.02em] text-ink">{value}</dd>
      <dd className="mt-1 text-[12.5px] text-ink-muted">{note}</dd>
    </div>
  );
}

export default function Overview({ automations }) {
  const { data: rows, isError, refetch } = useQuery({ queryKey: [...keys.all, "activity", DAYS], queryFn: () => listActivity(DAYS), refetchInterval: 60000 });
  const totals = useMemo(() => summarise(rows || []), [rows]);
  const live = automations.filter((item) => item.active).length;
  const known = (value) => (rows ? value : "–");
  const waiting = isError ? "Not available" : "Loading…";

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        <Stat icon={Zap} label="Live" value={live} note={`of ${automations.length} in total`} />
        <Stat icon={Activity} label={`Runs in ${DAYS} days`} value={known(totals.runs)} note={rows ? `${totals.finished} finished` : waiting} />
        <Stat icon={CircleCheck} label="Success rate" value={totals.rate === null ? "–" : `${totals.rate}%`} note={rows ? (totals.finished ? `${totals.failed} failed` : "No runs yet") : waiting} />
        <Stat icon={Timer} label="Average run time" value={totals.average === null ? "–" : howLong(totals.average)} note={rows ? (totals.average === null ? "No runs yet" : "Including waits") : waiting} />
      </dl>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        {rows ? <RunsChart days={totals.days} finished={totals.finished} /> : isError ? (
          <div className={cn(PANEL, "grid min-h-56 place-items-center content-center gap-3 p-5 text-[13px] text-ink-muted")}>
            We couldn't load the recent runs.
            <button type="button" onClick={() => refetch()} className="h-9 rounded-full px-4 text-ink ring-1 ring-line hover:bg-muted">Try again</button>
          </div>
        ) : <div role="status" aria-label="Loading recent runs" className="min-h-56 animate-pulse rounded-3xl bg-muted" />}
        <Attention automations={automations} />
      </div>
    </div>
  );
}
