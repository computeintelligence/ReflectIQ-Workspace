import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Inbox } from "lucide-react";
import { backend } from "@/api/backend";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import EmptyState from "@/components/EmptyState";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/forms/$fileId_/responses")({
  ssr: false,
  head: () => ({ meta: [{ title: "Form responses — ReflectIQ Workspace" }] }),
  component: ResponsesPage,
});

function cell(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function ResponsesPage() {
  const { fileId } = Route.useParams();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    backend.entities.FormResponse.filter({ form_id: fileId }, { sort: "-created_date", limit: 200 })
      .then((page) => alive && setRows(page.items || []))
      .catch((loadError) => alive && setError(loadError?.message || "We couldn't load the responses."));
    return () => {
      alive = false;
    };
  }, [fileId]);

  const columns = Array.from(
    new Set((rows || []).flatMap((row) => Object.keys(row.data || {})))
  ).slice(0, 12);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link
          to="/forms/$fileId"
          params={{ fileId }}
          aria-label="Back to the form"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </Link>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink">Responses</h1>
          <p className="text-xs text-ink-muted">
            {rows ? `${rows.length} ${rows.length === 1 ? "response" : "responses"}` : "Loading…"}
          </p>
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

      {rows?.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-muted/60">
                <th className="whitespace-nowrap px-3 py-2 text-xs font-semibold text-ink">Submitted</th>
                {columns.map((column) => (
                  <th key={column} className="whitespace-nowrap px-3 py-2 text-xs font-semibold text-ink">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-line last:border-0">
                  <td className="whitespace-nowrap px-3 py-2 text-xs text-ink-muted">
                    {new Date(row.created_date).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  {columns.map((column) => (
                    <td key={column} className="max-w-[16rem] truncate px-3 py-2 text-ink">
                      {cell((row.data || {})[column])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}