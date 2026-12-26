import StepIcon from "@/components/automations/StepIcon";
import { cn } from "@/lib/utils";

// The steps of a workflow at a glance, each overlapping the one before it.
export default function KindChain({ kinds, max = 4, className }) {
  const shown = kinds.slice(0, max);
  return (
    <span className={cn("flex items-center", className)} aria-hidden="true">
      {shown.map((kind, index) => (
        <span key={`${kind}-${index}`} className="-ml-1.5 rounded-full bg-surface ring-2 ring-surface first:ml-0">
          <StepIcon kind={kind} className="h-8 w-8 rounded-full" />
        </span>
      ))}
      {kinds.length > shown.length && <span className="pl-1.5 text-xs text-ink-muted">+{kinds.length - shown.length}</span>}
    </span>
  );
}
