import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { greeting } from "@/lib/books";
import { Button } from "@/components/ui/button";

// The greeting block at the top of the workspace: a time-of-day hello with the
// author's first name, one muted line of context, and the two ways forward.
function displayName(user) {
  const full = user?.full_name?.trim();
  if (full) return full.split(/\s+/)[0];
  const fromEmail = user?.email?.split("@")[0]?.trim();
  return fromEmail || "there";
}

export default function HomeHeader({ user }) {
  return (
    <section aria-labelledby="home-greeting" className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 id="home-greeting" className="text-[22px] font-bold leading-tight tracking-tight text-ink sm:text-[26px]">
          {greeting()}, {displayName(user)}
        </h1>
        <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
          Here is where your writing stands today — pick a book up, or start a new one.
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Button
          asChild
          variant="outline"
          className="h-9 rounded-lg border-line bg-surface px-3.5 text-[12px] font-semibold text-ink hover:bg-canvas"
        >
          <Link to="/books">Manage Library</Link>
        </Button>
        <Button
          asChild
          className="h-9 rounded-lg bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground hover:bg-primary/90"
        >
          <Link to="/create">
            <Plus className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
            New book
          </Link>
        </Button>
      </div>
    </section>
  );
}
