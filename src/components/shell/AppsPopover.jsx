import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ACCOUNT_ITEMS, NAV_SECTIONS, isActivePath } from "@/components/shell/nav";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const GROUPS = [...NAV_SECTIONS, { id: "account", label: "Account", items: ACCOUNT_ITEMS }];

// Every app at once, for when the menu is folded to its icons.
export default function AppsPopover({ pathname, children }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent side="right" align="start" sideOffset={12} className="max-h-[calc(100svh-6rem)] w-[336px] overflow-y-auto rounded-3xl p-3">
        <nav aria-label="All apps" className="space-y-3">
          {GROUPS.map((group) => (
            <div key={group.id}>
              <p className="px-2 pb-1 text-[11px] font-medium text-ink-muted">{group.label}</p>
              <ul className="grid grid-cols-3 gap-1">
                {group.items.map(({ to, label, icon: Icon }) => {
                  const active = isActivePath(pathname, to);
                  return (
                    <li key={to}>
                      <Link
                        to={to}
                        onClick={() => setOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn("flex flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 text-center text-[11.5px] font-medium transition-colors", active ? "bg-muted text-ink" : "text-ink-muted hover:bg-muted/70 hover:text-ink")}
                      >
                        <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
                        <span className="max-w-full truncate">{label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </PopoverContent>
    </Popover>
  );
}
