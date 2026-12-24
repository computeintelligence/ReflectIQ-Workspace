import { formatBytes } from "@/lib/format";

const numberFormat = new Intl.NumberFormat("en-US");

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

  if (variant === "stack") {
    return (
      <svg {...base}>
        <rect x="6" y="3" width="32" height="6" rx="2" fill="currentColor" opacity="0.45" />
        <rect x="9" y="10" width="26" height="6" rx="2" fill="currentColor" opacity="0.7" />
        <rect x="12" y="17" width="20" height="6" rx="2" fill="currentColor" />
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

// Three honest numbers about the workspace: documents, every saved file, and
// the bytes the uploaded files take up.
export default function MetricCards({ stats, error, onRetry }) {
  const loading = stats === null && !error;

  const recentPill = (count) =>
    count > 0 ? (
      <DeltaPill tone="up">{`+${numberFormat.format(count)} in last 30 days`}</DeltaPill>
    ) : (
      <DeltaPill tone="neutral">All time</DeltaPill>
    );

  const storageValue = () => {
    if (!stats) return "—";
    if (stats.storageBytes > 0) return formatBytes(stats.storageBytes);
    const count = stats.assetCount || 0;
    return `${numberFormat.format(count)} ${count === 1 ? "file" : "files"}`;
  };

  return (
    <section aria-label="Your workspace at a glance" className="space-y-2">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard
          label="Documents"
          glyph={<SparkGlyph variant="line" />}
          value={loading ? <ValueSkeleton width="w-16" /> : stats ? numberFormat.format(stats.documents) : "—"}
          pill={stats ? recentPill(stats.documentsRecent) : null}
        />
        <MetricCard
          label="Files saved"
          glyph={<SparkGlyph variant="bars" />}
          value={loading ? <ValueSkeleton width="w-16" /> : stats ? numberFormat.format(stats.files) : "—"}
          pill={stats ? recentPill(stats.filesRecent) : null}
        />
        <MetricCard
          label="Storage used"
          glyph={<SparkGlyph variant="stack" />}
          value={loading ? <ValueSkeleton width="w-20" /> : storageValue()}
          pill={stats ? <DeltaPill tone="neutral">All time</DeltaPill> : null}
        />
      </div>

      {error && (
        <p role="alert" className="flex flex-wrap items-center gap-2 text-[12px] text-ink-muted">
          We couldn&apos;t load your workspace stats.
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
