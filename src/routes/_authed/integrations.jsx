import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, Plug, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import { listComposioApps, listComposioConnections, startComposioConnection } from "@/lib/composio-fns";
import ToolRunner from "@/components/integrations/ToolRunner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/integrations")({
  ssr: false,
  head: () => ({ meta: [{ title: "Integrations — ReflectIQ Workspace" }] }),
  component: IntegrationsPage,
});

function IntegrationsPage() {
  const loadApps = useServerFn(listComposioApps);
  const loadConnections = useServerFn(listComposioConnections);
  const connect = useServerFn(startComposioConnection);

  const [apps, setApps] = useState(null);
  const [appsError, setAppsError] = useState("");
  const [connections, setConnections] = useState([]);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [connecting, setConnecting] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const refreshConnections = useCallback(
    async (announce = false) => {
      if (announce) setRefreshing(true);
      try {
        setConnections(await loadConnections());
      } catch (error) {
        if (announce) toast.error(error?.message || "We couldn't read your connected apps.");
      } finally {
        if (announce) setRefreshing(false);
      }
    },
    [loadConnections]
  );

  useEffect(() => {
    refreshConnections();
  }, [refreshConnections]);

  // The connect page opens in another tab, so the list is re-read when the person
  // comes back instead of polling for a connection that may never be authorized.
  useEffect(() => {
    const onFocus = () => refreshConnections();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refreshConnections]);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let alive = true;
    setApps(null);
    setAppsError("");
    loadApps({ data: { search } })
      .then((list) => alive && setApps(list))
      .catch((error) => alive && setAppsError(error?.message || "We couldn't load the app catalog."));
    return () => {
      alive = false;
    };
  }, [loadApps, search]);

  const connected = new Map(connections.map((connection) => [connection.toolkit, connection]));
  const activeCount = connections.filter((connection) => connection.status === "ACTIVE").length;

  const startConnect = async (app) => {
    setConnecting(app.slug);
    try {
      const { redirectUrl } = await connect({ data: { toolkitSlug: app.slug } });
      window.open(redirectUrl, "_blank", "noopener,noreferrer");
      toast.success(`Finish connecting ${app.name} in the new tab, then come back here.`);
    } catch (error) {
      toast.error(error?.message || `We couldn't start connecting ${app.name}.`);
    } finally {
      setConnecting("");
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Integrations</h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Connect the apps you already use, then let ReflectIQ read and act on them for you.
        </p>
      </div>

      <ToolRunner connections={connections} />

      <section className="rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-ink">Apps</h2>
            <p className="mt-1 text-xs text-ink-muted">
              {activeCount > 0
                ? `${activeCount} connected`
                : connections.length > 0
                  ? "Waiting for authorization"
                  : "Nothing connected yet — pick an app to start."}
            </p>
          </div>
          <Button
            onClick={() => refreshConnections(true)}
            disabled={refreshing}
            variant="outline"
            className="h-10 rounded-xl border-line bg-surface px-3 text-xs font-semibold text-ink"
          >
            {refreshing ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
            )}
            Refresh
          </Button>
        </div>

        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search Gmail, Calendar, Notion, Sheets…"
            className="h-11 rounded-xl border-line bg-surface pl-9 text-sm"
          />
        </div>

        {appsError && <p className="mt-4 text-xs text-red-600">{appsError}</p>}

        {!apps && !appsError && (
          <div className="mt-4 flex items-center gap-2 text-xs text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Loading apps…
          </div>
        )}

        <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {(apps || []).map((app) => {
            const account = connected.get(app.slug);
            const isConnected = account?.status === "ACTIVE";
            const pending = account && !isConnected;
            return (
              <li
                key={app.slug}
                className="flex flex-col rounded-2xl border border-line bg-surface p-3.5 transition hover:shadow-soft"
              >
                <div className="flex items-start gap-2.5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-surface">
                    {app.logo ? (
                      <img src={app.logo} alt="" className="h-5 w-5 object-contain" loading="lazy" />
                    ) : (
                      <Plug className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{app.name}</p>
                    <p className="text-[11px] text-ink-muted">
                      {app.noAuth ? "No account needed" : `${app.toolsCount} tools`}
                    </p>
                  </div>
                </div>

                <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-ink-muted">{app.description}</p>

                <div className="mt-3">
                  {isConnected ? (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-700">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Connected
                    </span>
                  ) : pending ? (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-2 py-1 text-[11px] font-semibold text-amber-700">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      Waiting for authorization
                    </span>
                  ) : app.connectable ? (
                    <Button
                      onClick={() => startConnect(app)}
                      disabled={connecting === app.slug}
                      variant="outline"
                      className={cn("h-9 w-full rounded-xl border-line bg-surface px-3 text-xs font-semibold text-ink")}
                    >
                      {connecting === app.slug ? (
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : null}
                      Connect
                    </Button>
                  ) : (
                    <p className="text-[11px] text-ink-muted">Needs your own app credentials.</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
