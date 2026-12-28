import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useRouter } from "@tanstack/react-router";
import { Menu, Search } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import UserAvatar from "@/components/UserAvatar";
import MenuOpen from "@/components/shell/MenuOpen";
import MenuRail from "@/components/shell/MenuRail";
import { MOBILE_NAV_ITEMS, isActivePath, pageFor } from "@/components/shell/nav";
import SearchDialog from "@/components/shell/SearchDialog";
import { ShellContext } from "@/components/shell/ShellContext";
import ShellTopbar from "@/components/shell/ShellTopbar";
import ChatHistory from "@/components/reflectiq/ChatHistory";
import ReflectIQButton from "@/components/reflectiq/ReflectIQButton";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useAccount } from "@/hooks/useAccount";
import { useWorkspace } from "@/hooks/useWorkspace";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";

// The studio editors and the meeting room take over the window: their own bars
// replace this shell, so the whole screen belongs to what is being worked on.
const FULL_WINDOW_PATH = /^\/(sheets|slides|forms|meet)\/[^/]+\/?$/;
// These fill the page edge to edge and scroll inside themselves, under a bar of
// their own.
const FLUSH_PATH = /^\/(reflectiq|email|calendar)\/?$/;
const MENU_KEY = "reflectiq.menu";

function savedMenu() {
  try {
    return localStorage.getItem(MENU_KEY) === "open";
  } catch {
    return false;
  }
}

export default function AppShell({ children }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const router = useRouter();
  const navigate = useNavigate();
  const [drawer, setDrawer] = useState(false);
  const [menuOpen, setMenuOpen] = useState(savedMenu);
  const [searching, setSearching] = useState(false);
  const [recent, setRecent] = useState(false);
  const { needsOnboarding } = useAccount();
  const { workspace, displayName, logoUrl } = useWorkspace();
  const actions = useMemo(() => ({ openSearch: () => setSearching(true), openRecent: () => setRecent(true) }), []);

  // A new account finishes its setup before it lands anywhere in the workspace.
  useEffect(() => {
    if (needsOnboarding) navigate({ to: "/onboarding", replace: true });
  }, [needsOnboarding, navigate]);

  const fullWindow = FULL_WINDOW_PATH.test(pathname);
  const flush = FLUSH_PATH.test(pathname);

  useEffect(() => {
    if (fullWindow) return undefined;
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearching(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullWindow]);

  const setMenu = (open) => {
    setMenuOpen(open);
    try {
      localStorage.setItem(MENU_KEY, open ? "open" : "rail");
    } catch {
      // The menu still changes until the page is closed.
    }
  };

  if (fullWindow) {
    return <div className="min-h-[100svh] bg-canvas print:bg-white">{children}</div>;
  }

  return (
    <ShellContext.Provider value={actions}>
      <div aria-hidden="true" className="shell-backdrop pointer-events-none fixed inset-0 hidden md:block print:hidden" />

      <div className={cn("relative z-10 flex min-h-[100svh] flex-col md:block md:min-h-0 md:p-5 print:block print:p-0", flush && "h-[100svh]")}>
        <header className="pt-safe sticky top-0 z-40 shrink-0 bg-surface/85 backdrop-blur-xl print:hidden md:hidden">
          <div className="flex h-14 items-center gap-2 px-3">
            <button type="button" onClick={() => setDrawer(true)} aria-label="Open the menu" className="round-button h-10 w-10"><Menu className="h-[18px] w-[18px]" aria-hidden="true" /></button>
            <Link to="/home" aria-label="ReflectIQ Workspace home" className="mr-auto"><BrandLogo size={26} showMark={false} /></Link>
            <button type="button" onClick={() => setSearching(true)} aria-label="Search" className="round-button h-10 w-10"><Search className="h-[18px] w-[18px]" aria-hidden="true" /></button>
            {pathname !== "/reflectiq" && <ReflectIQButton className="h-10 px-3" />}
            <Link to="/profile" aria-label="Your profile"><UserAvatar user={user} name={displayName} logoUrl={logoUrl} size="sm" /></Link>
          </div>
        </header>

        {/* The window: the menu on frosted glass, the page a white sheet beside it. */}
        <div className="shell-window flex min-h-0 flex-1 md:h-[calc(100svh-2.5rem)] md:rounded-[32px] print:h-auto print:bg-white print:shadow-none">
          {menuOpen ? <MenuOpen pathname={pathname} onCollapse={() => setMenu(false)} className="hidden md:flex" /> : <MenuRail pathname={pathname} onExpand={() => setMenu(true)} />}

          <div className="shell-page flex min-w-0 flex-1 flex-col overflow-hidden md:rounded-[28px] print:overflow-visible print:bg-white print:bg-none">
            {!flush && <div className="hidden md:block print:hidden"><ShellTopbar page={pageFor(pathname)} pathname={pathname} onRefresh={() => router.invalidate()} /></div>}
            <main id="page-scroll" data-scroll-restoration-id="page" className={cn("min-h-0 min-w-0 flex-1", flush ? "flex flex-col pb-[calc(56px+env(safe-area-inset-bottom))] md:pb-0" : "px-4 pb-28 pt-4 print:px-0 sm:px-6 md:overflow-y-auto md:[scrollbar-width:thin] md:[scrollbar-color:hsl(var(--brand-ink-muted)/0.3)_transparent] md:pb-10 md:pt-2 xl:px-9")}>
              {/* A different workspace is different work: the page is rebuilt so
                  every list it loads is the workspace now selected. */}
              {flush ? (
                <div key={workspace?.id || "none"} className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
              ) : (
                <div key={workspace?.id || "none"} className="mx-auto w-full max-w-[1180px]">{children}</div>
              )}
            </main>
          </div>
        </div>
      </div>

      <Sheet open={drawer} onOpenChange={setDrawer}>
        <SheetContent side="left" className="w-[86%] max-w-[320px] border-line bg-canvas p-0">
          <SheetTitle className="sr-only">Workspace navigation</SheetTitle>
          <MenuOpen pathname={pathname} onNavigate={() => setDrawer(false)} className="flex h-full w-full" />
        </SheetContent>
      </Sheet>

      <Sheet open={recent} onOpenChange={setRecent}>
        <SheetContent side="right" className="w-[86%] max-w-[340px] overflow-y-auto border-line bg-surface p-5">
          <SheetTitle className="px-2 pb-4 text-[17px] font-medium text-ink">Recent chats</SheetTitle>
          <ChatHistory onOpened={() => { setRecent(false); if (pathname !== "/reflectiq") navigate({ to: "/reflectiq" }); }} />
        </SheetContent>
      </Sheet>

      <SearchDialog open={searching} onOpenChange={setSearching} />

      <nav aria-label="Quick navigation" className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line/70 bg-surface/90 backdrop-blur-xl print:hidden md:hidden">
        <ul className="grid grid-cols-5">
          {MOBILE_NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const active = isActivePath(pathname, to);
            return (
              <li key={to} className="min-w-0">
                <Link to={to} aria-current={active ? "page" : undefined} className={cn("flex min-h-[56px] min-w-0 flex-col items-center justify-center gap-1 px-1 pt-1.5 text-[10px] font-medium", active ? "text-ink" : "text-ink-muted")}>
                  <Icon className="h-5 w-5 shrink-0" strokeWidth={active ? 2.2 : 1.7} aria-hidden="true" />
                  <span className="max-w-full truncate">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </ShellContext.Provider>
  );
}
