import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, LayoutGrid, Loader2, Search } from "lucide-react";
import { listComposioApps } from "@/lib/composio-fns";
import { ALL_CATEGORIES, categoryLabel } from "@/lib/integration-categories";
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

  const title = category ? categoryLabel(category) : search ? `Results for “${search}”` : "All integrations";

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            to="/integrations"
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted transition hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Integrations
          </Link>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h1>
          <p className="mt-1 text-xs text-ink-muted">
            {loading ? "Loading the catalog…" : `${total.toLocaleString("en-US")} apps in this list`}
          </p>
        </div>
        <Button
          asChild
          variant="outline"
          className="h-10 rounded-xl border-line bg-surface px-3.5 text-xs font-semibold text-ink"
        >
          <Link to="/integrations/categories">
            <LayoutGrid className="mr-1.5 h-4 w-4" aria-hidden="true" />
            All categories
          </Link>
        </Button>
      </div>

      <section className="rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search every app in the catalog…"
            aria-label="Search all integrations"
            className="h-11 rounded-xl border-line bg-surface pl-9 text-sm"
          />
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => navigate({ to: "/integrations/browse", search: { category: "", q: "" } })}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition",
              !category
                ? "border-brand-violet/40 bg-brand-violet/10 text-brand-violet"
                : "border-line text-ink-muted hover:border-brand-violet/25 hover:text-ink"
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
                "shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition",
                category === option.id
                  ? "border-brand-violet/40 bg-brand-violet/10 text-brand-violet"
                  : "border-line text-ink-muted hover:border-brand-violet/25 hover:text-ink"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        {error && <p className="mt-4 text-xs text-red-600">{error}</p>}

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
                  className="h-10 rounded-xl border-line bg-surface px-4 text-xs font-semibold text-ink"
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
