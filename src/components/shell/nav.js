import {
  ArrowLeftRight, Bell, CalendarDays, ClipboardList, CreditCard, FileText, FolderOpen, Home, Mail, Palette, PenTool, Plug, Presentation, Settings, Table2, UserRound, Users, Video, Workflow,
} from "lucide-react";

// Every destination in the workspace, grouped the way the open menu shows them.
// The account pages live in the groups they belong to rather than in a card of
// their own, so the menu is one list of destinations.
export const NAV_SECTIONS = [
  {
    id: "overview",
    label: "Overview",
    fixed: true,
    items: [
      { to: "/home", label: "Home", icon: Home },
      { to: "/notifications", label: "Notifications", icon: Bell },
      { to: "/storage", label: "Storage", icon: FolderOpen },
      { to: "/automations", label: "Automations", icon: Workflow },
      { to: "/integrations", label: "Integrations", icon: Plug },
      { to: "/billing", label: "Billing", icon: CreditCard },
      { to: "/profile", label: "Profile", icon: UserRound },
      { to: "/settings", label: "Settings", icon: Settings },
    ],
  },
  {
    id: "create",
    label: "Create",
    items: [
      { to: "/composer", label: "Documents", icon: FileText },
      { to: "/sheets", label: "Spreadsheets", icon: Table2 },
      { to: "/slides", label: "Presentations", icon: Presentation },
      { to: "/forms", label: "Forms", icon: ClipboardList },
      { to: "/design", label: "Design Studio", icon: Palette },
      { to: "/convert", label: "Converter", icon: ArrowLeftRight },
      { to: "/sign", label: "Fill & Sign", icon: PenTool },
    ],
  },
  {
    id: "connect",
    label: "Connect",
    items: [
      { to: "/email", label: "Email", icon: Mail },
      { to: "/calendar", label: "Calendar", icon: CalendarDays },
      { to: "/meet", label: "Meet", icon: Video },
      { to: "/teams", label: "Teams", icon: Users },
    ],
  },
];

export const NAV_ITEMS = NAV_SECTIONS.flatMap((section) => section.items);

// The phone bar only has room for five; the rest is in the drawer.
const MOBILE_PATHS = ["/home", "/composer", "/sheets", "/slides", "/forms"];
export const MOBILE_NAV_ITEMS = NAV_ITEMS.filter((item) => MOBILE_PATHS.includes(item.to));

export const isActivePath = (pathname, to) => pathname === to || pathname.startsWith(`${to}/`);

export const pageFor = (pathname) => NAV_ITEMS.find((item) => isActivePath(pathname, item.to));
