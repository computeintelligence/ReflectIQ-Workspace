import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, HardDrive } from "lucide-react";
import { backend } from "@/api/backend";
import BrandLogo from "@/components/BrandLogo";
import UserAvatar from "@/components/UserAvatar";
import NavList from "@/components/shell/navItems";
import { useAuth } from "@/lib/AuthContext";

// The workspace column: who you are at the top, every app in the middle, and
// what you have saved at the bottom.
export default function ShellSidebar({ pathname }) {
  const { user } = useAuth();
  const [counts, setCounts] = useState(null);

  useEffect(() => {
    let alive = true;
    Promise.all([
      backend.entities.DocFile.count().catch(() => 0),
      backend.entities.Book.count().catch(() => 0),
    ])
      .then(([files, documents]) => {
        if (alive) setCounts({ files, documents });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const files = counts?.files ?? 0;
  const documents = counts?.documents ?? 0;
  const share = files > 0 ? Math.round((documents / files) * 100) : 0;

  return (
    <aside className="hidden w-[212px] shrink-0 flex-col border-r border-line bg-surface/90 md:flex xl:w-[236px]">
      <div className="flex h-[60px] shrink-0 items-center gap-2 px-4">
        <BrandLogo size={26} />
        <span className="rounded-md bg-brand-violet/10 px-1.5 py-0.5 text-[10px] font-bold leading-none text-brand-violet">
          Beta
        </span>
      </div>

      <div className="px-2.5 pb-1">
        <Link
          to="/profile"
          className="flex items-center gap-2.5 rounded-xl border border-line bg-canvas/60 p-2 transition-colors hover:border-brand-violet/30"
        >
          <UserAvatar user={user} size="sm" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12.5px] font-semibold leading-tight text-ink">
              {user?.full_name || "You"}
            </span>
            <span className="block truncate text-[11px] leading-tight text-ink-muted">{user?.email}</span>
          </span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
        </Link>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <NavList pathname={pathname} />
      </div>

      <div className="shrink-0 p-2.5">
        <Link
          to="/storage"
          className="block rounded-2xl border border-brand-violet/15 bg-gradient-to-br from-brand-blue/10 via-brand-violet/10 to-brand-pink/10 p-3 transition-shadow hover:shadow-lift"
        >
          <span className="flex items-center gap-2 text-[12px] font-semibold text-ink">
            <HardDrive className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            Storage
          </span>
          <span className="mt-1 flex items-center justify-between gap-2 text-[11px] leading-snug text-ink-muted">
            <span>{files.toLocaleString("en-US")} files</span>
            <span>{documents.toLocaleString("en-US")} documents</span>
          </span>
          <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-canvas" aria-hidden="true">
            <span className="block h-full rounded-full bg-gradient-to-r from-brand-blue via-brand-violet to-brand-pink" style={{ width: `${share}%` }} />
          </span>
        </Link>
      </div>
    </aside>
  );
}
