import { Link, useLocation } from "@tanstack/react-router";
import { BookOpen, ClipboardList, FileText, FolderOpen, Home, Plus } from "lucide-react";
import BrandMark from "@/components/BrandMark";
import { cn } from "@/lib/utils";

// The narrow icon rail: every destination is a real page of the workspace, so
// nothing here pretends to be a chat it cannot restore.
const DESTINATIONS = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/books", label: "Books", icon: BookOpen },
  { to: "/storage", label: "Storage", icon: FolderOpen },
  { to: "/composer", label: "Documents", icon: FileText },
  { to: "/forms", label: "Forms", icon: ClipboardList },
];

export default function ChatRail({ onNewMessage }) {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="ReflectIQ navigation"
      className="hidden w-16 shrink-0 flex-col items-center gap-1 border-r border-line bg-canvas/60 px-2 py-3 md:flex"
    >
      <button
        type="button"
        onClick={onNewMessage}
        aria-label="New message"
        title="Start a new message"
        className="mb-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-ink text-white transition-opacity hover:opacity-90"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>

      <ul className="flex flex-col items-center gap-1">
        {DESTINATIONS.map(({ to, label, icon: Icon }) => {
          const active = pathname === to || pathname.startsWith(`${to}/`);
          return (
            <li key={to}>
              <Link
                to={to}
                aria-label={label}
                title={label}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-xl transition-colors",
                  active ? "bg-surface text-ink shadow-soft" : "text-ink-muted hover:bg-surface hover:text-ink"
                )}
              >
                <Icon className="h-[17px] w-[17px]" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto pt-2">
        <Link
          to="/home"
          aria-label="ReflectIQ Workspace home"
          title="ReflectIQ Workspace"
          className="flex h-9 w-9 items-center justify-center rounded-xl transition-colors hover:bg-surface"
        >
          <BrandMark size={30} />
        </Link>
      </div>
    </nav>
  );
}
