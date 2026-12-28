import { Link } from "@tanstack/react-router";
import { Bell, ChevronDown, LayoutGrid, Moon, RefreshCw, Search, Sun } from "lucide-react";
import AppsPopover from "@/components/shell/AppsPopover";
import { useShell } from "@/components/shell/ShellContext";
import ReflectIQButton from "@/components/reflectiq/ReflectIQButton";
import { useTheme } from "@/components/ThemeProvider";
import UserAvatar from "@/components/UserAvatar";
import { useWorkspace } from "@/hooks/useWorkspace";
import { useAuth } from "@/lib/AuthContext";

// The bar above every page: where you are, a way to search the workspace, and
// the few things that apply everywhere.
export default function ShellTopbar({ page, pathname, onRefresh }) {
  const { user } = useAuth();
  const { displayName, logoUrl } = useWorkspace();
  const { openSearch } = useShell();
  const { theme, setTheme } = useTheme();
  const Icon = page?.icon || LayoutGrid;
  const dark = theme === "dark";

  return (
    <header className="grid h-[72px] shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 px-5 lg:px-7">
      <AppsPopover pathname={pathname}>
        <button type="button" className="flex min-w-0 items-center gap-2 justify-self-start rounded-full py-1.5 pr-2 text-[13.5px] text-ink">
          <Icon className="h-[17px] w-[17px] shrink-0 text-ink-muted" strokeWidth={1.7} aria-hidden="true" />
          <span className="truncate">{page?.label || "Workspace"}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
        </button>
      </AppsPopover>

      <button type="button" onClick={openSearch} className="flex h-10 w-10 items-center gap-2 rounded-full bg-surface px-3 text-[13px] text-ink-muted ring-1 ring-line/70 transition-colors hover:text-ink lg:w-[260px]">
        <Search className="h-4 w-4 shrink-0" strokeWidth={1.7} aria-hidden="true" />
        <span className="sr-only lg:not-sr-only lg:flex-1 lg:text-left">Search your workspace</span>
        <kbd className="hidden font-sans text-[11px] lg:inline">Ctrl K</kbd>
      </button>

      <div className="flex items-center gap-2 justify-self-end">
        <button type="button" onClick={onRefresh} aria-label="Refresh this page" title="Refresh" className="round-button hidden h-9 w-9 lg:grid"><RefreshCw className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" /></button>
        <button type="button" onClick={() => setTheme(dark ? "light" : "dark")} aria-label={dark ? "Use the light theme" : "Use the dark theme"} title={dark ? "Light theme" : "Dark theme"} className="round-button h-9 w-9">
          {dark ? <Sun className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" /> : <Moon className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />}
        </button>
        <Link to="/notifications" aria-label="Notifications" title="Notifications" className="round-button h-9 w-9"><Bell className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" /></Link>
        <Link to="/profile" aria-label="Your profile" title="Your profile"><UserAvatar user={user} name={displayName} logoUrl={logoUrl} size="sm" /></Link>
        <ReflectIQButton />
      </div>
    </header>
  );
}
