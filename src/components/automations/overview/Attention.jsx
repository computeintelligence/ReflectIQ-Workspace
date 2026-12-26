import { Link } from "@tanstack/react-router";
import { ChevronRight, CircleCheck } from "lucide-react";
import { PANEL, problemOf } from "@/components/automations/helpers";
import { cn } from "@/lib/utils";

export default function Attention({ automations }) {
  const items = automations.map((automation) => ({ ...automation, problem: problemOf(automation) })).filter((item) => item.problem);
  return (
    <section aria-labelledby="needs-attention" className={cn(PANEL, "flex min-w-0 flex-col p-5")}>
      <h2 id="needs-attention" className="flex items-center justify-between text-[15px] font-medium text-ink">
        Needs attention
        {items.length > 0 && <span className="rounded-full bg-destructive/10 px-2.5 py-0.5 text-[12.5px] tabular-nums text-destructive">{items.length}</span>}
      </h2>
      {items.length ? (
        <ul className="-mx-2 mt-3 max-h-44 overflow-y-auto">
          {items.map(({ id, name, problem }) => (
            <li key={id}>
              <Link to="/automations/$automationId" params={{ automationId: id }} className="flex items-center gap-2 rounded-2xl px-2 py-2 transition-colors hover:bg-muted">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] text-ink">{name}</span>
                  <span className="block truncate text-[12.5px] text-ink-muted" title={problem}>{problem}</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid flex-1 place-items-center content-center gap-2 py-6 text-center text-[13px] text-ink-muted">
          <CircleCheck className="h-6 w-6 text-emerald-600" strokeWidth={1.6} aria-hidden="true" />
          Nothing needs fixing
        </div>
      )}
    </section>
  );
}
