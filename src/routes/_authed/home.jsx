import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { useAuth } from "@/lib/AuthContext";
import { createDocument as createDocumentRecord } from "@/lib/documents";
import AiHero from "@/components/home/AiHero";
import AppsGrid from "@/components/home/AppsGrid";
import ActivityChart from "@/components/home/ActivityChart";
import useFileList from "@/components/files/useFileList";
import RecentFiles from "@/components/home/RecentFiles";
import ActivityList from "@/components/home/ActivityList";

export const Route = createFileRoute("/_authed/home")({
  ssr: false,
  head: () => ({ meta: [{ title: "Home — ReflectIQ Workspace" }] }),
  component: HomePage,
});

const MONTHS = 8;
const DAY_MS = 24 * 60 * 60 * 1000;

function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState(null);
  const [counts, setCounts] = useState(null);
  const { files: recent, setFiles: setRecent, menu } = useFileList();
  const [recentError, setRecentError] = useState(null);
  const [notifications, setNotifications] = useState(null);
  const [notificationsError, setNotificationsError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  // The six files touched most recently — or, with a search term, the same
  // title match the backend already runs for the storage list.
  useEffect(() => {
    let alive = true;
    const term = debouncedQuery.trim();
    setRecent(null);
    setRecentError(null);

    const request = term
      ? backend.entities.DocFile.filter(
          { title: { $regex: term, $options: "i" } },
          { sort: "-updated_date", limit: 6 }
        )
      : backend.entities.DocFile.list({ sort: "-updated_date", limit: 6 });

    request
      .then((page) => {
        if (alive) setRecent(page.items || []);
      })
      .catch((error) => {
        if (alive) setRecentError(error?.message || "We couldn't load your files.");
      });

    return () => {
      alive = false;
    };
  }, [debouncedQuery, reloadKey, setRecent]);

  useEffect(() => {
    let alive = true;
    setNotifications(null);
    setNotificationsError(null);
    backend.entities.Notification.list({ sort: "-created_date", limit: 4 })
      .then((page) => {
        if (alive) setNotifications(page.items || []);
      })
      .catch((error) => {
        if (alive) setNotificationsError(error?.message || "We couldn't load your activity.");
      });
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  // What each app holds, so the workspace cards carry real numbers.
  useEffect(() => {
    let alive = true;
    Promise.all([
      backend.entities.Book.count(),
      backend.entities.DocFile.count(),
      backend.entities.DocFile.count({ kind: "sheet" }),
      backend.entities.DocFile.count({ kind: "slides" }),
      backend.entities.DocFile.count({ kind: "form" }),
      backend.entities.DocFile.count({ kind: "design" }),
    ])
      .then(([documents, files, sheets, slides, forms, design]) => {
        if (alive) setCounts({ documents, files, sheets, slides, forms, design });
      })
      .catch(() => {
        if (alive) setCounts(null);
      });
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  // The chart series: the records created inside the window.
  useEffect(() => {
    let alive = true;
    setStats(null);
    setStatsError(null);

    const now = new Date();
    const chartStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (MONTHS - 1), 1)).toISOString();

    Promise.all([
      backend.entities.Book.filter({ created_date: { $gte: chartStart } }, { sort: "-created_date", limit: 1000 }),
      backend.entities.DocFile.filter({ created_date: { $gte: chartStart } }, { sort: "-created_date", limit: 1000 }),
    ])
      .then(([docPage, filePage]) => {
        if (!alive) return;
        setStats({ docItems: docPage.items || [], fileItems: filePage.items || [] });
      })
      .catch((error) => {
        if (alive) setStatsError(error?.message || "We couldn't load your workspace activity.");
      });

    return () => {
      alive = false;
    };
  }, [reloadKey]);

  const retry = () => setReloadKey((key) => key + 1);
  const searching = debouncedQuery.trim().length > 0;

  const createDocument = async () => {
    if (creating) return;
    setCreating(true);
    try {
      const record = await createDocumentRecord();
      navigate({ to: `/composer/${record.id}` });
    } catch (error) {
      toast.error(error?.message || "We couldn't create that document.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-7 pb-2">
      <AiHero user={user} />

      <AppsGrid counts={counts} />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RecentFiles
            files={recent}
            menu={menu}
            error={recentError}
            onRetry={retry}
            query={query}
            onQueryChange={setQuery}
            searching={searching}
            onCreateDocument={createDocument}
            creating={creating}
          />
        </div>

        <div className="lg:col-span-1">
          <ActivityList items={notifications} error={notificationsError} onRetry={retry} />
        </div>
      </div>

      {statsError ? (
        <p className="rounded-[20px] bg-surface px-5 py-4 shadow-soft ring-1 ring-line/60 text-[12px] text-ink-muted">
          {statsError}
        </p>
      ) : (
        <ActivityChart documents={stats?.docItems} files={stats?.fileItems} />
      )}
    </div>
  );
}
