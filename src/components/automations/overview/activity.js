import { runTime } from "@/components/automations/helpers";

export const DAYS = 14;
const dayKey = (date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

// Turns the run rows into one entry per calendar day, oldest first, and totals.
export function summarise(rows, now = new Date()) {
  const days = Array.from({ length: DAYS }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (DAYS - 1 - index));
    return { key: dayKey(date), date, succeeded: 0, failed: 0 };
  });
  const byKey = new Map(days.map((day) => [day.key, day]));
  const totals = { runs: 0, succeeded: 0, failed: 0 };
  const times = [];
  for (const row of rows) {
    const day = byKey.get(dayKey(new Date(row.created_date)));
    if (!day) continue;
    totals.runs += 1;
    if (row.status !== "succeeded" && row.status !== "failed") continue;
    day[row.status] += 1;
    totals[row.status] += 1;
    const time = runTime(row);
    if (time !== null) times.push(time);
  }
  const finished = totals.succeeded + totals.failed;
  return {
    days,
    ...totals,
    finished,
    rate: finished ? Math.round((totals.succeeded / finished) * 100) : null,
    average: times.length ? Math.round(times.reduce((sum, time) => sum + time, 0) / times.length) : null,
  };
}
