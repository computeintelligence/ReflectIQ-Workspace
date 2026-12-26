import { useState } from "react";
import { ChevronRight, Loader2, RotateCcw, Square, X } from "lucide-react";
import StepIcon from "@/components/automations/StepIcon";
import RunStatus from "@/components/automations/RunStatus";
import { isActive } from "@/lib/automations/client";
import { ago, lasted, moment } from "@/lib/automations/time";
import { cn } from "@/lib/utils";

const isEmpty = (value) => value === null || value === undefined || (typeof value === "object" && !Object.keys(value).length);

function Data({ title, value }) {
  if (isEmpty(value)) return null;
  const text = value.shortened || JSON.stringify(value, null, 2);
  return (
    <div className="min-w-0 flex-1 basis-60">
      <p className="mb-1 text-[11.5px] font-semibold text-ink-muted">{title}</p>
      <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-canvas p-2.5 font-mono text-[11.5px] leading-relaxed text-ink">{text}</pre>
    </div>
  );
}

function StepRow({ step, onSelect }) {
  const [open, setOpen] = useState(step.status === "failed");
  return (
    <li className="border-b border-line/70 last:border-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          setOpen((shown) => !shown);
          onSelect(step.node_id);
        }}
        className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-canvas/70"
      >
        <ChevronRight className={cn("h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform", open && "rotate-90")} aria-hidden="true" />
        <StepIcon kind={step.kind} className="h-7 w-7 rounded-lg" />
        <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">
          {step.label}
          {step.iteration > 0 && <span className="font-normal text-ink-muted"> (item {step.iteration})</span>}
        </span>
        {step.attempts > 1 && <span className="shrink-0 text-[11.5px] text-ink-muted">{step.attempts} tries</span>}
        <span className="shrink-0 text-[11.5px] tabular-nums text-ink-muted">{lasted(step.duration_ms)}</span>
        <RunStatus status={step.status} iconOnly />
      </button>
      {open && (
        <div className="space-y-2 px-3 pb-3 pl-9">
          {step.error && <p className="break-words text-[12.5px] leading-snug text-destructive">{step.error}</p>}
          <div className="flex flex-wrap gap-3">
            <Data title="Went in" value={step.input} />
            <Data title="Came out" value={step.output} />
          </div>
          {!step.error && isEmpty(step.input) && isEmpty(step.output) && <p className="text-[12.5px] text-ink-muted">Nothing to show for this step.</p>}
        </div>
      )}
    </li>
  );
}

// Past runs on one side, and what each step of the chosen one did on the other.
export default function RunPanel({ runs, runsError, run, steps, onChoose, onSelectStep, onCancel, onRetry, busy, onClose }) {
  return (
    <section aria-label="Runs" className="flex h-[44%] min-h-[220px] shrink-0 flex-col border-t border-line bg-surface">
      <header className="flex h-11 shrink-0 items-center gap-2 border-b border-line px-3">
        <h2 className="text-[13px] font-semibold text-ink">Runs</h2>
        <div className="ml-auto flex items-center gap-1.5">
          {run && isActive(run.status) && (
            <button type="button" onClick={() => onCancel(run.id)} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-xs font-semibold text-ink hover:bg-canvas">
              <Square className="h-3.5 w-3.5" aria-hidden="true" /> Stop run
            </button>
          )}
          {run && !isActive(run.status) && (
            <button type="button" onClick={() => onRetry(run.id)} disabled={busy} title="Runs again with the same starting data" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-xs font-semibold text-ink hover:bg-canvas disabled:opacity-50">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Run again
            </button>
          )}
          <button type="button" onClick={onClose} aria-label="Close runs" className="grid h-8 w-8 place-items-center rounded-lg text-ink-muted hover:bg-canvas hover:text-ink"><X className="h-4 w-4" aria-hidden="true" /></button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
        <ul className="max-h-24 shrink-0 overflow-y-auto border-b border-line p-1.5 sm:max-h-none sm:w-56 sm:border-b-0 sm:border-r">
          {!runs && !runsError && <li className="p-2 text-[12.5px] text-ink-muted">Loading runs…</li>}
          {runsError && <li className="p-2 text-[12.5px] text-destructive">We couldn't load the runs.</li>}
          {runs?.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => onChoose(item.id)} aria-current={item.id === run?.id ? "true" : undefined} title={moment(item.created_date)} className={cn("flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12.5px]", item.id === run?.id ? "bg-canvas text-ink" : "text-ink-muted hover:bg-canvas/70")}>
                <RunStatus status={item.status} iconOnly />
                <span className="min-w-0 flex-1 truncate">{ago(item.created_date)}</span>
                {item.is_test && <span className="shrink-0 text-[11px]">Test</span>}
              </button>
            </li>
          ))}
          {runs && !runs.length && <li className="p-2 text-[12.5px] leading-snug text-ink-muted">No runs yet. Press Test to try it.</li>}
        </ul>

        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">
          {run?.status === "waiting" && run.resume_at && <p className="px-3 pt-3 text-[12.5px] text-ink-muted">Waiting until {moment(run.resume_at)}.</p>}
          {run?.status === "failed" && run.error && !steps?.some((step) => step.status === "failed") && <p className="px-3 pt-3 text-[12.5px] text-destructive">{run.error}</p>}
          {run?.status === "cancelled" && run.error && <p className="px-3 pt-3 text-[12.5px] text-ink-muted">{run.error}</p>}
          {run && !steps && <p className="flex items-center gap-2 p-3 text-[12.5px] text-ink-muted"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />Loading steps…</p>}
          {run && steps && (
            <ol>
              {steps.map((step) => (
                <StepRow key={`${step.id}:${step.status === "failed"}`} step={step} onSelect={onSelectStep} />
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
