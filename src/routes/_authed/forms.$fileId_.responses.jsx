import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ChevronDown, Download, Inbox, RefreshCw } from "lucide-react";
import { listFormResponses } from "@/lib/office-fns";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import EmptyState from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/forms/$fileId_/responses")({
  ssr: false,
  head: () => ({ meta: [{ title: "Form responses — ReflectIQ Workspace" }] }),
  component: ResponsesPage,
});

// How often the page looks for answers submitted since it was opened.
const REFRESH_MS = 20000;

// How many question columns the table shows; a form longer than this keeps its
// full answers in the detail card.
const MAX_COLUMNS = 30;

// A stored answer is often the choice's value rather than the words the person
// read, so each answer is shown with the label the form offered.
function labelOf(column, value) {
  const option = (column?.options || []).find((item) => String(item.value) === String(value));
  return option ? option.label : value;
}

function answerOf(value, column) {
  if (value === null || value === undefined || value === "") return "";
  if (Array.isArray(value)) return value.map((item) => labelOf(column, item)).join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(labelOf(column, value));
}

function cell(value, column) {
  return answerOf(value, column) || "—";
}

function submittedAt(row, withYear) {
  const date = new Date(row.created_date);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    ...(withYear ? { year: "numeric" } : {}),
    hour: "2-digit",
    minute: "2-digit",
  });
}

// One CSV field: quoted only when it has to be, with quotes doubled the way the
// format asks, so a comma in an answer cannot shift the columns.
function csvField(value) {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function fileName(title) {
  const slug = String(title || "form")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${slug || "form"}-responses.csv`;
}

function ResponsesPage() {
  const { fileId } = Route.useParams();
  const loadResponses = useServerFn(listFormResponses);
  const [rows, setRows] = useState(null);
  const [fields, setFields] = useState([]);
  const [formTitle, setFormTitle] = useState("");
  const [total, setTotal] = useState(0);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [openId, setOpenId] = useState(null);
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
      const result = await loadResponses({ data: { fileId } });
      if (!alive.current) return;
      const nextRows = result?.responses || [];
      setRows(nextRows);
      setFields(result?.fields || []);
      setFormTitle(result?.title || "");
      setTotal(Number(result?.total) || nextRows.length);
      setError(null);
    } catch (problem) {
      if (alive.current) setError(problem?.message || "We couldn't load the responses.");
    } finally {
      if (alive.current) setRefreshing(false);
    }
  }, [fileId, loadResponses]);

  // Opening the page, and opening another form's responses, starts from scratch.
  useEffect(() => {
    setRows(null);
    setOpenId(null);
    load();
  }, [load]);

  // Answers arrive while the page is open, so it looks again on its own — only
  // while the tab is in front of someone.
  useEffect(() => {
    const look = () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      load();
    };
    const timer = setInterval(look, REFRESH_MS);
    document.addEventListener("visibilitychange", look);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, [load]);

  // The questions the form asks, in its own order, then anything answered under
  // a key the form no longer has.
  const answered = new Set((rows || []).flatMap((row) => Object.keys(row.data || {})));
  const columns = [
    ...fields.filter((field) => field.key),
    ...[...answered]
      .filter((key) => !fields.some((field) => field.key === key))
      .map((key) => ({ key, label: key, options: [] })),
  ].slice(0, MAX_COLUMNS);

  const download = () => {
    if (!rows?.length) return;
    const lines = [
      ["Submitted", ...columns.map((column) => column.label)].map(csvField).join(","),
      ...rows.map((row) =>
        [submittedAt(row, true), ...columns.map((column) => answerOf((row.data || {})[column.key], column))]
          .map(csvField)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName(formTitle);
    link.click();
    URL.revokeObjectURL(url);
  };

  const count = rows === null ? 0 : Math.max(total, rows.length);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          to="/forms/$fileId"
          params={{ fileId }}
          aria-label="Back to the form"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </Link>
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-ink">Responses</h1>
          <p className="truncate text-xs text-ink-muted">
            {rows === null
              ? "Loading…"
              : `${formTitle ? `${formTitle} · ` : ""}${count} ${count === 1 ? "response" : "responses"}`}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button
            variant="outline"
            onClick={load}
            disabled={refreshing}
            className="h-10 rounded-xl border-line text-xs font-semibold"
          >
            <RefreshCw
              className={cn("mr-1.5 h-3.5 w-3.5", refreshing && "animate-spin")}
              aria-hidden="true"
            />
            Refresh
          </Button>
          <Button
            onClick={download}
            disabled={!rows?.length}
            className="btn-brand h-10 rounded-xl px-4 text-xs font-semibold"
          >
            <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Download CSV
          </Button>
        </div>
      </div>

      {error && <ErrorState title="We couldn't load the responses" message={error} />}
      {!error && rows === null && <LoadingState rows={3} label="Loading responses" />}

      {!error && rows?.length === 0 && (
        <EmptyState
          icon={Inbox}
          title="No responses yet"
          description="Share the form link — answers appear here as soon as someone submits."
        >
          <Button asChild className="btn-brand h-11 rounded-xl px-4 text-sm font-semibold">
            <Link to="/forms/$fileId" params={{ fileId }}>
              Back to the form
            </Link>
          </Button>
        </EmptyState>
      )}

      {/* A refresh that fails leaves the answers already on screen in place. */}
      {rows?.length > 0 && (
        <>
          <p className="text-[11px] text-ink-muted">
            {count > rows.length ? `Showing the newest ${rows.length} of ${count} responses. ` : ""}
            Click a response to read every answer in full. The page refreshes itself every 20 seconds.
          </p>

          <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-muted/60">
                  <th className="whitespace-nowrap px-3 py-2 text-xs font-semibold text-ink">Submitted</th>
                  {columns.map((column) => (
                    <th key={column.key} className="whitespace-nowrap px-3 py-2 text-xs font-semibold text-ink">
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const open = openId === row.id;
                  return (
                    <Fragment key={row.id}>
                      <tr
                        onClick={() => setOpenId(open ? null : row.id)}
                        className={cn(
                          "cursor-pointer border-b border-line transition-colors hover:bg-muted/40",
                          open && "bg-muted/40"
                        )}
                      >
                        <td className="whitespace-nowrap px-3 py-2 text-xs text-ink-muted">
                          <span className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              aria-expanded={open}
                              aria-label={open ? "Hide this response" : "Show this response in full"}
                              className="grid h-5 w-5 place-items-center rounded text-ink-muted hover:bg-canvas hover:text-ink"
                            >
                              <ChevronDown
                                className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")}
                                aria-hidden="true"
                              />
                            </button>
                            {submittedAt(row)}
                          </span>
                        </td>
                        {columns.map((column) => (
                          <td key={column.key} className="max-w-[16rem] truncate px-3 py-2 text-ink">
                            {cell((row.data || {})[column.key], column)}
                          </td>
                        ))}
                      </tr>

                      {open && (
                        <tr className="border-b border-line bg-canvas/40 last:border-0">
                          <td colSpan={columns.length + 1} className="px-3 py-3">
                            <div className="rounded-xl border border-line bg-surface p-3 shadow-soft">
                              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                                Submitted {submittedAt(row, true)}
                              </p>
                              {columns.length === 0 ? (
                                <p className="mt-2 text-[12.5px] text-ink-muted">This response has no answers.</p>
                              ) : (
                                <dl className="mt-2 grid gap-2 sm:grid-cols-2">
                                  {columns.map((column) => (
                                    <div key={column.key} className="rounded-lg bg-canvas/60 px-2.5 py-2">
                                      <dt className="text-[11px] font-semibold text-ink-muted">{column.label}</dt>
                                      <dd className="mt-0.5 whitespace-pre-wrap break-words text-[12.5px] leading-relaxed text-ink">
                                        {cell((row.data || {})[column.key], column)}
                                      </dd>
                                    </div>
                                  ))}
                                </dl>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
