import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { useAuth } from "@/lib/AuthContext";
import { createDocument as createDocumentRecord } from "@/lib/documents";
import HomeHeader from "@/components/home/HomeHeader";
import MetricCards from "@/components/home/MetricCards";
import ActivityChart from "@/components/home/ActivityChart";
import RecentFiles from "@/components/home/RecentFiles";
import ActivityList from "@/components/home/ActivityList";
import AppLauncher from "@/components/home/AppLauncher";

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
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState(null);
  const [recent, setRecent] = useState(null);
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
  }, [debouncedQuery, reloadKey]);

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

  // The dashboard numbers and the chart series: exact counts for the cards, the
  // records created inside the chart window, and the uploaded assets' sizes.
  useEffect(() => {
    let alive = true;
    setStats(null);
    setStatsError(null);

    const now = new Date();
    const chartStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (MONTHS - 1), 1)).toISOString();
    const monthAgo = new Date(now.getTime() - 30 * DAY_MS).toISOString();

    Promise.all([
      backend.entities.Book.count(),
      backend.entities.DocFile.count(),
      backend.entities.Book.count({ created_date: { $gte: monthAgo } }),
      backend.entities.DocFile.count({ created_date: { $gte: monthAgo } }),
      backend.entities.Book.filter({ created_date: { $gte: chartStart } }, { sort: "-created_date", limit: 1000 }),
      backend.entities.DocFile.filter({ created_date: { $gte: chartStart } }, { sort: "-created_date", limit: 1000 }),
      backend.entities.Asset.list({ sort: "-created_date", limit: 500 }),
    ])
      .then(([documents, files, documentsRecent, filesRecent, docPage, filePage, assetPage]) => {
        if (!alive) return;
        const items = filePage.items || [];
        const assets = assetPage.items || [];
        setStats({
          documents,
          files,
          documentsRecent,
          filesRecent,
          docItems: docPage.items || [],
          fileItems: items,
          storageBytes: assets.reduce((sum, asset) => sum + (Number(asset.size_bytes) || 0), 0),
          assetCount: assetPage.total ?? assets.length,
        });
      })
      .catch((error) => {
        if (alive) setStatsError(error?.message || "We couldn't load your workspace stats.");
      });

    return () => {
      alive = false;
    };
  }, [reloadKey]);

  const retry = () => setReloadKey((key) => key + 1);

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

  const searching = debouncedQuery.trim().length > 0;

  return (
    <div className="space-y-4 pb-2">
      <HomeHeader user={user} onCreateDocument={createDocument} creating={creating} />

      <MetricCards stats={stats} error={statsError} onRetry={retry} />

      <ActivityChart documents={stats?.docItems} files={stats?.fileItems} />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RecentFiles
            files={recent}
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

      <AppLauncher />
    </div>
  );
}
