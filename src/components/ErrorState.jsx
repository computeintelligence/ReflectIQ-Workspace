import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorState({
  title = "Something went wrong",
  message = "We couldn't load this. Please try again.",
  onRetry,
  retryLabel = "Try again",
}) {
  return (
    <div
      role="alert"
      className="rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-destructive/25 sm:p-6"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-destructive/10">
          <AlertTriangle className="h-4 w-4 text-destructive" strokeWidth={1.6} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[15px] font-medium text-ink">{title}</p>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">{message}</p>
          {onRetry && (
            <Button
              variant="outline"
              onClick={onRetry}
              className="mt-3 h-11 rounded-full border-line bg-surface px-4 text-sm font-medium"
            >
              {retryLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}