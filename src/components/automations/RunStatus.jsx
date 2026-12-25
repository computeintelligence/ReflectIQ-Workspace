import { Ban, CheckCircle2, CircleDashed, Clock, Loader2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const STATUS = {
  queued: { label: "Queued", icon: CircleDashed, tone: "text-ink-muted" },
  running: { label: "Running", icon: Loader2, tone: "text-primary", spin: true },
  waiting: { label: "Waiting", icon: Clock, tone: "text-amber-600" },
  succeeded: { label: "Succeeded", icon: CheckCircle2, tone: "text-emerald-600" },
  failed: { label: "Failed", icon: XCircle, tone: "text-destructive" },
  cancelled: { label: "Stopped", icon: Ban, tone: "text-ink-muted" },
};

export default function RunStatus({ status, iconOnly = false, className }) {
  const { label, icon: Icon, tone, spin } = STATUS[status] || STATUS.queued;
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold", tone, className)} title={iconOnly ? label : undefined}>
      <Icon className={cn("h-4 w-4", spin && "animate-spin")} aria-hidden="true" />
      <span className={iconOnly ? "sr-only" : undefined}>{label}</span>
    </span>
  );
}
