import { Link } from "@tanstack/react-router";
import { Bell, CalendarDays, ChevronRight, LayoutGrid, RefreshCw } from "lucide-react";
import GlobalSearch from "@/components/shell/GlobalSearch";
import ReflectIQButton from "@/components/reflectiq/ReflectIQButton";

const today = () =>
  new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

// The bar above every page: where you are, a way to search the workspace, and
// the few things that apply everywhere.
export default function ShellTopbar({ title, onRefresh }) {
  return (
    <header className="flex h-[60px] shrink-0 items-center gap-2 border-b border-line bg-surface px-3 sm:px-4 xl:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-violet/10 text-brand-violet">
          <LayoutGrid className="h-4 w-4" aria-hidden="true" />
        </span>
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-muted/60" aria-hidden="true" />
        <span className="truncate text-[13px] font-semibold text-ink">{title}</span>
      </div>

      <div className="ml-auto hidden w-full max-w-[260px] lg:block">
        <GlobalSearch />
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1.5 lg:ml-2">
        <ReflectIQButton />
        <Link
          to="/notifications"
          aria-label="Notifications"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
        >
          <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
        </Link>
        <span className="hidden items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-[12px] font-medium text-ink-muted xl:flex">
          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
          {today()}
        </span>
        <button
          type="button"
          onClick={onRefresh}
          aria-label="Refresh this page"
          title="Refresh"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}