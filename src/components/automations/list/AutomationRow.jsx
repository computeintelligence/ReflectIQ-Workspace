import { Link } from "@tanstack/react-router";
import { orderedKinds, startsWhen } from "@/components/automations/helpers";
import KindChain from "@/components/automations/KindChain";
import RowMenu from "@/components/automations/list/RowMenu";
import RunStatus from "@/components/automations/RunStatus";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { settingsOf } from "@/lib/automations/settings";
import { ago, moment } from "@/lib/automations/time";
import { cn } from "@/lib/utils";

export const CHECKBOX = "relative h-[18px] w-[18px] rounded-[6px] border-ink-muted/50 shadow-none before:absolute before:-inset-2.5 [&_svg]:h-3.5 [&_svg]:w-3.5";

function LastRun({ automation, className }) {
  const { last_run_at, last_status, published_at } = automation;
  return (
    <span className={cn("items-center gap-1.5 text-[12.5px] text-ink-muted", className)}>
      {last_run_at ? <><RunStatus status={last_status} iconOnly /> {ago(last_run_at)}</> : published_at ? "Not run yet" : "Draft"}
    </span>
  );
}

export default function AutomationRow({ automation, selected, busy, actions, onSelect, onDialog }) {
  const { id, name, graph, active, next_run_at, trigger_kind, trigger_state } = automation;
  const kinds = orderedKinds(graph);
  const { labels } = settingsOf(graph);
  return (
    <li className={cn("flex items-center gap-3 px-4 py-3.5 transition-colors sm:px-5", selected ? "bg-brand-violet/[0.06]" : "hover:bg-canvas/70")}>
      <Checkbox checked={selected} onCheckedChange={(checked) => onSelect(id, checked === true)} aria-label={`Select ${name}`} className={CHECKBOX} />
      <Link to="/automations/$automationId" params={{ automationId: id }} className="flex min-w-0 flex-1 items-center gap-4 rounded-xl">
        <KindChain kinds={kinds} className="hidden w-[136px] shrink-0 md:flex" />
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate text-[14px] font-medium text-ink">{name}</span>
            {labels.slice(0, 2).map((label) => <span key={label} className="hidden max-w-28 shrink-0 truncate rounded-full bg-muted px-2 py-0.5 text-[11.5px] text-ink-muted sm:block">{label}</span>)}
            {labels.length > 2 && <span className="hidden shrink-0 text-[11.5px] text-ink-muted sm:block" title={labels.slice(2).join(", ")}>+{labels.length - 2}</span>}
          </span>
          <span className="mt-0.5 block truncate text-[12.5px] text-ink-muted">
            {startsWhen(graph)}
            {active && trigger_kind === "trigger.schedule" && next_run_at && `, next ${moment(next_run_at)}`}
          </span>
          {active && trigger_state?.error && <span className="mt-0.5 block truncate text-[12.5px] text-destructive" title={trigger_state.error}>Mailbox check failed: {trigger_state.error}</span>}
          <LastRun automation={automation} className="mt-1 flex sm:hidden" />
        </span>
        <LastRun automation={automation} className="hidden w-[124px] shrink-0 sm:flex" />
      </Link>
      <Switch checked={active} disabled={busy} onCheckedChange={(next) => actions.toggle.mutate({ id, active: next })} aria-label={`${active ? "Turn off" : "Turn on"} ${name}`} />
      <RowMenu automation={automation} actions={actions} onDialog={onDialog} />
    </li>
  );
}
