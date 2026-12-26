import { useState } from "react";
import { PANEL } from "@/components/automations/helpers";
import { cn } from "@/lib/utils";

const named = (date) => date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

function Key({ tone, children }) {
  return <span className="flex items-center gap-1.5"><span className={cn("h-2 w-2 rounded-full", tone)} />{children}</span>;
}

export default function RunsChart({ days, finished }) {
  const [active, setActive] = useState(null);
  const most = Math.max(1, ...days.map((day) => day.succeeded + day.failed));
  return (
    <section aria-labelledby="runs-chart" className={cn(PANEL, "flex min-w-0 flex-col p-5")}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 id="runs-chart" className="text-[15px] font-medium text-ink">Finished runs</h2>
        <div className="flex gap-4 text-[12.5px] text-ink-muted" aria-hidden="true">
          <Key tone="bg-chart-1">Succeeded</Key>
          <Key tone="bg-destructive">Failed</Key>
        </div>
      </div>

      <div className="relative mt-6 flex h-36 items-end gap-1 sm:gap-2" aria-hidden="true" onPointerLeave={() => setActive(null)}>
        {!finished && <p className="absolute inset-0 grid place-items-center text-[13px] text-ink-muted">No finished runs in the last 14 days</p>}
        {days.map((day, index) => {
          const total = day.succeeded + day.failed;
          return (
            <div key={day.key} onPointerEnter={() => setActive(index)} onPointerDown={() => setActive(index)} className="relative flex h-full min-w-0 flex-1 flex-col justify-end">
              {active === index && finished > 0 && (
                <div className={cn("pointer-events-none absolute -top-4 z-10 whitespace-nowrap rounded-2xl bg-ink px-3 py-2 text-[12px] leading-relaxed text-surface shadow-soft", index < 5 ? "left-0" : index > 8 ? "right-0" : "left-1/2 -translate-x-1/2")}>
                  {named(day.date)}<br />
                  {day.succeeded} succeeded, {day.failed} failed
                </div>
              )}
              {total ? (
                <div className={cn("flex min-h-2 flex-col gap-0.5 overflow-hidden rounded-lg transition-opacity", active !== null && active !== index && "opacity-50")} style={{ height: `${(total / most) * 100}%` }}>
                  {day.failed > 0 && <div className="min-h-1 bg-destructive" style={{ flexGrow: day.failed }} />}
                  {day.succeeded > 0 && <div className="min-h-1 bg-chart-1" style={{ flexGrow: day.succeeded }} />}
                </div>
              ) : <div className="h-1 rounded-full bg-muted" />}
            </div>
          );
        })}
      </div>
      <div className="mt-2.5 flex justify-between text-[12px] text-ink-muted" aria-hidden="true">
        <span>{named(days[0].date)}</span>
        <span>Today</span>
      </div>

      <div className="sr-only">
        <table>
          <caption>Finished runs by day over the last 14 days</caption>
          <thead><tr><th scope="col">Day</th><th scope="col">Succeeded</th><th scope="col">Failed</th></tr></thead>
          <tbody>{days.map((day) => <tr key={day.key}><th scope="row">{named(day.date)}</th><td>{day.succeeded}</td><td>{day.failed}</td></tr>)}</tbody>
        </table>
      </div>
    </section>
  );
}
