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
  Workflow,
} from "lucide-react";
import { cn } from "@/lib/utils";

// Every app in the workspace, then the account pages. The whole list is shown
// in one scrollable column — nothing is hidden behind a "more" menu.
export const NAV_SECTIONS = [
  {
    label: "Workspace",
    items: [
      { to: "/home", tone: "#6d4aff", label: "Home", icon: Home },
      { to: "/composer", tone: "#2f6bea", label: "Documents", icon: FileText },
      { to: "/sheets", tone: "#16995f", label: "Spreadsheets", icon: Table2 },
      { to: "/slides", tone: "#e8622c", label: "Presentations", icon: Presentation },
      { to: "/forms", tone: "#8b4fe0", label: "Forms", icon: ClipboardList },
      { to: "/meet", tone: "#5b5bea", label: "Meet", icon: Video },
      { to: "/email", tone: "#2383e2", label: "Email", icon: Mail },
      { to: "/calendar", tone: "#0d9d94", label: "Calendar", icon: CalendarDays },
      { to: "/design", tone: "#d6409f", label: "Design Studio", icon: Palette },
      { to: "/storage", tone: "#c98a0b", label: "Storage", icon: FolderOpen },
      { to: "/automations", tone: "#0d9d94", label: "Automations", icon: Workflow },
      { to: "/integrations", tone: "#7c5cf0", label: "Integrations", icon: Plug },
      { to: "/convert", tone: "#0891b2", label: "Converter", icon: ArrowLeftRight },
      { to: "/sign", tone: "#e0475b", label: "Fill & Sign", icon: PenTool },
    ],
  },
  {
    label: "More",
    items: [
      { to: "/notifications", tone: "#e8622c", label: "Notifications", icon: Bell },
      { to: "/profile", tone: "#2f6bea", label: "Profile", icon: UserRound },
      { to: "/settings", tone: "#64748b", label: "Settings", icon: Settings },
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
            {section.items.map(({ to, label, icon: Icon, tone }) => {
              const active = isActivePath(pathname, to);
              return (
                <li key={to}>
                  <Link
                    to={to}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex h-10 items-center gap-2.5 rounded-xl px-2 text-[13px] transition-all",
                      active
                        ? "bg-gradient-to-r from-brand-violet/15 to-brand-blue/5 font-bold text-ink"
                        : "font-medium text-ink-muted hover:bg-muted/70 hover:text-ink"
                    )}
                  >
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-transform group-hover:scale-110"
                      style={
                        active
                          ? { background: tone, color: "#fff", boxShadow: `0 8px 16px -8px ${tone}` }
                          : { background: `${tone}17`, color: tone }
                      }
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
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