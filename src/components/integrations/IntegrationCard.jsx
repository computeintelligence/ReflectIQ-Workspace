import { Link } from "@tanstack/react-router";
import { Check, ChevronRight, Loader2 } from "lucide-react";
import IntegrationLogo from "@/components/integrations/IntegrationLogo";
import { cn } from "@/lib/utils";

// One app in a catalog grid. The whole card opens the app's detail page, where
// connecting, permissions and removal live.
export default function IntegrationCard({ app, connection, className }) {
  const connected = connection?.status === "ACTIVE";
  const pending = connection && !connected;

  return (
    <Link
      to="/integrations/$toolkit"
      params={{ toolkit: app.slug }}
      className={cn(
        "group flex flex-col rounded-2xl border border-line bg-surface p-3.5 transition hover:border-brand-violet/30 hover:shadow-soft",
        className
      )}
    >
      <span className="flex items-start gap-2.5">
        <IntegrationLogo app={app} className="h-9 w-9" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-sm font-semibold text-ink">{app.name}</span>
            <ChevronRight
              className="ml-auto h-3.5 w-3.5 shrink-0 text-ink-muted/60 transition group-hover:translate-x-0.5 group-hover:text-ink-muted"
              aria-hidden="true"
            />
          </span>
          <span className="block text-[11px] text-ink-muted">
            {app.noAuth ? "No account needed" : `${app.toolsCount} tools`}
          </span>
        </span>
      </span>

      <span className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-ink-muted">{app.description}</span>

      <span className="mt-3 flex items-center gap-1.5">
        {connected ? (
          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-700">
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Connected
          </span>
        ) : pending ? (
          <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/10 px-2 py-1 text-[11px] font-semibold text-amber-700">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            Waiting for authorization
          </span>
        ) : (
          <span className="text-[11px] font-medium text-ink-muted">View details</span>
        )}
      </span>
    </Link>
  );
}
