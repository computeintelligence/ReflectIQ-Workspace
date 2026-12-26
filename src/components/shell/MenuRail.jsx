import { Link } from "@tanstack/react-router";
import { History, PanelLeftOpen, Plus, Search } from "lucide-react";
import { useShell } from "@/components/shell/ShellContext";
import CreateMenu from "@/components/shell/CreateMenu";
import BrandMark from "@/components/BrandMark";
import { NAV_SECTIONS, isActivePath } from "@/components/shell/nav";
import { cn } from "@/lib/utils";

const ICON = { className: "h-[16px] w-[16px]", strokeWidth: 1.6, "aria-hidden": true };
const SMALL = "round-button grid h-8 w-8 place-items-center";

// The menu folded to its icons: start something, search, every app under its
// own group, and the logo at the foot. Nothing is hidden behind a second menu.
export default function MenuRail({ pathname, onExpand }) {
  const { openSearch, openRecent } = useShell();
  return (
    <aside aria-label="Menu" className="hidden w-[78px] shrink-0 flex-col items-center py-5 print:hidden md:flex">
      <CreateMenu>
        <button type="button" aria-label="Create new" title="Create new" className="btn-brand grid h-10 w-10 place-items-center rounded-full">
          <Plus className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
        </button>
      </CreateMenu>
      <div className="mt-1.5 flex items-center gap-1">
        <button type="button" onClick={openSearch} aria-label="Search" title="Search" className={SMALL}><Search {...ICON} /></button>
        <button type="button" onClick={openRecent} aria-label="Recent chats" title="Recent chats" className={SMALL}><History {...ICON} /></button>
      </div>

      <div className="mt-2 flex min-h-0 w-full flex-1 flex-col items-center overflow-y-auto pb-2 [scrollbar-width:none]">
        {NAV_SECTIONS.map(({ id, label, items }) => (
          <div key={id} className="w-full shrink-0 px-2 pt-1.5 first:pt-0 [&+div]:mt-1 [&+div]:border-t [&+div]:border-line/60">
            <p className="pb-1 text-center text-[8.5px] font-medium uppercase tracking-[0.08em] text-ink-muted/80">{label}</p>
            <ul className="space-y-0.5">
              {items.map(({ to, label: name, icon: Icon }) => {
                const active = isActivePath(pathname, to);
                return (
                  <li key={to}>
                    <Link
                      to={to}
                      aria-label={name}
                      title={name}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "mx-auto grid h-8 w-8 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-white/70 hover:text-ink dark:hover:bg-white/10",
                        active && "bg-white text-ink shadow-[0_8px_18px_-14px_rgba(35,38,90,0.7)] ring-1 ring-line/70 dark:bg-white/15"
                      )}
                    >
                      <Icon {...ICON} fill="currentColor" fillOpacity={active ? 0.32 : 0} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <button type="button" onClick={onExpand} aria-label="Open the menu" title="Open the menu" aria-expanded="false" className={cn(SMALL, "h-9 w-9 shrink-0")}><PanelLeftOpen {...ICON} /></button>
      <Link to="/home" aria-label="ReflectIQ home" title="ReflectIQ"><BrandMark size={34} className="rounded-full" /></Link>
    </aside>
  );
}
