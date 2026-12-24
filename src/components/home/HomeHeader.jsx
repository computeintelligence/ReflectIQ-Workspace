import { Link } from "@tanstack/react-router";
import { Loader2, Plus } from "lucide-react";
import { firstName, greeting } from "@/lib/format";

// The greeting block at the top of the dashboard: a time-of-day hello with the
// visitor's first name, one muted line about the workspace, and the two ways
// forward — storage, or a fresh document.
export default function HomeHeader({ user, onCreateDocument, creating = false }) {
  return (
    <section
      aria-labelledby="home-greeting"
      className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"
    >
      <div className="min-w-0">
        <h1 id="home-greeting" className="text-[22px] font-bold leading-tight tracking-tight text-ink sm:text-[26px]">
          {greeting()}, {firstName(user)}
        </h1>
        <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
          Here is what is moving across your workspace today.
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Link
          to="/storage"
          className="inline-flex h-9 items-center justify-center rounded-lg border border-line bg-surface px-3.5 text-[12px] font-semibold text-ink transition-colors hover:bg-canvas"
        >
          Open Storage
        </Link>
        <button
          type="button"
          onClick={onCreateDocument}
          disabled={creating}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-70"
        >
          {creating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {creating ? "Creating…" : "New document"}
        </button>
      </div>
    </section>
  );
}
