import { useMemo } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { typeOf } from "@/components/forms/form-schema";
import { NUMBER_TYPES, OTHER, formatAnswer, isEmpty, optionValues } from "@/lib/forms/form-logic";

const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);
const average = (list) => (list.length ? list.reduce((sum, item) => sum + item, 0) / list.length : 0);
const short = (value) => value.toLocaleString("en-US", { maximumFractionDigits: 1 });

function Bars({ rows, total }) {
  const top = Math.max(...rows.map((row) => row.count), 1);
  return (
    <ul className="space-y-2.5">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="mb-1 flex justify-between gap-4 text-[13px]">
            <span className="min-w-0 truncate text-ink">{row.label}</span>
            <span className="shrink-0 tabular-nums text-ink-muted">{row.count} · {percent(row.count, total)}%</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-canvas"><div className="h-full rounded-full bg-brand-violet" style={{ width: `${(row.count / top) * 100}%`, opacity: row.count ? 1 : 0 }} /></div>
        </li>
      ))}
    </ul>
  );
}

function Columns({ rows }) {
  const top = Math.max(...rows.map((row) => row.count), 1);
  return (
    <div className="flex h-36 items-end gap-1.5">
      {rows.map((row) => (
        <div key={row.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
          <span className="text-[11.5px] tabular-nums text-ink-muted">{row.count || ""}</span>
          <div className="w-full max-w-12 rounded-t-md" style={{ height: `${Math.max((row.count / top) * 78, 2)}%`, backgroundColor: row.color || "hsl(var(--brand-violet))", opacity: row.count ? 1 : 0.2 }} />
          <span className="text-[12px] tabular-nums text-ink">{row.label}</span>
        </div>
      ))}
    </div>
  );
}

function Figure({ value, label }) {
  return <div><p className="font-display text-[26px] font-bold leading-none tabular-nums text-ink">{value}</p><p className="mt-1 text-[12px] text-ink-muted">{label}</p></div>;
}

function Chart({ component, given }) {
  const { type } = component;
  if (["radio", "select", "selectboxes", "picture", "yesno", "checkbox"].includes(type)) {
    const picks = given.flatMap((value) => (Array.isArray(value) ? value : typeof value === "object" ? Object.keys(value).filter((key) => value[key]) : [value]));
    const options = type === "yesno" ? [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }] : type === "checkbox" ? [{ value: "true", label: "Yes" }] : optionValues(component);
    const rows = options.map((option) => ({ label: option.label, count: picks.filter((pick) => String(pick) === String(option.value)).length }));
    const other = picks.filter((pick) => String(pick).startsWith(OTHER)).length;
    if (other) rows.push({ label: "Other", count: other });
    return <Bars rows={rows} total={given.length} />;
  }
  if (type === "nps") {
    const scores = given.map(Number);
    const promoters = scores.filter((score) => score >= 9).length;
    const critics = scores.filter((score) => score <= 6).length;
    const color = (n) => (n >= 9 ? "#0F9D75" : n >= 7 ? "#E0A100" : "#D6426B");
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-8">
          <Figure value={percent(promoters, scores.length) - percent(critics, scores.length)} label="Net Promoter Score" />
          <Figure value={`${percent(promoters, scores.length)}%`} label="Promoters (9 to 10)" />
          <Figure value={`${percent(critics, scores.length)}%`} label="Detractors (0 to 6)" />
        </div>
        <Columns rows={Array.from({ length: 11 }, (_, n) => ({ label: String(n), count: scores.filter((score) => score === n).length, color: color(n) }))} />
      </div>
    );
  }
  if (NUMBER_TYPES.includes(type)) {
    const numbers = given.map(Number).filter((number) => !Number.isNaN(number));
    const from = type === "rating" ? 1 : Number(component.min ?? 1);
    const to = Number(component.max ?? 5);
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-8">
          <Figure value={short(average(numbers))} label="Average" />
          <Figure value={short(Math.min(...numbers))} label="Lowest" />
          <Figure value={short(Math.max(...numbers))} label="Highest" />
          {["number", "calculated"].includes(type) && <Figure value={short(numbers.reduce((sum, item) => sum + item, 0))} label="Total" />}
        </div>
        {["rating", "scale"].includes(type) && to - from <= 10 && (
          <Columns rows={Array.from({ length: to - from + 1 }, (_, n) => ({ label: String(from + n), count: numbers.filter((number) => number === from + n).length }))} />
        )}
      </div>
    );
  }
  if (type === "matrix") {
    const columns = component.columns || [];
    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[24rem] text-[13px]">
          <thead><tr><td />{columns.map((column) => <th key={column.value} className="px-2 pb-2 text-center font-medium text-ink-muted">{column.label}</th>)}</tr></thead>
          <tbody>
            {(component.rows || []).map((row) => (
              <tr key={row.value}>
                <th className="py-1 pr-3 text-left font-medium text-ink">{row.label}</th>
                {columns.map((column) => {
                  const share = percent(given.filter((value) => value?.[row.value] === column.value).length, given.length);
                  return <td key={column.value} className="p-0.5"><div className="grid h-9 place-items-center rounded-lg tabular-nums" style={{ backgroundColor: `hsl(var(--brand-violet) / ${0.05 + (share / 100) * 0.85})`, color: share > 50 ? "#fff" : "hsl(var(--brand-ink))" }}>{share}%</div></td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (type === "ranking") {
    const options = optionValues(component);
    const rows = options
      .map((option) => ({ label: option.label, place: average(given.map((value) => (Array.isArray(value) ? value.indexOf(option.value) + 1 : 0)).filter(Boolean)) }))
      .sort((a, b) => (a.place || 99) - (b.place || 99));
    return <ol className="space-y-1.5">{rows.map((row, index) => <li key={row.label} className="flex items-center gap-3 rounded-xl bg-canvas px-3 py-2 text-[13px]"><span className="grid h-6 w-6 place-items-center rounded-full bg-brand-violet text-[12px] font-bold text-white">{index + 1}</span><span className="flex-1 text-ink">{row.label}</span><span className="text-ink-muted">average place {short(row.place)}</span></li>)}</ol>;
  }
  if (["file", "signature"].includes(type)) return <p className="text-[13px] text-ink-muted">Open a response to see each {type === "file" ? "file" : "signature"}.</p>;
  return (
    <ul className="max-h-56 space-y-1.5 overflow-y-auto">
      {given.slice(0, 50).map((value, index) => <li key={index} className="whitespace-pre-wrap break-words rounded-xl bg-canvas px-3 py-2 text-[13px] leading-relaxed text-ink">{formatAnswer(component, value)}</li>)}
    </ul>
  );
}

// The answers at a glance: when they came in, then one card per question drawn
// the way that question is best read.
export default function Summary({ columns, rows, scored }) {
  const days = useMemo(() => {
    const newest = new Date();
    const first = rows.length ? new Date(rows.at(-1).created_date) : newest;
    const span = Math.min(Math.max(Math.ceil((newest - first) / 86400000) + 1, 7), 60);
    return Array.from({ length: span }, (_, index) => {
      const date = new Date(newest.getFullYear(), newest.getMonth(), newest.getDate() - (span - 1 - index));
      return { day: date.toLocaleDateString("en-GB", { day: "numeric", month: "short" }), answers: rows.filter((row) => new Date(row.created_date).toDateString() === date.toDateString()).length };
    });
  }, [rows]);

  const seconds = rows.map((row) => row.meta.seconds).filter(Boolean).sort((a, b) => a - b);
  const typical = seconds[Math.floor(seconds.length / 2)];
  const week = rows.filter((row) => Date.now() - new Date(row.created_date) < 7 * 86400000).length;
  const filled = rows.length ? average(rows.map((row) => percent(columns.filter((column) => !isEmpty(row.data[column.key])).length, columns.length))) : 0;
  const scores = scored ? rows.filter((row) => row.meta.max > 0).map((row) => percent(row.meta.score, row.meta.max)) : [];

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-soft">
        <div className="mb-5 flex flex-wrap gap-x-12 gap-y-4">
          <Figure value={rows.length} label="Answers shown" />
          <Figure value={week} label="In the last 7 days" />
          <Figure value={`${Math.round(filled)}%`} label="Questions answered, on average" />
          {typical > 0 && <Figure value={typical < 60 ? `${typical}s` : `${Math.round(typical / 60)} min`} label="Typical time to finish" />}
          {scores.length > 0 && <Figure value={`${Math.round(average(scores))}%`} label="Average score" />}
        </div>
        <div className="h-44">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={days} margin={{ top: 6, right: 8, left: -26, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="hsl(var(--brand-line))" />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: "hsl(var(--brand-ink-muted))" }} tickLine={false} axisLine={false} minTickGap={28} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "hsl(var(--brand-ink-muted))" }} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--brand-line))", fontSize: 13, background: "hsl(var(--brand-surface))" }} />
              <Area type="monotone" dataKey="answers" name="Answers" stroke="hsl(var(--brand-violet))" strokeWidth={2} fill="hsl(var(--brand-violet) / 0.12)" isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {columns.map((column) => {
          const given = rows.map((row) => row.data[column.key]).filter((value) => !isEmpty(value));
          const type = typeOf(column);
          return (
            <section key={column.key} className="rounded-2xl border border-line bg-surface p-5 shadow-soft">
              <h3 className="flex items-start gap-2 text-[14.5px] font-bold leading-snug text-ink"><type.icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-violet" aria-hidden="true" />{column.label}</h3>
              <p className="mb-4 mt-0.5 pl-6 text-[12px] text-ink-muted">{given.length} of {rows.length} answered</p>
              {given.length ? <Chart component={column} given={given} /> : <p className="text-[13px] text-ink-muted">Nobody has answered this yet.</p>}
            </section>
          );
        })}
      </div>
    </div>
  );
}
