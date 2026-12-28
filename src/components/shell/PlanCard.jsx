import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { useAccount } from "@/hooks/useAccount";
import { formatStorage } from "@/lib/billing";
import { cn } from "@/lib/utils";

// The plan and the storage it is using, in the foot of the open menu: the number a
// person checks most, with the way to a bigger plan beside it.
export default function PlanCard({ onNavigate }) {
  const { plan, storageBytes, storageLimit, storagePercent, loading } = useAccount();

  if (loading) {
    return <div aria-hidden="true" className="mx-1 h-[74px] animate-pulse rounded-2xl bg-muted/60" />;
  }

  return (
    <div className="mx-1 rounded-2xl border border-line/70 bg-white/70 p-2.5 dark:bg-white/5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink-muted">{plan.name} plan</p>
        <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-ink">
          {plan.price ? `$${plan.price}` : "Free"}
        </span>
      </div>

      <div className="mt-1.5 flex items-baseline justify-between gap-2">
        <p className="text-[11.5px] text-ink-muted">Storage</p>
        <p className="text-[11px] tabular-nums text-ink">
          {formatStorage(storageBytes)} / {plan.storageGb} GB
        </p>
      </div>
      <div
        role="progressbar"
        aria-label="Storage used"
        aria-valuenow={Math.round(storagePercent)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn("h-full rounded-full", storagePercent >= 90 && "bg-destructive")}
          style={{
            width: `${Math.max(storagePercent, storageBytes > 0 ? 2 : 0)}%`,
            backgroundImage:
              storagePercent >= 90 ? undefined : "linear-gradient(90deg, hsl(var(--brand-violet)) 0%, hsl(var(--brand-button-end)) 100%)",
          }}
        />
      </div>

      <Link
        to="/billing"
        onClick={onNavigate}
        className="mt-2 flex h-7 items-center justify-center gap-1 rounded-full bg-ink text-[11.5px] font-medium text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-ink"
      >
        {plan.id === "free" ? "Upgrade" : "Manage plan"}
        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
      </Link>
    </div>
  );
}
