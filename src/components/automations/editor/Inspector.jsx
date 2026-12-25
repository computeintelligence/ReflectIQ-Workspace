import { useMemo, useState } from "react";
import { AlertCircle, AlertTriangle, ChevronDown, Copy, Trash2, X } from "lucide-react";
import StepIcon from "@/components/automations/StepIcon";
import StepField from "@/components/automations/editor/StepField";
import { INPUT } from "@/components/automations/editor/TemplateInput";
import { StepFieldsContext } from "@/components/automations/editor/step-fields-context";
import { useVariables } from "@/components/automations/editor/variables";
import { Switch } from "@/components/ui/switch";
import { exitsOf, isTrigger, stepOf, visibleFields } from "@/lib/automations/catalog";
import { nextRuns, scheduleProblem } from "@/lib/automations/schedule";
import { moment } from "@/lib/automations/time";
import { cn } from "@/lib/utils";

const ICON_BUTTON = "grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink";

function NextRuns({ config }) {
  if (scheduleProblem(config)) return null;
  return (
    <div className="rounded-xl bg-canvas p-3">
      <p className="text-[12.5px] font-semibold text-ink">Next runs</p>
      <ul className="mt-1 space-y-0.5 text-[12.5px] tabular-nums text-ink-muted">
        {nextRuns(config, 3).map((run) => (
          <li key={run.toISOString()}>{moment(run, config.timezone)}</li>
        ))}
      </ul>
    </div>
  );
}

function ReferenceName({ node, onRename }) {
  const [draft, setDraft] = useState(node.data.key);
  const [problem, setProblem] = useState("");
  return (
    <div>
      <label htmlFor="step-key" className="mb-1.5 block text-[12.5px] font-semibold text-ink">Name in references</label>
      <input
        id="step-key"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => setProblem(onRename(node.id, draft.trim()))}
        className={cn(INPUT, "h-9 font-mono text-[12px]")}
      />
      <p className={cn("mt-1 text-[11.5px]", problem ? "text-destructive" : "text-ink-muted")}>{problem || `Later steps write {{${node.data.key}.…}}. Renaming updates them.`}</p>
    </div>
  );
}

function Advanced({ node, onUpdate, onRename }) {
  const [open, setOpen] = useState(false);
  const { kind } = node.data;
  const step = stepOf(kind);
  const canFail = !isTrigger(kind) && step.group !== "logic";
  return (
    <section className="border-t border-line pt-3">
      <button type="button" onClick={() => setOpen((shown) => !shown)} aria-expanded={open} className="flex w-full items-center justify-between py-1 text-[12.5px] font-semibold text-ink">
        More options
        <ChevronDown className={cn("h-4 w-4 text-ink-muted transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open && (
        <div className="mt-2 space-y-4">
          {canFail && (
            <>
              <div>
                <label htmlFor="step-error" className="mb-1.5 block text-[12.5px] font-semibold text-ink">If it fails</label>
                <select id="step-error" value={node.data.onError || "stop"} onChange={(event) => onUpdate({ onError: event.target.value })} className={cn(INPUT, "h-9")}>
                  <option value="stop">Stop the run and tell me</option>
                  <option value="continue">Carry on with the next step</option>
                </select>
              </div>
              <div>
                <label htmlFor="step-retries" className="mb-1.5 block text-[12.5px] font-semibold text-ink">Try again</label>
                <select id="step-retries" value={node.data.retries ?? step.retries ?? 0} onChange={(event) => onUpdate({ retries: Number(event.target.value) })} className={cn(INPUT, "h-9")}>
                  <option value={0}>Never</option>
                  <option value={1}>Once</option>
                  <option value={2}>Twice</option>
                  <option value={3}>Three times</option>
                </select>
                {step.effect && (node.data.retries || 0) > 0 && (
                  <p className="mt-1 text-[11.5px] leading-snug text-amber-700">This step {step.effect}. If the first try went through but its answer was lost, trying again does it twice.</p>
                )}
              </div>
            </>
          )}
          <ReferenceName key={node.data.key} node={node} onRename={onRename} />
          {!isTrigger(kind) && exitsOf(node).length === 1 && (
            <label className="flex items-center justify-between gap-3 text-[12.5px] font-semibold text-ink">
              Use this step
              <Switch checked={!node.data.disabled} onCheckedChange={(on) => onUpdate({ disabled: !on })} />
            </label>
          )}
        </div>
      )}
    </section>
  );
}

// Everything about the selected step.
export default function Inspector({ node, graph, problems, automation, sample, onUpdate, onRename, onDuplicate, onRemove, onClose }) {
  const { kind, config, label } = node.data;
  const variables = useVariables(graph, node.id, sample);
  const fields = useMemo(() => ({ variables, sample }), [variables, sample]);
  const mine = problems.filter((problem) => problem.nodeId === node.id);

  return (
    <aside aria-label={`Settings for ${label}`} className="absolute inset-y-0 right-0 z-20 flex w-full flex-col border-l border-line bg-surface shadow-lift sm:w-[340px] md:static md:shrink-0 md:shadow-none">
      <header className="flex shrink-0 items-center gap-2.5 border-b border-line px-3 py-2.5">
        <StepIcon kind={kind} />
        <div className="min-w-0 flex-1">
          <input
            aria-label="Step name"
            value={label}
            maxLength={80}
            onChange={(event) => onUpdate({ label: event.target.value }, "label")}
            className="w-full truncate rounded-md bg-transparent text-[13.5px] font-semibold text-ink outline-none focus:bg-canvas"
          />
          <p className="truncate text-[11.5px] text-ink-muted">{stepOf(kind).label}</p>
        </div>
        {!isTrigger(kind) && (
          <button type="button" onClick={onDuplicate} aria-label="Duplicate step" title="Duplicate" className={ICON_BUTTON}><Copy className="h-4 w-4" aria-hidden="true" /></button>
        )}
        <button type="button" onClick={onRemove} aria-label="Remove step" title="Remove" className={cn(ICON_BUTTON, "hover:text-destructive")}><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
        <button type="button" onClick={onClose} aria-label="Close settings" title="Close" className={ICON_BUTTON}><X className="h-4 w-4" aria-hidden="true" /></button>
      </header>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <p className="text-[12.5px] leading-relaxed text-ink-muted">{stepOf(kind).description}</p>
        {mine.length > 0 && (
          <ul className="space-y-1.5 rounded-xl bg-canvas p-3">
            {mine.map((problem) => (
              <li key={problem.message} className="flex gap-2 text-[12.5px] leading-snug text-ink">
                {problem.level === "error" ? <AlertCircle className="mt-px h-4 w-4 shrink-0 text-destructive" aria-hidden="true" /> : <AlertTriangle className="mt-px h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />}
                {problem.message}
              </li>
            ))}
          </ul>
        )}
        <StepFieldsContext.Provider value={fields}>
          {visibleFields(kind, config).map((field) => (
            <StepField key={field.name} field={field} config={config} automation={automation} onChange={(changes) => onUpdate({ config: { ...config, ...changes } }, field.name)} />
          ))}
        </StepFieldsContext.Provider>
        {kind === "trigger.schedule" && <NextRuns config={config} />}
        {kind === "trigger.email" && automation.trigger_state?.error && automation.active && (
          <p className="rounded-xl bg-destructive/10 p-3 text-[12.5px] leading-snug text-destructive">The last check failed: {automation.trigger_state.error}</p>
        )}
        <Advanced node={node} onUpdate={onUpdate} onRename={onRename} />
      </div>
    </aside>
  );
}
