import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, BarChart3, ChevronLeft, ChevronRight, Download, Inbox, Printer, RefreshCw, Search, Table2, Trash2, User } from "lucide-react";
import { toast } from "sonner";
import { deleteFormResponses, listFormResponses } from "@/lib/office-fns";
import { downloadCsv, submittedAt } from "@/lib/forms/form-export";
import { fieldLabel } from "@/components/forms/form-schema";
import { formatAnswer } from "@/lib/forms/form-logic";
import Answer from "@/components/forms/responses/Answer";
import Summary from "@/components/forms/responses/Summary";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import EmptyState from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/forms/$fileId_/responses")({
  ssr: false,
  head: () => ({ meta: [{ title: "Form responses — ReflectIQ Workspace" }] }),
  component: ResponsesPage,
});

// How often the page looks for answers submitted since it was opened.
const REFRESH_MS = 20000;
const PERIODS = [["all", "Any time"], ["1", "Last 24 hours"], ["7", "Last 7 days"], ["30", "Last 30 days"]];
const VIEWS = [["summary", "Summary", BarChart3], ["table", "Table", Table2], ["single", "One by one", User]];

function ResponsesPage() {
  const { fileId } = Route.useParams();
  const loadResponses = useServerFn(listFormResponses);
  const removeResponses = useServerFn(deleteFormResponses);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [view, setView] = useState("summary");
  const [query, setQuery] = useState("");
  const [period, setPeriod] = useState("all");
  const [openId, setOpenId] = useState(null);
  const [picked, setPicked] = useState([]);
  const [removing, setRemoving] = useState(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const next = await loadResponses({ data: { fileId } });
      if (!alive.current) return;
      setResult(next);
      setError(null);
    } catch (problem) {
      if (alive.current) setError(problem?.message || "We couldn't load the responses.");
    } finally {
      if (alive.current) setRefreshing(false);
    }
  }, [fileId, loadResponses]);

  useEffect(() => {
    setResult(null);
    setOpenId(null);
    load();
  }, [load]);

  // Answers arrive while the page is open, so it looks again on its own, only
  // while the tab is in front of someone.
  useEffect(() => {
    const look = () => document.visibilityState === "visible" && load();
    const timer = setInterval(look, REFRESH_MS);
    document.addEventListener("visibilitychange", look);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, [load]);

  const all = useMemo(() => result?.responses || [], [result]);
  // The questions the form asks, in its own order, then anything answered under
  // a question the form no longer has.
  const columns = useMemo(() => {
    const asked = (result?.components || []).map((component, index) => ({ ...component, label: fieldLabel(component, index) }));
    const known = new Set(asked.map((component) => component.key));
    const gone = [...new Set(all.flatMap((row) => Object.keys(row.data)))].filter((key) => !known.has(key));
    return [...asked, ...gone.map((key) => ({ key, type: "textfield", label: `${key} (removed)` }))];
  }, [result, all]);

  const rows = useMemo(() => {
    const words = query.trim().toLowerCase();
    const since = period === "all" ? 0 : Date.now() - Number(period) * 86400000;
    return all.filter((row) => new Date(row.created_date).getTime() >= since && (!words || columns.some((column) => formatAnswer(column, row.data[column.key]).toLowerCase().includes(words))));
  }, [all, columns, query, period]);

  const scored = Boolean(result?.settings?.quiz?.on);
  const at = Math.max(rows.findIndex((row) => row.id === openId), 0);
  const current = rows[at];

  const remove = async () => {
    const ids = removing;
    setRemoving(null);
    try {
      // The server takes 200 at a time.
      for (let from = 0; from < ids.length; from += 200) await removeResponses({ data: { fileId, ids: ids.slice(from, from + 200) } });
      setPicked([]);
      setOpenId(null);
      await load();
      toast.success(ids.length === 1 ? "Response deleted" : `${ids.length} responses deleted`);
    } catch (problem) {
      toast.error(problem?.message || "We couldn't delete that.");
      load();
    }
  };

  const outline = "h-10 rounded-xl border-line text-[13px]";
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <Link to="/forms/$fileId" params={{ fileId }} aria-label="Back to the form" className="flex h-10 w-10 items-center justify-center rounded-xl text-ink-muted hover:bg-muted hover:text-ink"><ArrowLeft className="h-4 w-4" aria-hidden="true" /></Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-xl font-bold tracking-tight text-ink">{result?.title || "Responses"}</h1>
          <p className="text-[13px] text-ink-muted">{result ? `${result.total} ${result.total === 1 ? "response" : "responses"}${result.total > all.length ? `, newest ${all.length} shown` : ""}` : "Loading…"}</p>
        </div>
        <Button variant="outline" onClick={load} disabled={refreshing} className={outline}><RefreshCw className={cn("mr-1.5 h-4 w-4", refreshing && "animate-spin")} aria-hidden="true" />Refresh</Button>
        <Button onClick={() => downloadCsv(result.title, columns, rows, scored)} disabled={!rows.length} className="btn-brand h-10 rounded-full px-4 text-[13px]"><Download className="mr-1.5 h-4 w-4" aria-hidden="true" />Download CSV</Button>
      </div>

      {error && !result && <ErrorState title="We couldn't load the responses" message={error} />}
      {!error && !result && <LoadingState rows={3} label="Loading responses" />}
      {result && !all.length && (
        <EmptyState icon={Inbox} title="No responses yet" description="Share the form's link. Answers appear here as soon as someone submits.">
          <Button asChild className="btn-brand h-11 rounded-full px-4 text-sm font-semibold"><Link to="/forms/$fileId" params={{ fileId }}>Back to the form</Link></Button>
        </EmptyState>
      )}

      {all.length > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <div role="tablist" aria-label="View" className="flex gap-1 rounded-xl border border-line bg-surface p-1">
              {VIEWS.map(([id, label, Icon]) => (
                <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => setView(id)} className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold", view === id ? "bg-brand-violet text-white" : "text-ink-muted hover:text-ink")}><Icon className="h-4 w-4" aria-hidden="true" />{label}</button>
              ))}
            </div>
            <label className="relative ml-auto w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search answers" aria-label="Search answers" className="h-10 w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-[13.5px] text-ink outline-none focus:border-brand-violet/50" />
            </label>
            <select value={period} onChange={(event) => setPeriod(event.target.value)} aria-label="Period" className="h-10 rounded-xl border border-line bg-surface px-2.5 text-[13px] text-ink">{PERIODS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
          </div>

          {!rows.length && <p className="rounded-2xl border border-dashed border-line py-12 text-center text-[13.5px] text-ink-muted">No response matches. Clear the search or choose a longer period.</p>}
          {rows.length > 0 && view === "summary" && <Summary columns={columns} rows={rows} scored={scored} />}

          {rows.length > 0 && view === "table" && (
            <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-soft">
              {picked.length > 0 && (
                <div className="flex items-center gap-3 border-b border-line bg-brand-violet/5 px-4 py-2 text-[13px] text-ink">
                  {picked.length} selected
                  <Button variant="ghost" onClick={() => setRemoving(picked)} className="h-8 rounded-lg px-2 text-[13px] text-destructive hover:text-destructive"><Trash2 className="mr-1.5 h-4 w-4" aria-hidden="true" />Delete</Button>
                </div>
              )}
              <div className="max-h-[70svh] overflow-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="sticky top-0 z-10 bg-canvas">
                    <tr className="border-b border-line">
                      <th className="w-10 px-3 py-2.5"><input type="checkbox" aria-label="Select all" checked={picked.length === rows.length} onChange={(event) => setPicked(event.target.checked ? rows.map((row) => row.id) : [])} className="h-4 w-4 accent-[hsl(var(--brand-violet))]" /></th>
                      <th className="whitespace-nowrap px-3 py-2.5 font-semibold text-ink">Submitted</th>
                      {scored && <th className="px-3 py-2.5 font-semibold text-ink">Score</th>}
                      {columns.map((column) => <th key={column.key} className="max-w-[16rem] truncate whitespace-nowrap px-3 py-2.5 font-semibold text-ink">{column.label}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.id} onClick={() => { setOpenId(row.id); setView("single"); }} className="cursor-pointer border-b border-line last:border-0 hover:bg-canvas/70">
                        <td className="px-3 py-2.5" onClick={(event) => event.stopPropagation()}><input type="checkbox" aria-label={`Select the response from ${submittedAt(row)}`} checked={picked.includes(row.id)} onChange={(event) => setPicked((now) => (event.target.checked ? [...now, row.id] : now.filter((id) => id !== row.id)))} className="h-4 w-4 accent-[hsl(var(--brand-violet))]" /></td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-ink-muted">{submittedAt(row)}</td>
                        {scored && <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-ink">{row.meta.max ? `${row.meta.score} / ${row.meta.max}` : "–"}</td>}
                        {columns.map((column) => <td key={column.key} className="max-w-[16rem] truncate px-3 py-2.5 text-ink">{formatAnswer(column, row.data[column.key]) || "–"}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {current && view === "single" && (
            <article className="rounded-2xl border border-line bg-surface shadow-soft print:border-0 print:shadow-none">
              <header className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3">
                <div className="flex items-center gap-1 print:hidden">
                  <Button variant="ghost" size="icon" aria-label="Newer response" disabled={at === 0} onClick={() => setOpenId(rows[at - 1].id)}><ChevronLeft className="h-4 w-4" aria-hidden="true" /></Button>
                  <span className="text-[13px] tabular-nums text-ink">{at + 1} of {rows.length}</span>
                  <Button variant="ghost" size="icon" aria-label="Older response" disabled={at === rows.length - 1} onClick={() => setOpenId(rows[at + 1].id)}><ChevronRight className="h-4 w-4" aria-hidden="true" /></Button>
                </div>
                <p className="text-[13px] text-ink-muted">Submitted {submittedAt(current, true)}{scored && current.meta.max ? ` · scored ${current.meta.score} of ${current.meta.max}` : ""}</p>
                <div className="ml-auto flex gap-1 print:hidden">
                  <Button variant="ghost" onClick={() => window.print()} className="h-9 rounded-lg px-2.5 text-[13px]"><Printer className="mr-1.5 h-4 w-4" aria-hidden="true" />Print</Button>
                  <Button variant="ghost" onClick={() => setRemoving([current.id])} className="h-9 rounded-lg px-2.5 text-[13px] text-destructive hover:text-destructive"><Trash2 className="mr-1.5 h-4 w-4" aria-hidden="true" />Delete</Button>
                </div>
              </header>
              <dl className="divide-y divide-line px-5">
                {columns.map((column) => (
                  <div key={column.key} className="grid gap-1 py-3.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-6">
                    <dt className="text-[13px] font-medium text-ink-muted">{column.label}</dt>
                    <dd className="text-[14px] leading-relaxed text-ink"><Answer component={column} value={current.data[column.key]} /></dd>
                  </div>
                ))}
              </dl>
            </article>
          )}
        </>
      )}

      <AlertDialog open={Boolean(removing)} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {removing?.length === 1 ? "this response" : `${removing?.length} responses`}?</AlertDialogTitle>
            <AlertDialogDescription>The answers and any files sent with them are removed. This can't be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Keep</AlertDialogCancel>
            <AlertDialogAction onClick={remove} className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
