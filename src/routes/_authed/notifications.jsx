import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BellOff, CheckCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { relativeTime } from "@/lib/format";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import EmptyState from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/notifications")({
  ssr: false,
  head: () => ({ meta: [{ title: "Notifications — ReflectIQ Workspace" }] }),
  component: NotificationsPage,
});

const TYPE_DOTS = {
  info: "bg-brand-blue",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  reminder: "bg-brand-violet",
};

function NotificationsPage() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [marking, setMarking] = useState(false);

  useEffect(() => {
    let alive = true;
    setItems(null);
    setError(null);
    backend.entities.Notification.list({ sort: "-created_date", limit: 50 })
      .then((page) => {
        if (alive) setItems(page.items);
      })
      .catch((loadError) => {
        if (alive) setError(loadError?.message || "We couldn't load your notifications.");
      });
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  const markAllRead = async () => {
    setMarking(true);
    try {
      await backend.entities.Notification.updateMany({ read: false }, { $set: { read: true } });
      toast.success("All caught up");
      setReloadKey((key) => key + 1);
    } catch (markError) {
      toast.error(markError?.message || "We couldn't update your notifications.");
    } finally {
      setMarking(false);
    }
  };

  const unreadCount = items?.filter((item) => !item.read).length || 0;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Notifications</h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            {unreadCount > 0 ? `${unreadCount} unread` : "You're up to date"}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button
            onClick={markAllRead}
            disabled={marking}
            variant="outline"
            className="h-11 rounded-xl border-line bg-surface px-4 text-sm font-semibold"
          >
            {marking ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCheck className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            Mark all as read
          </Button>
        )}
      </div>

      {error ? (
        <ErrorState
          title="We couldn't load your notifications"
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : items === null ? (
        <LoadingState rows={3} label="Loading your notifications" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={BellOff}
          title="Nothing to read yet"
          description="Creating a document or importing a file leaves a note here."
        >
          <Button asChild className="btn-brand h-11 rounded-xl px-4 text-sm font-semibold">
            <Link to="/composer">Open documents</Link>
          </Button>
        </EmptyState>
      ) : (
        <ul className="space-y-2.5">
          {items.map((item) => {
            const content = (
              <>
                <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", TYPE_DOTS[item.type] || "bg-ink-muted")} />
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-sm", item.read ? "text-ink-muted" : "font-semibold text-ink")}>
                    {item.message}
                  </span>
                  <span className="mt-0.5 block text-xs text-ink-muted">
                    {relativeTime(item.created_date).toLowerCase()}
                  </span>
                </span>
              </>
            );

            return (
              <li key={item.id}>
                {item.link ? (
                  <Link
                    to={item.link}
                    className="flex min-h-[60px] gap-3 rounded-2xl border border-line bg-surface p-4 shadow-soft transition-colors hover:border-brand-violet/35"
                  >
                    {content}
                  </Link>
                ) : (
                  <div className="flex min-h-[60px] gap-3 rounded-2xl border border-line bg-surface p-4 shadow-soft">
                    {content}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}