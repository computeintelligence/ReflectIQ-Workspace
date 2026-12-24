import { Link } from "@tanstack/react-router";
import RecentFiles from "@/components/home/RecentFiles";
import StorageCard from "@/components/home/StorageCard";

// The right column: recent files as activity rows, then the gradient storage
// card the template puts under its list.
export default function ActivityList({ assets, error, unread }) {
  return (
    <div className="space-y-4">
      <section aria-labelledby="activity-heading" className="rounded-2xl border border-line bg-surface p-5 shadow-soft">
        <div className="flex items-center justify-between gap-2">
          <h2 id="activity-heading" className="text-[15px] font-bold text-ink">
            Recent activity
          </h2>
          {unread > 0 && (
            <Link
              to="/notifications"
              className="rounded-full bg-chart-1/10 px-2 py-0.5 text-[11px] font-semibold text-chart-1 hover:bg-chart-1/15"
            >
              {unread} unread
            </Link>
          )}
        </div>

        <RecentFiles assets={assets} error={error} />
      </section>

      <StorageCard />
    </div>
  );
}
