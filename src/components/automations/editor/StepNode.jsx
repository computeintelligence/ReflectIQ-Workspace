import { memo } from "react";
import { Handle, Position } from "@xyflow/react";
import { AlertCircle, AlertTriangle, Plus } from "lucide-react";
import StepIcon from "@/components/automations/StepIcon";
import RunStatus from "@/components/automations/RunStatus";
import { useEditor } from "@/components/automations/editor/editor-context";
import { exitsOf, isTrigger, stepOf, summaryOf } from "@/lib/automations/catalog";
import { NODE_WIDTH } from "@/lib/automations/build";
import { describeSchedule } from "@/lib/automations/schedule";
import { cn } from "@/lib/utils";

// Handles are generous touch targets around a small dot.
const HANDLE = "!h-3 !w-3 !border-2 !border-surface !bg-ink-muted after:absolute after:-inset-2.5 after:content-['']";

function StepNode({ id, data, selected }) {
  const { problems, statuses, usedExits, openPicker, readOnly } = useEditor();
  const problem = problems.find((item) => item.nodeId === id && item.level === "error") || problems.find((item) => item.nodeId === id);
  const status = statuses[id];
  const exits = exitsOf({ data });
  const summary = data.kind === "trigger.schedule" ? describeSchedule(data.config) : summaryOf(data);

  return (
    <div
      style={{ width: NODE_WIDTH }}
      className={cn(
        "relative rounded-2xl border bg-surface p-3 shadow-soft transition-shadow",
        selected ? "border-primary ring-4 ring-primary/15" : "border-line hover:shadow-lift",
        status === "running" && "border-primary",
        status === "succeeded" && !selected && "border-emerald-500/60",
        status === "failed" && !selected && "border-destructive/60"
      )}
    >
      {!isTrigger(data.kind) && <Handle type="target" position={Position.Top} className={HANDLE} />}

      <div className={cn("flex items-center gap-2.5", data.disabled && "opacity-45")}>
        <StepIcon kind={data.kind} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold leading-tight text-ink">{data.label || stepOf(data.kind)?.label}</p>
          <p className="mt-1 truncate text-[11.5px] leading-tight text-ink-muted">{data.disabled ? "Turned off" : summary}</p>
        </div>
        {status ? (
          <RunStatus status={status} iconOnly />
        ) : (
          problem && (
            <span title={problem.message} className={problem.level === "error" ? "text-destructive" : "text-amber-600"}>
              {problem.level === "error" ? <AlertCircle className="h-4 w-4" aria-hidden="true" /> : <AlertTriangle className="h-4 w-4" aria-hidden="true" />}
              <span className="sr-only">{problem.message}</span>
            </span>
          )
        )}
      </div>

      {exits.map((exit, index) => {
        const left = `${((index + 0.5) / exits.length) * 100}%`;
        return (
          <div key={exit.id}>
            <Handle id={exit.id} type="source" position={Position.Bottom} style={{ left }} className={HANDLE} />
            {exit.label && (
              <span
                style={{ left, maxWidth: NODE_WIDTH / exits.length - 6 }}
                className="pointer-events-none absolute top-full mt-2.5 -translate-x-1/2 truncate rounded-md bg-canvas px-1.5 text-[10.5px] font-semibold text-ink-muted"
              >
                {exit.label}
              </span>
            )}
            {!readOnly && !usedExits.has(`${id}:${exit.id}`) && (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  openPicker({ source: id, exit: exit.id });
                }}
                style={{ left }}
                aria-label={`Add a step after ${data.label}${exit.label ? `, ${exit.label}` : ""}`}
                className={cn(
                  "nodrag nopan absolute top-full grid h-6 w-6 -translate-x-1/2 place-items-center rounded-full border border-line bg-surface text-ink-muted shadow-soft transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground",
                  exit.label ? "mt-8" : "mt-4"
                )}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default memo(StepNode);
