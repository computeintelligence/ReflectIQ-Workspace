import { useAccount } from "@/hooks/useAccount";
import { cn } from "@/lib/utils";

// How much of the plan's AI allowance is left. It sits under the message box, so
// the person can see what remains before a request rather than after one runs out.
export default function CreditsMeter({ className }) {
  const { creditsUsed, creditsTotal, loading } = useAccount();
  if (loading || !creditsTotal) return null;

  const left = Math.max(0, creditsTotal - creditsUsed);
  const percent = Math.max(0, Math.min(100, Math.round((left / creditsTotal) * 100)));
  const label = `${left} of ${creditsTotal} AI credits left`;

  return (
    <span className={cn("flex min-w-0 items-center gap-1.5", className)} title={label}>
      <span
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={creditsTotal}
        aria-valuenow={left}
        className="h-1.5 w-10 shrink-0 overflow-hidden rounded-full bg-line/80 sm:w-16"
      >
        <span className="block h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${percent}%` }} />
      </span>
      <span className="truncate text-[11px] leading-none text-ink-muted">
        <span className="font-semibold text-ink">{left}</span> credits left
      </span>
    </span>
  );
}
