import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Trash2,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import {
  deleteComposioCustomApp,
  disconnectComposioApp,
  getComposioApp,
  listComposioAccess,
  listComposioConnectedApps,
  listComposioTools,
  setComposioAccess,
  startComposioConnection,
} from "@/lib/composio-fns";
import { prettyCategoryName } from "@/lib/integration-categories";
import IntegrationLogo from "@/components/integrations/IntegrationLogo";
import PermissionControls from "@/components/integrations/PermissionControls";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/integrations/$toolkit")({
  ssr: false,
  head: () => ({ meta: [{ title: "Integration — ReflectIQ Workspace" }] }),
  component: IntegrationDetailPage,
});

const TOOLS_PREVIEW = 12;

function IntegrationDetailPage() {
  const { toolkit } = Route.useParams();
  const navigate = useNavigate();
  const loadApp = useServerFn(getComposioApp);
  const loadConnected = useServerFn(listComposioConnectedApps);
  const loadTools = useServerFn(listComposioTools);
  const loadAccess = useServerFn(listComposioAccess);
  const saveAccess = useServerFn(setComposioAccess);
  const connect = useServerFn(startComposioConnection);
  const disconnect = useServerFn(disconnectComposioApp);
  const removeCustom = useServerFn(deleteComposioCustomApp);

  // The server functions are new on every render, so the effects read them from
  // here instead of depending on them and re-fetching in a loop.
  const api = useRef({});
  api.current = { loadApp, loadConnected, loadTools, loadAccess };

  const [app, setApp] = useState(null);
  const [appError, setAppError] = useState("");
  const [connections, setConnections] = useState([]);
  const [tools, setTools] = useState([]);
  const [access, setAccess] = useState("write");
  const [savingAccess, setSavingAccess] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState("");
  const [removing, setRemoving] = useState(false);
  const [showAllTools, setShowAllTools] = useState(false);

  const refreshConnections = useCallback(async () => {
    const apps = await api.current.loadConnected().catch(() => []);
    setConnections(apps.filter((connection) => connection.toolkit === toolkit));
  }, [toolkit]);

  useEffect(() => {
    let alive = true;
    setApp(null);
    setAppError("");
    api.current
      .loadApp({ data: { toolkitSlug: toolkit } })
      .then((detail) => alive && setApp(detail))
      .catch((error) => alive && setAppError(error?.message || "We couldn't load that integration."));
    api.current
      .loadTools({ data: { toolkitSlug: toolkit } })
      .then((list) => alive && setTools(list))
      .catch(() => alive && setTools([]));
    api.current
      .loadAccess()
      .then((rows) => {
        if (!alive) return;
        setAccess(rows.find((row) => row.toolkit === toolkit)?.access || "write");
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [toolkit]);

  useEffect(() => {
    refreshConnections();
  }, [refreshConnections]);

  const activeConnection = connections.find((connection) => connection.status === "ACTIVE");
  const pendingConnection = connections.find((connection) => connection.status !== "ACTIVE");

  const changeAccess = async (level) => {
    const previous = access;
    setAccess(level);
    setSavingAccess(true);
    try {
      await saveAccess({ data: { toolkitSlug: toolkit, access: level } });
      toast.success(
        level === "paused"
          ? "ReflectIQ won't use this app until you turn it back on."
          : level === "read"
            ? "ReflectIQ can now only read this app."
            : "ReflectIQ can now read and act in this app."
      );
    } catch (error) {
      setAccess(previous);
      toast.error(error?.message || "We couldn't save that permission.");
    } finally {
      setSavingAccess(false);
    }
  };

  const startConnect = async () => {
    setConnecting(true);
    try {
      const { redirectUrl } = await connect({ data: { toolkitSlug: toolkit } });
      // Same tab: the provider's callback brings the person straight back here.
      window.location.assign(redirectUrl);
    } catch (error) {
      toast.error(error?.message || "We couldn't start connecting this app.");
      setConnecting(false);
    }
  };

  const runDisconnect = async (connection) => {
    setDisconnecting(connection.id);
    try {
      await disconnect({ data: { connectedAccountId: connection.id, toolkitSlug: toolkit } });
      await refreshConnections();
      toast.success("App disconnected. ReflectIQ can no longer use it.");
    } catch (error) {
      toast.error(error?.message || "We couldn't disconnect that app.");
    } finally {
      setDisconnecting("");
    }
  };

  const runRemove = async () => {
    setRemoving(true);
    try {
      for (const connection of connections) {
        await disconnect({ data: { connectedAccountId: connection.id, toolkitSlug: toolkit } }).catch(() => {});
      }
      await removeCustom({ data: { toolkitSlug: toolkit } });
      toast.success("Custom integration removed.");
      navigate({ to: "/integrations" });
    } catch (error) {
      toast.error(error?.message || "We couldn't remove that integration.");
    } finally {
      setRemoving(false);
    }
  };

  if (appError) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <Link
          to="/integrations"
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted transition hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Integrations
        </Link>
        <div className="mt-3 rounded-[24px] border border-line bg-surface p-6 shadow-soft">
          <h1 className="text-lg font-semibold text-ink">We couldn't open that integration</h1>
          <p className="mt-1.5 text-sm text-ink-muted">{appError}</p>
          <Button asChild className="mt-4 h-10 rounded-xl px-4 text-xs font-semibold">
            <Link to="/integrations">Back to integrations</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!app) {
    return (
      <div className="mx-auto flex w-full max-w-3xl items-center gap-2 text-xs text-ink-muted">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        Loading integration…
      </div>
    );
  }

  const isCustom = app.type === "custom";
  const visibleTools = showAllTools ? tools : tools.slice(0, TOOLS_PREVIEW);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      <Link
        to="/integrations"
        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Integrations
      </Link>

      <section className="rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-start gap-4">
          <IntegrationLogo app={app} className="h-14 w-14 rounded-2xl" imageClassName="h-7 w-7" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">{app.name}</h1>
              {activeConnection && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-700">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Connected
                </span>
              )}
              {pendingConnection && !activeConnection && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/10 px-2 py-1 text-[11px] font-semibold text-amber-700">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Waiting for authorization
                </span>
              )}
              {isCustom && (
                <span className="rounded-lg bg-canvas px-2 py-1 text-[11px] font-semibold text-ink-muted">
                  Custom · workspace
                </span>
              )}
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{app.description || "No description yet."}</p>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {(app.categories || []).map((category) => (
                <Link
                  key={category.id || category.name}
                  to="/integrations/browse"
                  search={{ category: category.id }}
                  className="rounded-full border border-line px-2.5 py-1 text-[11px] font-medium text-ink-muted transition hover:border-brand-violet/30 hover:text-ink"
                >
                  {prettyCategoryName(category.name || category.id)}
                </Link>
              ))}
              {app.appUrl && (
                <a
                  href={app.appUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-[11px] font-medium text-ink-muted transition hover:border-brand-violet/30 hover:text-ink"
                >
                  Website
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
              {app.docsUrl && (
                <a
                  href={app.docsUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-[11px] font-medium text-ink-muted transition hover:border-brand-violet/30 hover:text-ink"
                >
                  Docs
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>

        <dl className="mt-5 grid gap-2.5 sm:grid-cols-3">
          <div className="rounded-2xl border border-line bg-canvas/40 p-3">
            <dt className="text-[11px] font-medium text-ink-muted">Tools</dt>
            <dd className="mt-0.5 text-lg font-semibold text-ink">{app.toolsCount}</dd>
          </div>
          <div className="rounded-2xl border border-line bg-canvas/40 p-3">
            <dt className="text-[11px] font-medium text-ink-muted">Triggers</dt>
            <dd className="mt-0.5 text-lg font-semibold text-ink">{app.triggersCount}</dd>
          </div>
          <div className="rounded-2xl border border-line bg-canvas/40 p-3">
            <dt className="text-[11px] font-medium text-ink-muted">Authentication</dt>
            <dd className="mt-0.5 truncate text-sm font-semibold text-ink">
              {app.noAuth ? "No account needed" : app.authScheme || "Composio-managed"}
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6">
        <div className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 text-ink-muted" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-semibold text-ink">Permissions</h2>
            <p className="mt-1 text-xs text-ink-muted">
              What ReflectIQ may do with {app.name}. This applies to the assistant only — it never widens the
              access your own account already has.
            </p>
          </div>
        </div>
        <div className="mt-3.5">
          <PermissionControls value={access} onChange={changeAccess} saving={savingAccess} />
        </div>
      </section>

      <section className="rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6">
        <h2 className="text-sm font-semibold text-ink">Connection</h2>
        {activeConnection ? (
          <div className="mt-3 space-y-2.5">
            {connections.map((connection) => (
              <div
                key={connection.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-canvas/40 p-3"
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    {connection.status === "ACTIVE" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    ) : (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-600" aria-hidden="true" />
                    )}
                    {connection.status === "ACTIVE" ? "Connected account" : "Waiting for authorization"}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                    {connection.toolkitName || connection.toolkit} · {connection.id}
                  </p>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="outline"
                      disabled={disconnecting === connection.id}
                      className="h-9 rounded-xl border-destructive/30 px-3 text-xs font-semibold text-destructive hover:bg-destructive/5"
                    >
                      {disconnecting === connection.id ? (
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      Disconnect
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="rounded-[24px]">
                    <AlertDialogHeader>
                      <AlertDialogTitle>Disconnect {app.name}?</AlertDialogTitle>
                      <AlertDialogDescription>
                        ReflectIQ stops using this app and the provider's access is revoked. You can connect it
                        again at any time.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel className="h-10 rounded-xl">Keep connected</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => runDisconnect(connection)}
                        className="h-10 rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Disconnect
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            ))}
            <Button
              onClick={startConnect}
              disabled={connecting}
              variant="outline"
              className="h-10 rounded-xl border-line bg-surface px-4 text-xs font-semibold text-ink"
            >
              {connecting ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              Reconnect a different account
            </Button>
          </div>
        ) : pendingConnection ? (
          <div className="mt-3 space-y-2.5">
            <p className="text-xs text-ink-muted">
              This app is waiting for you to finish signing in. Complete the provider's page, or start again.
            </p>
            <Button onClick={startConnect} disabled={connecting} className="h-10 rounded-xl px-4 text-xs font-semibold">
              {connecting ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              Finish connecting
            </Button>
          </div>
        ) : app.connectable || isCustom ? (
          <div className="mt-3">
            <p className="text-xs text-ink-muted">
              Connect your account and ReflectIQ can start using {app.name} for you.
            </p>
            <Button onClick={startConnect} disabled={connecting} className="mt-2.5 h-10 rounded-xl px-4 text-xs font-semibold">
              {connecting ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              {connecting ? "Opening…" : `Connect ${app.name}`}
            </Button>
          </div>
        ) : (
          <p className="mt-3 text-xs text-ink-muted">
            This app needs its own developer credentials before anyone can connect it. Add them in your Composio
            project, then come back here.
          </p>
        )}
      </section>

      <section className="rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-start gap-2">
            <Wrench className="mt-0.5 h-4 w-4 text-ink-muted" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-ink">What ReflectIQ can do</h2>
              <p className="mt-1 text-xs text-ink-muted">
                {tools.length > 0
                  ? `The actions this app exposes — ${tools.length} available.`
                  : "No tools are listed for this app yet."}
              </p>
            </div>
          </div>
          {tools.length > TOOLS_PREVIEW && (
            <button
              type="button"
              onClick={() => setShowAllTools((current) => !current)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-violet hover:underline"
            >
              {showAllTools ? "Show fewer" : `Show all ${tools.length}`}
              <ArrowUpRight className={cn("h-3 w-3 transition", showAllTools && "rotate-90")} aria-hidden="true" />
            </button>
          )}
        </div>

        {tools.length > 0 && (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {visibleTools.map((tool) => (
              <li key={tool.slug} className="rounded-2xl border border-line bg-canvas/40 p-3">
                <p className="truncate text-[11px] font-semibold text-ink">{tool.name}</p>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-ink-muted">
                  {tool.description || tool.slug}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {isCustom && (
        <section className="rounded-[24px] border border-destructive/25 bg-surface p-5 shadow-soft sm:p-6">
          <h2 className="text-sm font-semibold text-ink">Remove this integration</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Deleting removes this custom integration from the workspace and disconnects your account from it.
            This can't be undone.
          </p>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                disabled={removing}
                className="mt-3 h-10 rounded-xl border-destructive/30 px-4 text-xs font-semibold text-destructive hover:bg-destructive/5"
              >
                {removing ? (
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="mr-1.5 h-4 w-4" aria-hidden="true" />
                )}
                Remove integration
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="rounded-[24px]">
              <AlertDialogHeader>
                <AlertDialogTitle>Remove {app.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  The custom integration is deleted from the workspace and your connection to it is removed. You
                  can add it again later.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="h-10 rounded-xl">Keep it</AlertDialogCancel>
                <AlertDialogAction
                  onClick={runRemove}
                  className="h-10 rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Remove
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </section>
      )}
    </div>
  );
}
