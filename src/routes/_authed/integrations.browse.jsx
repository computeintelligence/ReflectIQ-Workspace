import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, LayoutGrid, Loader2, Search } from "lucide-react";
import { listComposioApps } from "@/lib/composio-fns";
import { ALL_CATEGORIES, categoryLabel } from "@/lib/integration-categories";
import PageHero from "@/components/PageHero";
import IntegrationCard from "@/components/integrations/IntegrationCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/integrations/browse")({
  ssr: false,
  head: () => ({ meta: [{ title: "All integrations — ReflectIQ Workspace" }] }),
  validateSearch: (search) => ({
    category: typeof search.category === "string" ? search.category : "",
    q: typeof search.q === "string" ? search.q : "",
  }),
  component: BrowsePage,
});

const PAGE_SIZE = 24;

function BrowsePage() {
  const navigate = useNavigate();
  const { category, q } = Route.useSearch();
  const loadApps = useServerFn(listComposioApps);

  // Re-created every render, so the effects below read it from here rather than
  // depending on it (which would re-fetch on every render).
  const api = useRef({});
  api.current = { loadApps };

  const [query, setQuery] = useState(q);
  const [search, setSearch] = useState(q);
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setItems([]);
    setCursor(null);
    setError("");
    api.current
      .loadApps({ data: { category, search, limit: PAGE_SIZE } })
      .then((page) => {
        if (!alive) return;
        setItems(page.items);
        setCursor(page.nextCursor);
        setTotal(page.totalItems);
      })
      .catch((loadError) => {
        if (!alive) return;
        setError(loadError?.message || "We couldn't load the catalog.");
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [category, search]);

  const loadMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await api.current.loadApps({ data: { category, search, cursor, limit: PAGE_SIZE } });
      setItems((current) => [...current, ...page.items]);
      setCursor(page.nextCursor);
      setTotal(page.totalItems);
    } catch (loadError) {
      setError(loadError?.message || "We couldn't load more apps.");
    } finally {
      setLoadingMore(false);
    }
  };

  const heading = category
    ? { title: categoryLabel(category) }
    : search
      ? { lead: "Results for", title: `“${search}”` }
      : { lead: "All", title: "integrations" };

  return (
    <div className="w-full space-y-6">
      <div>
        <Link
          to="/integrations"
          className="mb-1 inline-flex items-center gap-1.5 text-[12.5px] text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
          Integrations
        </Link>
        <PageHero
          {...heading}
          subtitle={loading ? "Loading the catalog…" : `${total.toLocaleString("en-US")} apps in this list`}
        >
          <Button
            asChild
            variant="outline"
            className="h-10 rounded-full border-line bg-surface px-4 text-[13px] font-medium text-ink"
          >
            <Link to="/integrations/categories">
              <LayoutGrid strokeWidth={1.6} aria-hidden="true" />
              All categories
            </Link>
          </Button>
        </PageHero>
      </div>

      <section className="rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60 sm:p-6">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            strokeWidth={1.6}
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search every app in the catalog…"
            aria-label="Search all integrations"
            className="h-11 rounded-full border-line bg-surface pl-11 text-sm"
          />
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => navigate({ to: "/integrations/browse", search: { category: "", q: "" } })}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-2 text-[12px] font-medium transition",
              !category
                ? "border-ink bg-ink text-surface"
                : "border-line bg-surface text-ink-muted hover:border-ink/25 hover:text-ink"
            )}
          >
            All apps
          </button>
          {ALL_CATEGORIES.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() =>
                navigate({ to: "/integrations/browse", search: { category: option.id, q: "" } })
              }
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-2 text-[12px] font-medium transition",
                category === option.id
                  ? "border-ink bg-ink text-surface"
                  : "border-line bg-surface text-ink-muted hover:border-ink/25 hover:text-ink"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        {error && <p className="mt-4 text-xs text-destructive">{error}</p>}

        {loading ? (
          <div className="mt-4 flex items-center gap-2 text-xs text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Loading apps…
          </div>
        ) : items.length === 0 ? (
          <p className="mt-4 text-xs text-ink-muted">
            Nothing matches that yet. Try another search, another category, or add a custom integration.
          </p>
        ) : (
          <>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((app) => (
                <li key={app.slug}>
                  <IntegrationCard app={app} />
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center justify-center">
              {cursor ? (
                <Button
                  onClick={loadMore}
                  disabled={loadingMore}
                  variant="outline"
                  className="h-10 rounded-full border-line bg-surface px-4 text-xs font-medium text-ink"
                >
                  {loadingMore ? (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : null}
                  {loadingMore ? "Loading…" : `Load more (${items.length} of ${total})`}
                </Button>
              ) : (
                <p className="text-[11px] text-ink-muted">That's every app in this list.</p>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
