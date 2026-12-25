import { Loader2, SpellCheck } from "lucide-react";
import { cn } from "@/lib/utils";

// The on/off switch for the proofreading bot, plus the count of what it found.
// Clicking the count opens the list of fixes; the switch itself only turns the
// bot on or off, so nothing is ever changed by switching it.
export default function ProofreadButton({ enabled, onToggle, count = 0, checking = false, onOpen }) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={enabled}
        title={enabled ? "Proofreading is on — click to stop checking" : "Check this file as you write"}
        className={cn(
          "flex h-7 items-center gap-1.5 rounded-md px-2 text-[11px] font-semibold transition-colors",
          enabled
            ? "bg-brand-violet/10 text-brand-violet"
            : "text-ink-muted hover:bg-muted hover:text-ink"
        )}
      >
        <SpellCheck className="h-3.5 w-3.5" aria-hidden="true" />
        Proofread
        <span className="text-[10px] font-medium opacity-80">{enabled ? "on" : "off"}</span>
      </button>

      {enabled && (checking || count > 0) && (
        <button
          type="button"
          onClick={onOpen}
          aria-label={checking ? "Checking for errors" : `Review ${count} suggestion${count === 1 ? "" : "s"}`}
          className={cn(
            "flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[10px] font-bold transition-colors",
            checking
              ? "bg-muted text-ink-muted"
              : "bg-destructive/10 text-destructive hover:bg-destructive/20"
          )}
        >
          {checking ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : count}
        </button>
      )}
    </div>
  );
}