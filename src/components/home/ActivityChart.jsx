import { useId, useMemo } from "react";

const MONTH_COUNT = 8;
const VIEW_W = 720;
const VIEW_H = 240;
const PAD = { top: 16, right: 18, bottom: 32, left: 36 };
const PLOT_W = VIEW_W - PAD.left - PAD.right;
const PLOT_H = VIEW_H - PAD.top - PAD.bottom;
const EMPTY = [];

// The last eight calendar months, oldest first, keyed the same way the records
// are bucketed below.
function emptyBuckets() {
  const now = new Date();
  const buckets = [];
  for (let back = MONTH_COUNT - 1; back >= 0; back -= 1) {
    const first = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back, 1));
    buckets.push({
      key: `${first.getUTCFullYear()}-${first.getUTCMonth()}`,
      label: first.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
      books: 0,
      chapters: 0,
    });
  }
  return buckets;
}

function tally(buckets, items, dateField, countField) {
  const index = new Map(buckets.map((bucket, position) => [bucket.key, position]));
  for (const item of items) {
    const iso = item?.[dateField];
    if (!iso) continue;
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) continue;
    const position = index.get(`${date.getUTCFullYear()}-${date.getUTCMonth()}`);
    if (position === undefined) continue;
    buckets[position][countField] += 1;
  }
}

// Smooth curve through the points: cubic segments with horizontal tangents at
// each sample, which reads as the soft line the dashboard template uses.
function smoothPath(points) {
  if (points.length === 0) return "";
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i += 1) {
    const previous = points[i - 1];
    const current = points[i];
    const midX = (previous.x + current.x) / 2;
    d += ` C ${midX} ${previous.y} ${midX} ${current.y} ${current.x} ${current.y}`;
  }
  return d;
}

function areaPath(points, baseline) {
  if (points.length === 0) return "";
  const first = points[0];
  const last = points[points.length - 1];
  return `${smoothPath(points)} L ${last.x} ${baseline} L ${first.x} ${baseline} Z`;
}

function LegendDot({ tone }) {
  return <span aria-hidden="true" className={`h-2 w-2 rounded-full ${tone}`} />;
}

// Writing activity over the last eight months, drawn inline so it inherits the
// app's chart tokens (blue + violet) and keeps working in dark mode.
export default function ActivityChart({ books = EMPTY, chapters = EMPTY }) {
  const gradientId = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  const { buckets, step, maxValue } = useMemo(() => {
    const rows = emptyBuckets();
    tally(rows, books, "updated_date", "books");
    tally(rows, chapters, "created_date", "chapters");
    const peak = Math.max(1, ...rows.map((row) => Math.max(row.books, row.chapters)));
    const tickStep = Math.max(1, Math.ceil(peak / 4));
    return { buckets: rows, step: tickStep, maxValue: tickStep * 4 };
  }, [books, chapters]);

  const xFor = (position) =>
    buckets.length > 1 ? PAD.left + (position / (buckets.length - 1)) * PLOT_W : PAD.left + PLOT_W / 2;
  const yFor = (value) => PAD.top + (1 - value / maxValue) * PLOT_H;
  const baseline = PAD.top + PLOT_H;

  const bookPoints = buckets.map((row, position) => ({ x: xFor(position), y: yFor(row.books) }));
  const chapterPoints = buckets.map((row, position) => ({ x: xFor(position), y: yFor(row.chapters) }));

  const latest = buckets[buckets.length - 1];
  const latestX = xFor(buckets.length - 1);
  const latestBookY = yFor(latest.books);
  const latestChapterY = yFor(latest.chapters);
  const anchorY = Math.min(latestBookY, latestChapterY);
  const tooltipLeft = (latestX / VIEW_W) * 100;
  const tooltipTop = (anchorY / VIEW_H) * 100;

  const ticks = Array.from({ length: 5 }, (_, index) => index * step);

  return (
    <section aria-labelledby="activity-chart-heading" className="rounded-2xl border border-line bg-surface p-5 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="activity-chart-heading" className="text-[15px] font-bold text-ink">
            Writing activity
          </h2>
          <p className="mt-0.5 text-[12px] text-ink-muted">Books updated and chapters created over the last 8 months</p>
        </div>
        <ul className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-ink-muted">
          <li className="flex items-center gap-1.5">
            <LegendDot tone="bg-chart-1" />
            Books updated
          </li>
          <li className="flex items-center gap-1.5">
            <LegendDot tone="bg-chart-2" />
            Chapters created
          </li>
        </ul>
      </div>

      <div className="relative mt-4">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="h-auto w-full"
          role="img"
          aria-label={`Writing activity for the last eight months. ${latest.label}: ${latest.books} ${
            latest.books === 1 ? "book" : "books"
          } updated, ${latest.chapters} ${latest.chapters === 1 ? "chapter" : "chapters"} created.`}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--chart-1))" stopOpacity="0.22" />
              <stop offset="100%" stopColor="hsl(var(--chart-1))" stopOpacity="0" />
            </linearGradient>
          </defs>

          {ticks.map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line
                  x1={PAD.left}
                  x2={PAD.left + PLOT_W}
                  y1={y}
                  y2={y}
                  className="stroke-line"
                  strokeWidth="1"
                  strokeDasharray={tick === 0 ? undefined : "3 5"}
                />
                <text x={PAD.left - 10} y={y + 4} textAnchor="end" className="fill-ink-muted" fontSize="11">
                  {tick}
                </text>
              </g>
            );
          })}

          <path d={areaPath(bookPoints, baseline)} fill={`url(#${gradientId})`} />
          <path
            d={smoothPath(bookPoints)}
            className="stroke-chart-1"
            strokeWidth="2.5"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={smoothPath(chapterPoints)}
            className="stroke-chart-2"
            strokeWidth="2.5"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          <line
            x1={latestX}
            x2={latestX}
            y1={PAD.top}
            y2={baseline}
            className="stroke-line"
            strokeWidth="1"
            strokeDasharray="3 5"
          />

          <circle cx={latestX} cy={latestChapterY} r="3.5" className="fill-chart-2" />
          <circle cx={latestX} cy={latestBookY} r="5" className="fill-surface stroke-chart-1" strokeWidth="3" />

          {buckets.map((row, position) => (
            <text
              key={row.key}
              x={xFor(position)}
              y={VIEW_H - 10}
              textAnchor="middle"
              className="fill-ink-muted"
              fontSize="11"
            >
              {row.label}
            </text>
          ))}
        </svg>

        <div
          className="pointer-events-none absolute z-10 -translate-x-[92%] -translate-y-[118%] rounded-lg border border-line bg-surface px-2.5 py-2 shadow-lift"
          style={{ left: `${tooltipLeft}%`, top: `${tooltipTop}%` }}
        >
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">{latest.label}</p>
          <p className="mt-1 flex items-center gap-1.5 whitespace-nowrap text-[11px] font-semibold text-ink">
            <LegendDot tone="bg-chart-1" />
            Books updated {latest.books}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-[11px] font-semibold text-ink">
            <LegendDot tone="bg-chart-2" />
            Chapters created {latest.chapters}
          </p>
        </div>
      </div>
    </section>
  );
}
