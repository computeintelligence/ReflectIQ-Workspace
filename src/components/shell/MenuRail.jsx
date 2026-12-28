import { Link } from "@tanstack/react-router";
import { PanelLeftOpen, Sparkles } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { NAV_SECTIONS, isActivePath } from "@/components/shell/nav";
import { cn } from "@/lib/utils";

const ICON = { className: "h-[16px] w-[16px]", strokeWidth: 1.6, "aria-hidden": true };

// The menu folded to its icons: the mark at the head, every app under its own
// group, and the way back out to the labelled menu at the foot.
export default function MenuRail({ pathname, onExpand }) {
  return (
    <aside aria-label="Menu" className="hidden w-[78px] shrink-0 flex-col items-center py-5 print:hidden md:flex">
      <Link to="/home" aria-label="ReflectIQ home" title="ReflectIQ home" className="shrink-0 px-1"><BrandLogo stacked showMark={false} /></Link>

      <div className="mt-3 flex min-h-0 w-full flex-1 flex-col items-center overflow-y-auto pb-2 [scrollbar-width:none]">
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
                        active && "bg-white text-ink dark:bg-white/15"
                      )}
                    >
                      <Icon {...ICON} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <Link to="/billing" aria-label="Plan and storage" title="Plan and storage" className="mb-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-white/70 hover:text-ink dark:hover:bg-white/10"><Sparkles {...ICON} /></Link>

      <button type="button" onClick={onExpand} aria-label="Open the menu" title="Open the menu" aria-expanded="false" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-white/70 hover:text-ink dark:hover:bg-white/10"><PanelLeftOpen {...ICON} /></button>
    </aside>
  );
}
