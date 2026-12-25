import { Link } from "@tanstack/react-router";
import { relativeTime } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import StorageCard from "@/components/home/StorageCard";

const BAR_WIDTHS = [100, 82, 64, 46];

// The right column: the four most recent notifications as activity rows, then
// the gradient storage card the template puts under its list.
export default function ActivityList({ items, error, onRetry }) {
  return (
    <div className="space-y-4">
      <section
        aria-labelledby="recent-activity-heading"
        className="rounded-3xl border border-line bg-surface p-5 shadow-soft"
      >
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="recent-activity-heading" className="font-display text-lg font-bold text-ink">
            Recent activity
          </h2>
          <Link
            to="/notifications"
            className="shrink-0 text-[11px] font-semibold text-brand-violet hover:underline"
          >
            View all
          </Link>
        </div>

        {error ? (
          <p role="alert" className="mt-4 text-[12px] leading-relaxed text-ink-muted">
            {error}
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="ml-1 font-semibold text-primary underline-offset-2 hover:underline"
              >
                Try again
              </button>
            )}
          </p>
        ) : items === null ? (
          <div role="status" aria-live="polite" className="mt-4 space-y-3.5">
            <span className="sr-only">Loading your activity</span>
            {BAR_WIDTHS.map((_, index) => (
              <Skeleton key={index} className="h-11 w-full rounded-lg" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="mt-4 text-[12px] leading-relaxed text-ink-muted">
            No activity yet. Creating a document or saving a file leaves a note here.
          </p>
        ) : (
          <ul className="mt-4 space-y-3.5">
            {items.slice(0, 4).map((item, index) => (
              <li key={item.id}>
                <p className="truncate text-[13px] font-semibold text-ink">
                  {item.title || item.message || "Workspace update"}
                </p>
                <p className="mt-0.5 text-[11px] text-ink-muted">{relativeTime(item.created_date).toLowerCase()}</p>
                <span aria-hidden="true" className="mt-2 block h-1 overflow-hidden rounded-full bg-canvas">
                  <span
                    className="block h-full rounded-full bg-chart-2/60"
                    style={{ width: `${BAR_WIDTHS[index] ?? 40}%` }}
                  />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <StorageCard />
    </div>
  );
}
