import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bell, BookOpen, PanelLeftClose, Plug, Settings } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import AiMark from "@/components/reflectiq/AiMark";
import { ACCOUNT_ITEMS, isActivePath } from "@/components/shell/nav";
import MenuSections from "@/components/shell/MenuSections";
import PlanCard from "@/components/shell/PlanCard";
import { cn } from "@/lib/utils";

const FOOT = "grid h-8 w-8 place-items-center rounded-full text-ink-muted transition-colors hover:bg-muted hover:text-ink";

// The menu opened out: the assistant first, every app by name, and the account
// links on a card at the foot. The phone drawer shows the same thing.
export default function MenuOpen({ pathname, onCollapse, onNavigate, className }) {
  const [resources, setResources] = useState(true);
  return (
    <aside aria-label="Menu" className={cn("w-[228px] shrink-0 flex-col print:hidden", className)}>
      <div className="flex h-[72px] shrink-0 items-center justify-between border-b border-line/80 pl-4 pr-3">
        <Link to="/home" onClick={onNavigate} aria-label="ReflectIQ Workspace home" className="flex flex-col gap-0.5">
          <BrandLogo size={28} showMark={false} />
          <span className="pl-px text-[9.5px] font-medium uppercase leading-none tracking-[0.22em] text-ink-muted">Workspace</span>
        </Link>
        {onCollapse && (
          <button type="button" onClick={onCollapse} aria-label="Fold the menu" title="Fold the menu" aria-expanded="true" className={FOOT}>
            <PanelLeftClose className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pt-4 [scrollbar-width:none]">
        <div className="px-3 pb-3">
          <Link to="/reflectiq" onClick={onNavigate} aria-current={pathname === "/reflectiq" ? "page" : undefined} className="flex h-11 items-center justify-center gap-2 rounded-full bg-white text-[13px] font-medium text-ink shadow-[0_10px_22px_-16px_rgba(35,38,90,0.6)] transition-transform hover:-translate-y-px dark:bg-white/10">
            <AiMark className="h-4 w-4" aria-hidden="true" />
            Ask ReflectIQ
          </Link>
        </div>
        <MenuSections pathname={pathname} onNavigate={onNavigate} />
      </div>

      <div className="shrink-0 border-t border-line/80 p-2">
        <div className="mb-1.5">
          <PlanCard onNavigate={onNavigate} />
        </div>
        <div className="rounded-2xl bg-white/80 p-1.5 shadow-[0_14px_30px_-24px_rgba(35,38,90,0.6)] dark:bg-white/5">
          {resources && (
            <ul className="pb-1.5">
              {ACCOUNT_ITEMS.map(({ to, label, icon: Icon }) => (
                <li key={to}>
                  <Link to={to} onClick={onNavigate} aria-current={isActivePath(pathname, to) ? "page" : undefined} className={cn("flex h-8 items-center gap-2.5 rounded-xl px-2.5 text-[13px] text-ink transition-colors hover:bg-muted", isActivePath(pathname, to) && "bg-muted font-medium")}>
                    <Icon className="h-[15px] w-[15px]" strokeWidth={1.6} aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-center justify-between">
            <Link to="/notifications" onClick={onNavigate} aria-label="Notifications" title="Notifications" className={FOOT}><Bell className="h-[15px] w-[15px]" strokeWidth={1.6} aria-hidden="true" /></Link>
            <Link to="/integrations" onClick={onNavigate} aria-label="Integrations" title="Integrations" className={FOOT}><Plug className="h-[15px] w-[15px]" strokeWidth={1.6} aria-hidden="true" /></Link>
            <button type="button" onClick={() => setResources((now) => !now)} aria-expanded={resources} className="flex h-8 items-center gap-1.5 rounded-full bg-muted px-3 text-[12.5px] text-ink">
              <BookOpen className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
              Account
            </button>
            <Link to="/settings" onClick={onNavigate} aria-label="Settings" title="Settings" className={FOOT}><Settings className="h-[15px] w-[15px]" strokeWidth={1.6} aria-hidden="true" /></Link>
          </div>
        </div>
      </div>
    </aside>
  );
}
