import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Check, ChevronRight, LayoutGrid, Loader2, Plug, Search } from "lucide-react";
import { toast } from "sonner";
import {
  listComposioAccess,
  listComposioApps,
  listComposioConnectedApps,
} from "@/lib/composio-fns";
import { FEATURED_CATEGORIES } from "@/lib/integration-categories";
import AddCustomIntegrationDialog from "@/components/integrations/AddCustomIntegrationDialog";
import IntegrationCard from "@/components/integrations/IntegrationCard";
import IntegrationLogo from "@/components/integrations/IntegrationLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authed/integrations/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Integrations — ReflectIQ Workspace" }] }),
  validateSearch: (search) => ({
    connected: typeof search.connected === "string" ? search.connected : undefined,
  }),
  component: IntegrationsPage,
});

const ACCESS_LABELS = { write: "Read & write", read: "Read only", paused: "Paused" };

function IntegrationsPage() {
  const navigate = useNavigate();
  const { connected: justConnected } = Route.useSearch();
  const loadConnected = useServerFn(listComposioConnectedApps);
  const loadAccess = useServerFn(listComposioAccess);
  const loadApps = useServerFn(listComposioApps);

  // The server functions are re-created on every render, so effects read them
  // from here instead of listing them as dependencies (which would re-run them).
  const api = useRef({});
  api.current = { loadConnected, loadAccess, loadApps };

  const [connections, setConnections] = useState(null);
  const [access, setAccess] = useState(new Map());
  const [connectionsError, setConnectionsError] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [results, setResults] = useState(null);
  const [resultsTotal, setResultsTotal] = useState(0);
  const [searching, setSearching] = useState(false);
  const [featured, setFeatured] = useState(null);
  const [featuredError, setFeaturedError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const refreshConnections = useCallback(async () => {
    try {
      const [apps, levels] = await Promise.all([api.current.loadConnected(), api.current.loadAccess()]);
      setConnections(apps);
      setAccess(new Map(levels.map((row) => [row.toolkit, row.access])));
      setConnectionsError("");
    } catch (error) {
      setConnections([]);
      setConnectionsError(error?.message || "We couldn't read your connected apps.");
    }
  }, []);

  useEffect(() => {
    refreshConnections();
  }, [refreshConnections]);

  // Coming back from a provider's sign-in: the callback lands here with the app
  // that was just authorized, so it can be confirmed and cleared from the URL.
  useEffect(() => {
    if (!justConnected) return;
    refreshConnections();
    toast.success(
      justConnected === "custom" ? "Your custom integration is ready." : "App connected. ReflectIQ can use it now."
    );
    navigate({ to: "/integrations", search: {}, replace: true });
  }, [justConnected, navigate, refreshConnections]);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!search) {
      setResults(null);
      setResultsTotal(0);
      return undefined;
    }
    let alive = true;
    setSearching(true);
    api.current
      .loadApps({ data: { search, limit: 12 } })
      .then((page) => {
        if (!alive) return;
        setResults(page.items);
        setResultsTotal(page.totalItems);
      })
      .catch((error) => {
        if (!alive) return;
        setResults([]);
        toast.error(error?.message || "We couldn't search the catalog.");
      })
      .finally(() => alive && setSearching(false));
    return () => {
      alive = false;
    };
  }, [search]);

  // Each featured category is previewed with its first few apps; the rest of the
  // category lives behind its own page.
  useEffect(() => {
    let alive = true;
    setFeatured(null);
    Promise.all(
      FEATURED_CATEGORIES.map((category) =>
        api.current
          .loadApps({ data: { category: category.id, limit: 3 } })
          .then((page) => [category.id, page])
          .catch(() => [category.id, { items: [], totalItems: 0 }])
      )
    )
      .then((entries) => {
        if (alive) setFeatured(new Map(entries));
      })
      .catch(() => alive && setFeaturedError("We couldn't load the app categories."));
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  const connectionFor = useMemo(() => {
    const map = new Map();
    for (const connection of connections || []) {
      if (!map.has(connection.toolkit)) map.set(connection.toolkit, connection);
    }
    return map;
  }, [connections]);

  const activeCount = (connections || []).filter((connection) => connection.status === "ACTIVE").length;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Integrations</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-ink-muted">
            Connect the apps you already use. ReflectIQ can then read them and act in them for you — send an
            email, reply to a thread, add a calendar event — whenever you ask.
          </p>
        </div>
        <AddCustomIntegrationDialog onCreated={() => setReloadKey((key) => key + 1)} />
      </div>

      {connectionsError && <p className="text-xs text-red-600">{connectionsError}</p>}

      <section className="rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-ink">Your connected apps</h2>
            <p className="mt-1 text-xs text-ink-muted">
              {connections === null
                ? "Checking what you have connected…"
                : activeCount > 0
                  ? `${activeCount} app${activeCount === 1 ? "" : "s"} connected`
                  : connections.length > 0
                    ? "Waiting for authorization"
                    : "Nothing connected yet — pick an app below to start."}
            </p>
          </div>
          <Link
            to="/integrations/browse"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-violet hover:underline"
          >
            Browse everything
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {connections === null ? (
          <div className="mt-4 flex items-center gap-2 text-xs text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Loading…
          </div>
        ) : connections.length === 0 ? (
          <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-dashed border-line p-4 text-xs text-ink-muted">
            <Plug className="h-4 w-4 shrink-0" aria-hidden="true" />
            Connected apps show up here, with the permissions you give them.
          </div>
        ) : (
          <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {connections.map((connection) => {
              const level = access.get(connection.toolkit) || "write";
              const active = connection.status === "ACTIVE";
              return (
                <li key={connection.id}>
                  <Link
                    to="/integrations/$toolkit"
                    params={{ toolkit: connection.toolkit }}
                    className="flex items-center gap-2.5 rounded-2xl border border-line bg-surface p-3 transition hover:border-brand-violet/30 hover:shadow-soft"
                  >
                    <IntegrationLogo app={{ logo: connection.logo }} className="h-9 w-9" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">
                        {connection.toolkitName || connection.toolkit}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-muted">
                        {active ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                            {ACCESS_LABELS[level] || "Read & write"}
                          </>
                        ) : (
                          <>
                            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                            Waiting for authorization
                          </>
                        )}
                      </span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search Gmail, Calendar, Notion, Sheets…"
            aria-label="Search integrations"
            className="h-11 rounded-xl border-line bg-surface pl-9 text-sm"
          />
        </div>

        {searching && (
          <div className="mt-4 flex items-center gap-2 text-xs text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Searching the catalog…
          </div>
        )}

        {search && results && !searching && (
          <div className="mt-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-ink">
                {resultsTotal} result{resultsTotal === 1 ? "" : "s"} for “{search}”
              </p>
              {resultsTotal > results.length && (
                <Link
                  to="/integrations/browse"
                  search={{ q: search }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-violet hover:underline"
                >
                  View all results
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
            {results.length === 0 ? (
              <p className="mt-3 text-xs text-ink-muted">
                No app matches that. Try another name, or add your own custom integration.
              </p>
            ) : (
              <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {results.map((app) => (
                  <li key={app.slug}>
                    <IntegrationCard app={app} connection={connectionFor.get(app.slug)} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      <section className="rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-ink">Browse by category</h2>
            <p className="mt-1 text-xs text-ink-muted">
              Business tools, everyday work apps and the technical ones — all from the Composio catalog.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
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
            <Button
              asChild
              variant="outline"
              className="h-10 rounded-xl border-line bg-surface px-3.5 text-xs font-semibold text-ink"
            >
              <Link to="/integrations/browse">
                All integrations
                <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>

        {featuredError && <p className="mt-4 text-xs text-red-600">{featuredError}</p>}

        {!featured && !featuredError && (
          <div className="mt-4 flex items-center gap-2 text-xs text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Loading categories…
          </div>
        )}

        <div className="mt-5 space-y-6">
          {FEATURED_CATEGORIES.map((category) => {
            const page = featured?.get(category.id);
            const items = page?.items || [];
            return (
              <div key={category.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="text-[13px] font-semibold text-ink">{category.label}</h3>
                    <p className="text-[11px] text-ink-muted">{category.description}</p>
                  </div>
                  <Link
                    to="/integrations/browse"
                    search={{ category: category.id }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-violet hover:underline"
                  >
                    View more
                    {page?.totalItems ? ` (${page.totalItems})` : ""}
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
                {page && items.length === 0 ? (
                  <p className="mt-2 text-[11px] text-ink-muted">Nothing in this category yet.</p>
                ) : (
                  <ul className="mt-2.5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {(page ? items : [null, null, null]).map((app, index) =>
                      app ? (
                        <li key={app.slug}>
                          <IntegrationCard app={app} connection={connectionFor.get(app.slug)} />
                        </li>
                      ) : (
                        <li
                          key={`skeleton-${index}`}
                          className="h-[104px] animate-pulse rounded-2xl border border-line bg-canvas/60"
                        />
                      )
                    )}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6">
        <h2 className="text-sm font-semibold text-ink">How ReflectIQ uses them</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
          Every connected app has its own permission level — read only, read &amp; write, or paused. Open an app
          to see what it can do, change its permissions, or disconnect it. Custom integrations you add stay
          private to your account.
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {["Read & write", "Read only", "Paused"].map((label) => (
            <span
              key={label}
              className="rounded-lg bg-canvas px-2 py-1 text-[11px] font-semibold text-ink-muted"
            >
              {label}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
