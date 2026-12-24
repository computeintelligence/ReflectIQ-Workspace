const DAY_MS = 24 * 60 * 60 * 1000;

const numberFormat = new Intl.NumberFormat("en-US");

// How many of these records changed inside the window — the only honest delta
// this page can compute from what it already loads.
function changedWithin(items, field, days) {
  const cutoff = Date.now() - days * DAY_MS;
  return items.filter((item) => {
    const time = new Date(item?.[field] ?? 0).getTime();
    return !Number.isNaN(time) && time >= cutoff;
  }).length;
}

function SparkGlyph({ variant }) {
  const base = {
    viewBox: "0 0 44 24",
    className: "h-6 w-11 shrink-0 text-ink-muted/40",
    fill: "none",
    "aria-hidden": "true",
  };

  if (variant === "bars") {
    return (
      <svg {...base}>
        <rect x="2" y="15" width="5" height="7" rx="1.5" fill="currentColor" />
        <rect x="12" y="10" width="5" height="12" rx="1.5" fill="currentColor" />
        <rect x="22" y="6" width="5" height="16" rx="1.5" fill="currentColor" />
        <rect x="32" y="12" width="5" height="10" rx="1.5" fill="currentColor" />
      </svg>
    );
  }

  if (variant === "wave") {
    return (
      <svg {...base}>
        <path
          d="M2 16 C8 4 14 4 20 12 C26 20 32 20 42 8"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg {...base}>
      <path
        d="M2 18 L12 12 L22 15 L32 7 L42 10"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DeltaPill({ tone, children }) {
  const styles =
    tone === "up"
      ? "bg-chart-4/10 text-chart-4"
      : tone === "down"
        ? "bg-destructive/10 text-destructive"
        : "bg-canvas text-ink-muted";
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${styles}`}>
      {children}
    </span>
  );
}

function ValueSkeleton({ width }) {
  return <span aria-hidden="true" className={`inline-block h-7 ${width} animate-pulse rounded-md bg-ink/10`} />;
}

function MetricCard({ label, value, glyph, pill }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5 shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[12px] font-medium text-ink-muted">{label}</p>
        {glyph}
      </div>
      <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1.5">
        <p className="text-[26px] font-bold leading-none tracking-tight text-ink">{value}</p>
        {pill}
      </div>
    </div>
  );
}

// Three honest numbers about the library: books, chapters and words.
export default function MetricCards({ stats, error, onRetry }) {
  const loading = stats === null && !error;

  const booksPill = () => {
    if (!stats) return null;
    const recent = changedWithin(stats.bookItems, "updated_date", 30);
    return recent > 0 ? (
      <DeltaPill tone="up">{`+${recent} in last 30 days`}</DeltaPill>
    ) : (
      <DeltaPill tone="neutral">All time</DeltaPill>
    );
  };

  const chaptersPill = () => {
    if (!stats) return null;
    const recent = changedWithin(stats.chapterItems, "created_date", 30);
    return recent > 0 ? (
      <DeltaPill tone="up">{`+${recent} in last 30 days`}</DeltaPill>
    ) : (
      <DeltaPill tone="neutral">All time</DeltaPill>
    );
  };

  return (
    <section aria-label="Your library at a glance" className="space-y-2">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard
          label="Total Books"
          glyph={<SparkGlyph variant="line" />}
          value={loading ? <ValueSkeleton width="w-16" /> : stats ? numberFormat.format(stats.books) : "—"}
          pill={booksPill()}
        />
        <MetricCard
          label="Chapters"
          glyph={<SparkGlyph variant="bars" />}
          value={loading ? <ValueSkeleton width="w-16" /> : stats ? numberFormat.format(stats.chapters) : "—"}
          pill={chaptersPill()}
        />
        <MetricCard
          label="Words written"
          glyph={<SparkGlyph variant="wave" />}
          value={loading ? <ValueSkeleton width="w-20" /> : stats ? numberFormat.format(stats.words) : "—"}
          pill={stats ? <DeltaPill tone="neutral">All time</DeltaPill> : null}
        />
      </div>

      {error && (
        <p role="alert" className="flex flex-wrap items-center gap-2 text-[12px] text-ink-muted">
          We couldn&apos;t load your writing stats.
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="font-semibold text-primary underline-offset-2 hover:underline"
            >
              Try again
            </button>
          )}
        </p>
      )}
    </section>
  );
}
