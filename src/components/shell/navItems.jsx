import { Link } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  Bell,
  CalendarDays,
  ClipboardList,
  FileText,
  FolderOpen,
  Home,
  Mail,
  Palette,
  PenTool,
  Plug,
  Presentation,
  Settings,
  Table2,
  UserRound,
  Video,
} from "lucide-react";
import { cn } from "@/lib/utils";

// Every app in the workspace, then the account pages. The whole list is shown
// in one scrollable column — nothing is hidden behind a "more" menu.
export const NAV_SECTIONS = [
  {
    label: "Workspace",
    items: [
      { to: "/home", label: "Home", icon: Home },
      { to: "/composer", label: "Documents", icon: FileText },
      { to: "/sheets", label: "Spreadsheets", icon: Table2 },
      { to: "/slides", label: "Presentations", icon: Presentation },
      { to: "/forms", label: "Forms", icon: ClipboardList },
      { to: "/meet", label: "Meet", icon: Video },
      { to: "/email", label: "Email", icon: Mail },
      { to: "/calendar", label: "Calendar", icon: CalendarDays },
      { to: "/design", label: "Design Studio", icon: Palette },
      { to: "/storage", label: "Storage", icon: FolderOpen },
      { to: "/integrations", label: "Integrations", icon: Plug },
      { to: "/convert", label: "Converter", icon: ArrowLeftRight },
      { to: "/sign", label: "Fill & Sign", icon: PenTool },
    ],
  },
  {
    label: "More",
    items: [
      { to: "/notifications", label: "Notifications", icon: Bell },
      { to: "/profile", label: "Profile", icon: UserRound },
      { to: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export const NAV_ITEMS = NAV_SECTIONS.flatMap((section) => section.items);

// The phone bar only has room for five destinations; everything else is in the
// full navigation drawer.
const MOBILE_PATHS = ["/home", "/composer", "/sheets", "/slides", "/forms"];

export const MOBILE_NAV_ITEMS = NAV_ITEMS.filter((item) => MOBILE_PATHS.includes(item.to));

export function isActivePath(pathname, to) {
  return pathname === to || pathname.startsWith(`${to}/`);
}

// The name in the breadcrumb: whichever destination the current URL sits in.
export function pageTitleFor(pathname) {
  if (isActivePath(pathname, "/reflectiq")) return "ReflectIQ";
  const match = NAV_ITEMS.find((item) => isActivePath(pathname, item.to));
  return match?.label || "Workspace";
}

// The scrollable navigation itself, used by the desktop rail and the drawer.
export default function NavList({ pathname, onNavigate }) {
  return (
    <nav aria-label="Main navigation" className="space-y-4 px-2.5 py-3">
      {NAV_SECTIONS.map((section) => (
        <div key={section.label}>
          <p className="px-2.5 pb-1.5 text-[11px] font-medium text-ink-muted/90">{section.label}</p>
          <ul className="space-y-0.5">
            {section.items.map(({ to, label, icon: Icon }) => {
              const active = isActivePath(pathname, to);
              return (
                <li key={to}>
                  <Link
                    to={to}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-colors",
                      active
                        ? "bg-canvas font-semibold text-ink"
                        : "font-medium text-ink-muted hover:bg-canvas/70 hover:text-ink"
                    )}
                  >
                    <Icon
                      className={cn("h-4 w-4 shrink-0", active ? "text-ink" : "text-ink-muted/80")}
                      aria-hidden="true"
                    />
                    <span className="truncate">{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}