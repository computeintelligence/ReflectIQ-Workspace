import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, ArrowRight, Copy, Loader2, MoreHorizontal, Play, Plus, Search, Trash2, Workflow } from "lucide-react";
import { toast } from "sonner";
import EmptyState from "@/components/EmptyState";
import PageHero, { HERO_BUTTON } from "@/components/PageHero";
import RunStatus from "@/components/automations/RunStatus";
import StepIcon from "@/components/automations/StepIcon";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { runAutomation, setAutomationActive } from "@/lib/automation-fns";
import { stepOf } from "@/lib/automations/catalog";
import { createAutomation, deleteAutomation, isActive, keys, listAutomations, listRuns, weekStats } from "@/lib/automations/client";
import { reachableFrom, triggerOf } from "@/lib/automations/graph";
import { describeSchedule } from "@/lib/automations/schedule";
import { TEMPLATES } from "@/lib/automations/templates";
import { ago, moment } from "@/lib/automations/time";
import { cn } from "@/lib/utils";

const LATE_MS = 5 * 60000;

function startsWhen(graph) {
  const trigger = triggerOf(graph)?.data;
  if (!trigger) return "No trigger yet";
  return trigger.kind === "trigger.schedule" ? describeSchedule(trigger.config) : stepOf(trigger.kind)?.label;
}

function KindChain({ kinds }) {
  const shown = kinds.slice(0, 5);
  return (
    <span className="flex items-center gap-1" aria-hidden="true">
      {shown.map((kind, index) => (
        <StepIcon key={`${kind}-${index}`} kind={kind} className="h-7 w-7 rounded-lg" />
      ))}
      {kinds.length > shown.length && <span className="pl-1 text-xs font-semibold text-ink-muted">+{kinds.length - shown.length}</span>}
    </span>
  );
}

const orderedKinds = (graph) => {
  const trigger = triggerOf(graph);
  const live = trigger ? reachableFrom(graph, [trigger.id]) : new Set(graph.nodes.map((node) => node.id));
  return graph.nodes.filter((node) => live.has(node.id)).sort((a, b) => a.position.y - b.position.y).map((node) => node.data.kind);
};

function AutomationRow({ automation, busy, onActive, onRun, onDuplicate, onDelete }) {
  const { id, name, graph, active, last_status, last_run_at, next_run_at, published_at, trigger_kind, trigger_state } = automation;
  return (
    <li className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-0 hover:bg-canvas/60 sm:gap-4">
      <Link to="/automations/$automationId" params={{ automationId: id }} className="flex min-w-0 flex-1 flex-wrap items-center gap-x-5 gap-y-2">
        <span className="min-w-0 flex-1 basis-52">
          <span className="block truncate text-sm font-semibold text-ink">{name}</span>
          <span className="mt-0.5 block truncate text-[12.5px] text-ink-muted">
            {startsWhen(graph)}
            {active && trigger_kind === "trigger.schedule" && next_run_at && `, next ${moment(next_run_at)}`}
          </span>
          {active && trigger_state?.error && <span className="mt-0.5 block truncate text-[12.5px] text-destructive">Mailbox check failed: {trigger_state.error}</span>}
        </span>
        <span className="hidden lg:block"><KindChain kinds={orderedKinds(graph)} /></span>
        <span className="flex w-36 items-center gap-2 text-[12.5px] text-ink-muted">
          {last_run_at ? (
            <>
              <RunStatus status={last_status} iconOnly /> {ago(last_run_at)}
            </>
          ) : published_at ? "Not run yet" : "Draft"}
        </span>
      </Link>
      <Switch checked={active} disabled={busy} onCheckedChange={onActive} aria-label={`${active ? "Turn off" : "Turn on"} ${name}`} />
      <DropdownMenu>
        <DropdownMenuTrigger aria-label={`More for ${name}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-ink-muted hover:bg-canvas hover:text-ink">
          <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {published_at && <DropdownMenuItem onSelect={onRun}><Play className="mr-2 h-4 w-4" aria-hidden="true" /> Run now</DropdownMenuItem>}
          <DropdownMenuItem onSelect={onDuplicate}><Copy className="mr-2 h-4 w-4" aria-hidden="true" /> Duplicate</DropdownMenuItem>
          <DropdownMenuItem onSelect={onDelete} className="text-destructive focus:text-destructive"><Trash2 className="mr-2 h-4 w-4" aria-hidden="true" /> Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}

function RunHistory() {
  const { data: runs, isPending, isError, refetch } = useQuery({
    queryKey: keys.runs(),
    queryFn: () => listRuns(null, 60),
    refetchInterval: (query) => (query.state.data?.some((run) => isActive(run.status)) ? 4000 : 20000),
  });
  if (isPending) return <p className="p-4 text-[13px] text-ink-muted">Loading runs…</p>;
  if (isError) return <p className="p-4 text-[13px] text-ink-muted">We couldn't load the runs. <button type="button" onClick={() => refetch()} className="font-semibold text-primary">Try again</button></p>;
  if (!runs.length) return <p className="p-4 text-[13px] text-ink-muted">Nothing has run yet. Runs are kept here for 30 days.</p>;
  return (
    <ul>
      {runs.map((run) => (
        <li key={run.id} className="border-b border-line last:border-0">
          <Link to="/automations/$automationId" params={{ automationId: run.automation_id }} search={{ run: run.id }} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-canvas/60">
            <RunStatus status={run.status} className="w-24" />
            <span className="min-w-0 flex-1 basis-48">
              <span className="block truncate text-[13.5px] font-medium text-ink">{run.automations?.name}</span>
              {run.error && <span className="block truncate text-[12.5px] text-destructive">{run.error}</span>}
            </span>
            <span className="text-[12.5px] text-ink-muted" title={moment(run.created_date)}>{run.is_test ? "Test, " : ""}{ago(run.created_date)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function AutomationsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const activeCall = useServerFn(setAutomationActive);
  const runCall = useServerFn(runAutomation);
  const [tab, setTab] = useState("list");
  const [query, setQuery] = useState("");
  const [deleting, setDeleting] = useState(null);
  const { data: automations, isPending, isError, refetch } = useQuery({ queryKey: keys.all, queryFn: listAutomations, refetchInterval: 30000 });
  const { data: stats } = useQuery({ queryKey: [...keys.all, "stats"], queryFn: weekStats });
  const refresh = () => queryClient.invalidateQueries({ queryKey: keys.all });

  const create = useMutation({
    mutationFn: createAutomation,
    onSuccess: ({ id }) => {
      refresh();
      navigate({ to: "/automations/$automationId", params: { automationId: id } });
    },
    onError: (error) => toast.error(error.message),
  });
  const toggle = useMutation({
    mutationFn: ({ id, active }) => activeCall({ data: { id, active } }),
    onSuccess: (_, { active }) => toast.success(active ? "Turned on." : "Turned off."),
    onError: (error) => toast.error(error.message),
    onSettled: refresh,
  });
  const runNow = (id) => {
    toast.promise(
      runCall({ data: { id, runId: crypto.randomUUID() } }).finally(refresh).then(({ status }) => {
        if (status === "failed") throw new Error("The run failed. Open Run history to see why.");
        return status;
      }),
      { loading: "Running…", success: (status) => (status === "succeeded" ? "The run finished." : "The run is under way."), error: (error) => error.message }
    );
  };
  const remove = useMutation({
    mutationFn: ({ id }) => deleteAutomation(id),
    onSuccess: () => toast.success("Automation deleted."),
    onError: (error) => toast.error(error.message),
    onSettled: refresh,
  });

  const shown = (automations || []).filter((item) => item.name.toLowerCase().includes(query.trim().toLowerCase()));
  const late = (automations || []).some((item) => item.active && item.next_run_at && Date.now() - new Date(item.next_run_at) > LATE_MS);
  const live = (automations || []).filter((item) => item.active).length;
  const finished = stats ? stats.succeeded + stats.failed : 0;

  return (
    <div className="space-y-6">
      <PageHero icon={Workflow} title="Automations" subtitle="Connect your forms, documents, email and apps, and let the routine work happen by itself.">
        <Button onClick={() => create.mutate({ name: "Untitled automation" })} disabled={create.isPending} className={HERO_BUTTON}>
          {create.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" /> : <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />}
          New automation
        </Button>
      </PageHero>

      {late && (
        <p role="alert" className="flex items-start gap-2.5 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-[13px] leading-relaxed text-ink">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          Some scheduled runs are late: the background runner can't reach the app. They will catch up once it can.
        </p>
      )}

      {automations?.length > 0 && (
        <p className="text-[13px] text-ink-muted">
          <span className="font-semibold text-ink">{live} live</span>
          {stats && (
            <>
              {" · "}
              {stats.runs} {stats.runs === 1 ? "run" : "runs"} in the last 7 days
              {finished > 0 && ` · ${Math.round((stats.succeeded / finished) * 100)}% succeeded`}
            </>
          )}
        </p>
      )}

      {isPending && <div className="h-48 animate-pulse rounded-3xl bg-muted" aria-label="Loading automations" />}
      {isError && (
        <EmptyState icon={AlertTriangle} title="We couldn't load your automations" description="Check your connection, then try again.">
          <Button onClick={() => refetch()}>Try again</Button>
        </EmptyState>
      )}

      {automations?.length > 0 && (
        <section aria-label="Your automations" className="overflow-hidden rounded-3xl border border-line bg-surface shadow-soft">
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2.5">
            <div role="tablist" className="flex gap-1">
              {[["list", "Your automations"], ["runs", "Run history"]].map(([id, label]) => (
                <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("h-9 rounded-xl px-3 text-[13px] font-semibold transition-colors", tab === id ? "bg-canvas text-ink" : "text-ink-muted hover:text-ink")}>
                  {label}
                </button>
              ))}
            </div>
            {tab === "list" && automations.length > 5 && (
              <label className="relative ml-auto">
                <span className="sr-only">Search automations</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search" className="h-9 w-48 rounded-xl border border-line bg-canvas pl-9 pr-3 text-[13px] text-ink outline-none focus:border-primary" />
              </label>
            )}
          </div>
          {tab === "runs" ? (
            <RunHistory />
          ) : (
            <ul>
              {shown.map((automation) => (
                <AutomationRow
                  key={automation.id}
                  automation={automation}
                  busy={toggle.isPending && toggle.variables.id === automation.id}
                  onActive={(active) => toggle.mutate({ id: automation.id, active })}
                  onRun={() => runNow(automation.id)}
                  onDuplicate={() => create.mutate({ name: `${automation.name} copy`, description: automation.description, graph: automation.graph })}
                  onDelete={() => setDeleting(automation)}
                />
              ))}
              {!shown.length && <li className="p-4 text-[13px] text-ink-muted">No automation is called “{query}”.</li>}
            </ul>
          )}
        </section>
      )}

      <section aria-labelledby="automation-templates">
        <h2 id="automation-templates" className="text-lg font-bold tracking-tight text-ink">{automations?.length ? "Start from a template" : "Pick a template to begin"}</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {TEMPLATES.map((template) => (
            <li key={template.id}>
              <button
                type="button"
                disabled={create.isPending}
                onClick={() => create.mutate({ name: template.name, description: template.description, graph: template.build() })}
                className="group flex h-full w-full flex-col rounded-2xl border border-line bg-surface p-4 text-left shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lift disabled:opacity-60"
              >
                <KindChain kinds={template.kinds} />
                <span className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-ink">
                  {template.name}
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden="true" />
                </span>
                <span className="mt-1 text-[12.5px] leading-relaxed text-ink-muted">{template.description}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <AlertDialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>It stops running at once, and its run history is deleted too. This can't be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction onClick={() => remove.mutate(deleting)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
