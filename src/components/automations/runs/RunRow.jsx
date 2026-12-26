import { Link, useNavigate } from "@tanstack/react-router";
import { CircleStop, MoreHorizontal, RotateCcw, SquareArrowOutUpRight } from "lucide-react";
import { howLong, runTime } from "@/components/automations/helpers";
import RunStatus from "@/components/automations/RunStatus";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { isActive } from "@/lib/automations/client";
import { ago, moment } from "@/lib/automations/time";

const ICON = { className: "mr-2.5 h-4 w-4", strokeWidth: 1.6, "aria-hidden": true };

export default function RunRow({ run, name, onAgain, onStop }) {
  const navigate = useNavigate();
  const target = { to: "/automations/$automationId", params: { automationId: run.automation_id }, search: { run: run.id } };
  const active = isActive(run.status);
  const duration = howLong(runTime(run));
  const when = `${run.is_test ? "Test, " : ""}${ago(run.created_date)}`;
  return (
    <li className="flex items-center gap-2 px-4 py-3 transition-colors hover:bg-canvas/70 sm:px-5">
      <Link {...target} className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1 rounded-xl sm:flex-nowrap">
        <RunStatus status={run.status} className="w-24 font-medium" />
        <span className="order-last min-w-0 flex-1 basis-full sm:order-none sm:basis-0">
          <span className="block truncate text-[13.5px] font-medium text-ink">{name}</span>
          {run.error && <span className="block truncate text-[12.5px] text-destructive" title={run.error}>{run.error}</span>}
        </span>
        <span className="hidden w-24 shrink-0 text-[12.5px] tabular-nums text-ink-muted sm:block">{duration || (active ? "In progress" : "–")}</span>
        <span className="ml-auto shrink-0 text-[12.5px] text-ink-muted sm:ml-0 sm:w-32" title={moment(run.created_date)}>
          {when}
          {duration && <span className="sm:hidden">, took {duration}</span>}
        </span>
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger aria-label={`More for this run of ${name}`} title="More" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-muted hover:text-ink data-[state=open]:bg-muted">
          <MoreHorizontal className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40 rounded-2xl border-line bg-surface p-1.5">
          <DropdownMenuItem className="rounded-xl text-[13px]" onSelect={() => navigate(target)}><SquareArrowOutUpRight {...ICON} /> Open run</DropdownMenuItem>
          {active
            ? <DropdownMenuItem className="rounded-xl text-[13px] text-destructive focus:text-destructive" onSelect={onStop}><CircleStop {...ICON} /> Stop</DropdownMenuItem>
            : <DropdownMenuItem className="rounded-xl text-[13px]" onSelect={onAgain}><RotateCcw {...ICON} /> Run again</DropdownMenuItem>}
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
