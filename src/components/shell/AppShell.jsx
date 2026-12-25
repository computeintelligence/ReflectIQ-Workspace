import { useState } from "react";
import { Link, useLocation, useRouter } from "@tanstack/react-router";
import { Bell, Menu } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import UserAvatar from "@/components/UserAvatar";
import NavList, { MOBILE_NAV_ITEMS, isActivePath, pageTitleFor } from "@/components/shell/navItems";
import ShellSidebar from "@/components/shell/ShellSidebar";
import ShellTopbar from "@/components/shell/ShellTopbar";
import GlobalSearch from "@/components/shell/GlobalSearch";
import ReflectIQButton from "@/components/reflectiq/ReflectIQButton";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";

// The studio editors and the meeting room take over the window: their own bars
// replace this shell, so the whole screen belongs to what is being worked on.
const FULL_WINDOW_PATH = /^\/(sheets|slides|forms|meet)\/[^/]+\/?$/;

export default function AppShell({ children }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const router = useRouter();
  const [navOpen, setNavOpen] = useState(false);

  if (FULL_WINDOW_PATH.test(pathname)) {
    return <div className="min-h-[100svh] bg-canvas print:bg-white">{children}</div>;
  }

  return (
    <div className="relative min-h-[100svh] bg-canvas">
      {/* The desk the workspace panel sits on. */}
      <div aria-hidden="true" className="shell-backdrop pointer-events-none fixed inset-0 hidden md:block print:hidden" />

      <div className="relative z-10">
        <header className="pt-safe sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur print:hidden md:hidden">
          <div className="flex h-14 items-center gap-2 px-3">
            <button
              type="button"
              onClick={() => setNavOpen(true)}
              aria-label="Open navigation"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-muted hover:text-ink"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <Link to="/home" aria-label="ReflectIQ Workspace home" className="flex shrink-0 items-center gap-2">
              <BrandLogo size={26} />
            </Link>

            <div className="mx-auto w-full max-w-md px-1">
              <GlobalSearch />
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <ReflectIQButton />
              <Link
                to="/notifications"
                aria-label="Notifications"
                className="hidden h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-muted hover:text-ink sm:flex"
              >
                <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
              </Link>
              <Link to="/profile" aria-label="Your profile" className="flex h-9 w-9 items-center justify-center rounded-full">
                <UserAvatar user={user} size="sm" />
              </Link>
            </div>
          </div>
        </header>

        {/* The workspace panel: one rounded sheet floating on the deep blue desk. */}
        <div className="md:flex md:h-[calc(100svh-1.5rem)] md:overflow-hidden md:rounded-[28px] md:border md:border-white/20 md:bg-surface md:shadow-[0_30px_80px_-40px_rgba(4,14,45,0.7)] md:m-6">
          <ShellSidebar pathname={pathname} />

          <div className="flex min-w-0 flex-1 flex-col">
            <div className="hidden md:block print:hidden">
              <ShellTopbar title={pageTitleFor(pathname)} onRefresh={() => router.invalidate()} />
            </div>

            <main className="min-w-0 flex-1 bg-canvas px-4 pb-28 pt-4 print:px-0 sm:px-6 md:overflow-y-auto md:pb-8 md:pt-5 xl:px-7">
              <div className="mx-auto w-full max-w-[1180px]">{children}</div>
            </main>
          </div>
        </div>

        <Sheet open={navOpen} onOpenChange={setNavOpen}>
          <SheetContent side="left" className="w-[86%] max-w-[320px] overflow-y-auto border-line bg-surface p-0">
            <div className="flex h-14 items-center border-b border-line px-4">
              <SheetTitle className="sr-only">Workspace navigation</SheetTitle>
              <BrandLogo size={26} />
            </div>
            <NavList pathname={pathname} onNavigate={() => setNavOpen(false)} />
          </SheetContent>
        </Sheet>

        <nav
          aria-label="Quick navigation"
          className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur print:hidden md:hidden"
        >
          <ul className="grid grid-cols-5">
            {MOBILE_NAV_ITEMS.map(({ to, label, icon: Icon }) => {
              const active = isActivePath(pathname, to);
              return (
                <li key={to} className="min-w-0">
                  <Link
                    to={to}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-[56px] min-w-0 flex-col items-center justify-center gap-1 px-1 pt-1.5 text-[10px] font-medium transition-colors",
                      active ? "text-primary" : "text-ink-muted"
                    )}
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className="max-w-full truncate">{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}