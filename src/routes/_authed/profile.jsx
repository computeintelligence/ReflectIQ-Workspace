import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText, FolderOpen, LogOut, Mail, Palette, Settings } from "lucide-react";
import { backend } from "@/api/backend";
import { useAuth } from "@/lib/AuthContext";
import PageHero from "@/components/PageHero";
import UserAvatar from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/profile")({
  ssr: false,
  head: () => ({ meta: [{ title: "Profile — ReflectIQ Workspace" }] }),
  component: ProfilePage,
});

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl bg-canvas/60 px-4 py-3 ring-1 ring-line/60">
      <p className="text-[22px] font-medium tracking-tight tabular-nums text-ink">{value}</p>
      <p className="text-[11px] font-medium text-ink-muted">{label}</p>
    </div>
  );
}

function ProfilePage() {
  const { user, logout } = useAuth();
  const [books, setBooks] = useState(null);

  useEffect(() => {
    let alive = true;
    backend.entities.Book.list({ sort: "-updated_date", limit: 100 })
      .then((page) => {
        if (alive) setBooks(page?.items || []);
      })
      .catch(() => {
        if (alive) setBooks([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  const totalWords = (books || []).reduce((sum, book) => sum + (book.word_count || 0), 0);
  const memberSince = user?.created_date
    ? new Date(user.created_date).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      })
    : null;

  const links = [
    { to: "/composer", label: "Documents", icon: FileText },
    { to: "/design", label: "Design studio", icon: Palette },
    { to: "/storage", label: "Storage", icon: FolderOpen },
    { to: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="w-full space-y-6">
      <PageHero
        lead="Your"
        title="profile"
        subtitle="Who you are in this workspace, and what you've made."
      />

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="xl:col-span-2 rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60 sm:p-6">
          <div className="flex items-center gap-4">
            <UserAvatar user={user} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-lg font-medium text-ink">{user?.full_name || "Author"}</p>
              <p className="flex items-center gap-1.5 truncate text-sm text-ink-muted">
                <Mail className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                {user?.email}
              </p>
              {memberSince && (
                <p className="mt-1 text-xs text-ink-muted">Member since {memberSince}</p>
              )}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Stat label="Documents" value={books ? books.length : "—"} />
            <Stat label="Words written" value={totalWords.toLocaleString("en-US")} />
            <Stat label="Designs" value={(books || []).filter((book) => book.design).length} />
          </div>

          <p className="mt-4 text-xs leading-relaxed text-ink-muted">
            Your name and email come from your sign-in and can't be edited here. The author name used on
            designs is set per document in the design studio.
          </p>
        </section>

        <section className="rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60 sm:p-6">
          <h2 className="text-[16px] font-medium tracking-tight text-ink">Jump back in</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {links.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <Link
                  to={to}
                  className="flex h-11 items-center gap-2.5 rounded-full border border-line px-4 text-sm font-medium text-ink transition-colors hover:border-ink/25"
                >
                  <Icon className="h-4 w-4 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60 sm:p-6">
          <h2 className="text-[16px] font-medium tracking-tight text-ink">Session</h2>
          <Button
            onClick={() => logout()}
            variant="outline"
            className="mt-4 h-11 rounded-full border-line bg-surface px-4 text-sm font-medium"
          >
            <LogOut className="mr-2 h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
            Sign out
          </Button>
        </section>
      </div>
    </div>
  );
}