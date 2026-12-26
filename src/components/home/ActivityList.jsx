import { Link } from "@tanstack/react-router";
import { relativeTime } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import StorageCard from "@/components/home/StorageCard";

const BAR_WIDTHS = [100, 82, 64, 46];

// The right column: the four most recent notifications as activity rows, then
// the softly lit storage card the template puts under its list.
export default function ActivityList({ items, error, onRetry }) {
  return (
    <div className="space-y-4">
      <section
        aria-labelledby="recent-activity-heading"
        className="rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60"
      >
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="recent-activity-heading" className="font-display text-[17px] font-medium tracking-tight text-ink">
            Recent activity
          </h2>
          <Link
            to="/notifications"
            className="shrink-0 text-[11px] font-medium text-ink underline-offset-4 hover:underline"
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
                className="ml-1 font-medium text-primary underline-offset-2 hover:underline"
              >
                Try again
              </button>
            )}
          </p>
        ) : items === null ? (
          <div role="status" aria-live="polite" className="mt-4 space-y-3.5">
            <span className="sr-only">Loading your activity</span>
            {BAR_WIDTHS.map((_, index) => (
              <Skeleton key={index} className="h-11 w-full rounded-2xl" />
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
                <p className="truncate text-[13px] font-medium text-ink">
                  {item.title || item.message || "Workspace update"}
                </p>
                <p className="mt-0.5 text-[11px] text-ink-muted">{relativeTime(item.created_date).toLowerCase()}</p>
                <span aria-hidden="true" className="mt-2 block h-1 overflow-hidden rounded-full bg-canvas">
                  <span
                    className="block h-full rounded-full bg-brand-violet/35"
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
