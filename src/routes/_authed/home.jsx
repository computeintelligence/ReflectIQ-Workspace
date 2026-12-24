import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Plus, Search, Upload } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { useAuth } from "@/lib/AuthContext";
import { addSampleBooks } from "@/lib/books";
import HomeHeader from "@/components/home/HomeHeader";
import AppLauncher from "@/components/home/AppLauncher";
import BookCard from "@/components/home/BookCard";
import NextStepPanel from "@/components/home/NextStepPanel";
import RecentFiles from "@/components/home/RecentFiles";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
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

  return (
    <div className="-mx-4 -mt-4 sm:-mx-6 md:-mt-5 xl:-mx-7">
      <HomeHeader user={user} unread={unread} query={query} onQueryChange={setQuery} />

      <div className="mx-auto w-full max-w-[1180px] space-y-6 px-4 pt-6 sm:px-6 xl:px-7">
        <AppLauncher />

        <section aria-labelledby="books-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="books-heading" className="text-[15px] font-bold text-ink">
              {searching ? "Search results" : "Recently opened"}
            </h2>
            <div className="flex items-center gap-2">
              <Link to="/books" className="mr-1 text-xs font-semibold text-brand-violet hover:underline">
                View all
              </Link>
              <Button asChild className="btn-brand h-9 rounded-lg px-3 text-[12px] font-semibold">
                <Link to="/create">
                  <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  New book
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-9 rounded-lg border-line bg-surface px-3 text-[12px] font-semibold text-ink"
              >
                <Link to="/import">
                  <Upload className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  Import
                </Link>
              </Button>
            </div>
          </div>

          {booksError ? (
            <ErrorState
              title="We couldn't load your books"
              message={booksError}
              onRetry={() => setReloadKey((key) => key + 1)}
            />
          ) : books === null ? (
            <LoadingState rows={3} label="Loading your books" />
          ) : books.length === 0 ? (
            searching ? (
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
            )
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {books.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          )}
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          {books?.length > 0 && <NextStepPanel books={books} />}
          <RecentFiles assets={assets} error={assetsError} />
        </div>
      </div>
    </div>
  );
}