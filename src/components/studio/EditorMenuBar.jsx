import { ChevronDown, Search } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

// Every studio's own menu bar: a row of named menus, each opening a list of the
// editor's real commands. It sits above the studio's ribbon and tools.
export default function EditorMenuBar({ menus = [], actions, onSearch, className }) {
  return (
    <div
      className={cn(
        "flex items-stretch gap-0.5 overflow-x-auto border-b border-line bg-surface px-1.5 no-scrollbar",
        className
      )}
    >
      {menus.map((menu) => (
        <DropdownMenu key={menu.label}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex shrink-0 items-center gap-0.5 rounded-md px-2.5 py-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-muted hover:text-ink data-[state=open]:bg-brand-violet/10 data-[state=open]:text-brand-violet"
            >
              {menu.label}
              <ChevronDown className="h-3 w-3 opacity-60" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-60">
            {menu.items.map((item, index) =>
              item.separator ? (
                <DropdownMenuSeparator key={`separator-${index}`} />
              ) : (
                <DropdownMenuItem
                  key={`${item.label}-${index}`}
                  disabled={item.disabled}
                  onSelect={item.onSelect}
                  className="gap-2 text-xs"
                >
                  {item.icon && <item.icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.hint && <span className="text-[10px] text-ink-muted">{item.hint}</span>}
                </DropdownMenuItem>
              )
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ))}

      {(actions || onSearch) && (
        <div className="ml-auto flex shrink-0 items-center gap-1.5 py-1 pl-2">
          {onSearch && (
            <button
              type="button"
              onClick={onSearch}
              aria-label="Search commands"
              className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-ink-muted transition-colors hover:bg-muted hover:text-ink"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">⌘K</span>
            </button>
          )}
          {actions}
        </div>
      )}
    </div>
  );
}