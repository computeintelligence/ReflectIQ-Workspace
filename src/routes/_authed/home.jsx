import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Search } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { useAuth } from "@/lib/AuthContext";
import { addSampleBooks } from "@/lib/books";
import HomeHeader from "@/components/home/HomeHeader";
import MetricCards from "@/components/home/MetricCards";
import ActivityChart from "@/components/home/ActivityChart";
import ContinueWriting from "@/components/home/ContinueWriting";
import ActivityList from "@/components/home/ActivityList";
import AppLauncher from "@/components/home/AppLauncher";
import NextStepPanel from "@/components/home/NextStepPanel";
import EmptyState from "@/components/EmptyState";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/home")({
  ssr: false,
  head: () => ({ meta: [{ title: "Home — ReflectIQ Workspace" }] }),
  component: HomePage,
});

function HomePage() {
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [books, setBooks] = useState(null);
  const [booksError, setBooksError] = useState(null);
  const [assets, setAssets] = useState([]);
  const [assetsError, setAssetsError] = useState(null);
  const [unread, setUnread] = useState(0);
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [seeding, setSeeding] = useState(false);
  const [seedError, setSeedError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let alive = true;
    const term = debouncedQuery.trim();
    setBooks(null);
    setBooksError(null);

    const request = term
      ? backend.entities.Book.filter(
          { title: { $regex: term, $options: "i" } },
          { sort: "-updated_date", limit: 24 }
        )
      : backend.entities.Book.list({ sort: "-updated_date", limit: 24 });

    request
      .then((page) => {
        if (alive) setBooks(page.items);
      })
      .catch((error) => {
        if (alive) setBooksError(error?.message || "We couldn't load your books.");
      });

    return () => {
      alive = false;
    };
  }, [debouncedQuery, reloadKey]);

  useEffect(() => {
    let alive = true;
    setAssetsError(null);
    Promise.all([
      backend.entities.Asset.list({ sort: "-created_date", limit: 6 }),
      backend.entities.Notification.count({ read: false }),
    ])
      .then(([assetPage, unreadCount]) => {
        if (!alive) return;
        setAssets(assetPage.items);
        setUnread(unreadCount);
      })
      .catch((error) => {
        if (alive) setAssetsError(error?.message || "We couldn't load your files.");
      });
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  // The dashboard numbers and the chart series: book and chapter counts plus the
  // records themselves, bucketed by month for the last eight months.
  useEffect(() => {
    let alive = true;
    setStats(null);
    setStatsError(null);
    Promise.all([
      backend.entities.Book.count(),
      backend.entities.Chapter.count(),
      backend.entities.Book.list({ sort: "-updated_date", limit: 200 }),
      backend.entities.Chapter.list({ sort: "-created_date", limit: 200 }),
    ])
      .then(([bookCount, chapterCount, bookPage, chapterPage]) => {
        if (!alive) return;
        setStats({
          books: bookCount,
          chapters: chapterCount,
          words: bookPage.items.reduce((sum, book) => sum + (Number(book.word_count) || 0), 0),
          bookItems: bookPage.items,
          chapterItems: chapterPage.items,
        });
      })
      .catch((error) => {
        if (alive) setStatsError(error?.message || "We couldn't load your writing stats.");
      });
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  const handleAddSamples = async () => {
    setSeeding(true);
    setSeedError("");
    try {
      await addSampleBooks();
      toast.success("Sample books added");
      setReloadKey((key) => key + 1);
    } catch (error) {
      setSeedError(error?.message || "We couldn't add the sample books.");
    } finally {
      setSeeding(false);
    }
  };

  const searching = debouncedQuery.trim().length > 0;
  const retry = () => setReloadKey((key) => key + 1);

  return (
    <div className="space-y-4 pb-2">
      <HomeHeader user={user} />

      <MetricCards stats={stats} error={statsError} onRetry={retry} />

      <ActivityChart books={stats?.bookItems} chapters={stats?.chapterItems} />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <ContinueWriting
            books={books}
            error={booksError}
            onRetry={retry}
            query={query}
            onQueryChange={setQuery}
            searching={searching}
          >
            {searching ? (
              <EmptyState
                icon={Search}
                title="No books match that search"
                description={`Nothing in your library matches “${debouncedQuery.trim()}”. Try a shorter word or clear the search.`}
              >
                <Button
                  variant="outline"
                  onClick={() => setQuery("")}
                  className="h-11 rounded-xl border-line bg-surface px-4 text-sm font-semibold"
                >
                  Clear search
                </Button>
              </EmptyState>
            ) : (
              <div className="space-y-3">
                <EmptyState
                  icon={BookOpen}
                  title="Your first book starts here"
                  description="Create a book to begin, or add three clearly labelled sample books to explore the workspace."
                >
                  <Button asChild className="btn-brand h-11 rounded-xl px-4 text-sm font-semibold">
                    <Link to="/create">New book</Link>
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleAddSamples}
                    disabled={seeding}
                    className="h-11 rounded-xl border-line bg-surface px-4 text-sm font-semibold"
                  >
                    {seeding ? "Adding samples…" : "Add sample books"}
                  </Button>
                </EmptyState>
                {seedError && (
                  <p role="alert" className="text-sm text-destructive">
                    {seedError}
                  </p>
                )}
              </div>
            )}
          </ContinueWriting>

          <NextStepPanel books={books} />
        </div>

        <div className="lg:col-span-1">
          <ActivityList assets={assets} error={assetsError} unread={unread} />
        </div>
      </div>

      <AppLauncher />
    </div>
  );
}
