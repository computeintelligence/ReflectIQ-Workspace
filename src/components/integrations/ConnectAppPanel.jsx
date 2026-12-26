import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Plug, Plus } from "lucide-react";
import { toast } from "sonner";
import { listComposioApps, startComposioConnection } from "@/lib/composio-fns";
import IntegrationLogo from "@/components/integrations/IntegrationLogo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// The picker both workspace pages show when the person hasn't chosen an app yet
// (or wants another one): the apps in one catalog category, each connectable in
// a click, with the full Integrations page one link away.
export default function ConnectAppPanel({ category, returnTo, heading, description, limit = 8 }) {
  const loadApps = useServerFn(listComposioApps);
  const connect = useServerFn(startComposioConnection);

  const api = useRef({});
  api.current = { loadApps, connect };

  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [connecting, setConnecting] = useState("");

  useEffect(() => {
    let alive = true;
    api.current
      .loadApps({ data: { search: "", category, cursor: "", limit } })
      .then((page) => alive && setApps(page.items || []))
      .catch((problem) => alive && setError(problem?.message || "We couldn't reach the app catalog."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [category, limit]);

  const startConnect = async (toolkitSlug) => {
    setConnecting(toolkitSlug);
    try {
      const { redirectUrl } = await api.current.connect({ data: { toolkitSlug, returnTo } });
      // Same tab: the provider brings the person straight back to this page.
      window.location.assign(redirectUrl);
    } catch (problem) {
      setConnecting("");
      toast.error(problem?.message || "That app couldn't be connected yet.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <div className="rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60 sm:p-8">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-surface text-ink shadow-soft ring-1 ring-line/60">
          <Plug className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-[22px] font-medium leading-tight tracking-[-0.02em] text-ink">{heading}</h2>
        <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-ink-muted">{description}</p>

        {loading && (
          <div className="mt-5 flex items-center gap-2 text-[13px] text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Looking up the apps you can connect…
          </div>
        )}

        {!loading && error && (
          <p className="mt-5 rounded-2xl bg-canvas/70 ring-1 ring-line/60 p-3 text-[12.5px] text-ink-muted">{error}</p>
        )}

        {!loading && !error && (
          <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {apps.map((app) => (
              <li key={app.slug}>
                <div className="flex items-center gap-3 rounded-2xl bg-canvas/60 p-3 ring-1 ring-line/60">
                  <IntegrationLogo app={app} className="h-10 w-10 bg-surface" imageClassName="h-6 w-6" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-ink">{app.name}</p>
                    <p className="truncate text-[11.5px] text-ink-muted">
                      {app.description || "Connect your account"}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!app.connectable || Boolean(connecting)}
                    onClick={() => startConnect(app.slug)}
                    className={cn("h-8 shrink-0 rounded-full text-[12px] font-medium")}
                  >
                    {connecting === app.slug ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                    )}
                    Connect
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-5 text-[12px] text-ink-muted">
          Every app you connect also shows on your{" "}
          <Link to="/integrations" className="font-medium text-ink underline-offset-4 hover:underline">
            Integrations page
          </Link>
          , where you set what ReflectIQ may do with it.
        </p>
      </div>
    </div>
  );
}
