import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, FolderOpen, LogOut, Mail, Palette, PenLine, Settings } from "lucide-react";
import { backend } from "@/api/backend";
import { useAuth } from "@/lib/AuthContext";
import UserAvatar from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/profile")({
  ssr: false,
  head: () => ({ meta: [{ title: "Profile — ReflectIQ Workspace" }] }),
  component: ProfilePage,
});

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-line bg-canvas px-3 py-2.5">
      <p className="text-lg font-bold tabular-nums text-ink">{value}</p>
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
    { to: "/composer", label: "DOCX", icon: PenLine },
    { to: "/design", label: "Design studio", icon: Palette },
    { to: "/storage", label: "Storage", icon: FolderOpen },
    { to: "/books", label: "Your books", icon: BookOpen },
    { to: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Profile</h1>
        <p className="mt-1.5 text-sm text-ink-muted">Who you are in this workspace, and what you've made.</p>
      </div>

      <section className="rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6">
        <div className="flex items-center gap-4">
          <UserAvatar user={user} size="lg" />
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-ink">{user?.full_name || "Author"}</p>
            <p className="flex items-center gap-1.5 truncate text-sm text-ink-muted">
              <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {user?.email}
            </p>
            {memberSince && (
              <p className="mt-1 text-xs text-ink-muted">Member since {memberSince}</p>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Stat label="Books" value={books ? books.length : "—"} />
          <Stat label="Words written" value={totalWords.toLocaleString("en-US")} />
          <Stat label="Covers ready" value={(books || []).filter((book) => book.cover_url).length} />
        </div>

        <p className="mt-4 text-xs leading-relaxed text-ink-muted">
          Your name and email come from your sign-in and can't be edited here. The author name printed on
          covers is set per book in the design studio.
        </p>
      </section>

      <section className="rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6">
        <h2 className="text-sm font-semibold text-ink">Jump back in</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {links.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <Link
                to={to}
                className="flex h-11 items-center gap-2.5 rounded-xl border border-line px-3 text-sm font-medium text-ink transition-colors hover:border-brand-violet/40 hover:text-brand-violet"
              >
                <Icon className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6">
        <h2 className="text-sm font-semibold text-ink">Session</h2>
        <Button
          onClick={() => logout()}
          variant="outline"
          className="mt-4 h-11 rounded-xl border-line bg-surface px-4 text-sm font-semibold"
        >
          <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
          Sign out
        </Button>
      </section>
    </div>
  );
}