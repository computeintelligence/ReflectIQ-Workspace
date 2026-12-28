import { Link } from "@tanstack/react-router";
import { PanelLeftClose } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import AiMark from "@/components/reflectiq/AiMark";
import { isActivePath } from "@/components/shell/nav";
import MenuSections from "@/components/shell/MenuSections";
import PlanCard from "@/components/shell/PlanCard";
import { cn } from "@/lib/utils";

const FOOT = "grid h-8 w-8 place-items-center rounded-full text-ink-muted transition-colors hover:bg-muted hover:text-ink";

// The menu opened out: the assistant first, every app by name, and the plan at the
// foot. The phone drawer shows the same thing.
export default function MenuOpen({ pathname, onCollapse, onNavigate, className }) {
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
        <PlanCard onNavigate={onNavigate} />
      </div>
    </aside>
  );
}
