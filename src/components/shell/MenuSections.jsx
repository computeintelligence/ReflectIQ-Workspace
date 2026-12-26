import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowDownAZ, ChevronDown, GripVertical, ListRestart, Plus } from "lucide-react";
import CreateMenu from "@/components/shell/CreateMenu";
import { NAV_SECTIONS, isActivePath } from "@/components/shell/nav";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const KEY = "reflectiq.menu.sections";

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

export function MenuLink({ to, label, icon: Icon, active, onNavigate }) {
  return (
    <Link
      to={to}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-9 items-center gap-2.5 rounded-full px-3 text-[13px] transition-colors",
        active ? "bg-white font-medium text-ink shadow-[0_6px_16px_-12px_rgba(35,38,90,0.5)] dark:bg-white/10" : "text-ink-muted hover:bg-white/60 hover:text-ink dark:hover:bg-white/5"
      )}
    >
      <Icon className="h-[15px] w-[15px] shrink-0" fill="currentColor" fillOpacity={0.28} strokeWidth={2} aria-hidden="true" />
      <span className="truncate">{label}</span>
    </Link>
  );
}

// The groups of the open menu. Each folds, and remembers how it was left.
export default function MenuSections({ pathname, onNavigate }) {
  const [saved, setSaved] = useState(readSaved);
  const change = (id, next) => {
    const all = { ...saved, [id]: { ...saved[id], ...next } };
    setSaved(all);
    try {
      localStorage.setItem(KEY, JSON.stringify(all));
    } catch {
      // It still applies until the page is closed.
    }
  };

  return (
    <nav aria-label="Main navigation" className="space-y-5 px-3 pb-4">
      {NAV_SECTIONS.map(({ id, label, items, fixed }) => {
        const { closed, sorted } = saved[id] || {};
        const shown = sorted ? [...items].sort((a, b) => a.label.localeCompare(b.label)) : items;
        return (
          <div key={id}>
            <div className="flex h-7 items-center gap-0.5 text-ink-muted">
              {fixed ? (
                <p className="px-1 text-[12px]">{label}</p>
              ) : (
                <>
                  <button type="button" onClick={() => change(id, { closed: !closed })} aria-expanded={!closed} className="flex flex-1 items-center gap-1.5 rounded-lg px-1 py-1 text-left text-[12px] hover:text-ink">
                    <ChevronDown className={cn("h-3 w-3 transition-transform", closed && "-rotate-90")} strokeWidth={3} aria-hidden="true" />
                    {label}
                  </button>
                  <CreateMenu>
                    <button type="button" aria-label="Create new" title="Create new" className="grid h-7 w-7 place-items-center rounded-full hover:bg-white/60 hover:text-ink dark:hover:bg-white/10"><Plus className="h-3.5 w-3.5" aria-hidden="true" /></button>
                  </CreateMenu>
                  <DropdownMenu>
                    <DropdownMenuTrigger aria-label={`Arrange ${label}`} title="Arrange" className="grid h-7 w-7 place-items-center rounded-full hover:bg-white/60 hover:text-ink dark:hover:bg-white/10"><GripVertical className="h-3.5 w-3.5" aria-hidden="true" /></DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="rounded-2xl">
                      <DropdownMenuItem onSelect={() => change(id, { sorted: true })}><ArrowDownAZ className="mr-2 h-4 w-4" aria-hidden="true" />Sort A to Z</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => change(id, { sorted: false })}><ListRestart className="mr-2 h-4 w-4" aria-hidden="true" />Usual order</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              )}
            </div>
            {!closed && (
              <ul className="mt-1 space-y-0.5">
                {shown.map((item) => <li key={item.to}><MenuLink {...item} active={isActivePath(pathname, item.to)} onNavigate={onNavigate} /></li>)}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );
}
