import { memo } from "react";
import { BaseEdge, EdgeLabelRenderer, getSmoothStepPath } from "@xyflow/react";
import { Plus, X } from "lucide-react";
import { useEditor } from "@/components/automations/editor/editor-context";

// A link between two steps, with a place to drop a new step into the middle.
function StepEdge({ id, source, target, sourceHandleId, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, selected }) {
  const { openPicker, removeEdge, statuses, readOnly } = useEditor();
  const [path] = getSmoothStepPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, borderRadius: 16 });
  const passed = statuses[target] && statuses[source];

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        interactionWidth={24}
        style={{ stroke: passed ? "hsl(var(--primary))" : selected ? "hsl(var(--primary))" : "hsl(var(--brand-ink-muted) / 0.45)", strokeWidth: 2 }}
        className={statuses[target] === "running" ? "react-flow__edge-path animated" : undefined}
      />
      {!readOnly && (
        <EdgeLabelRenderer>
          <div className="nodrag nopan pointer-events-auto absolute flex gap-1" style={{ transform: `translate(-50%, -50%) translate(${targetX}px, ${targetY - 24}px)` }}>
            <button
              type="button"
              aria-label="Add a step here"
              onClick={() => openPicker({ edge: { id, source, target, sourceHandle: sourceHandleId } })}
              className="grid h-5 w-5 place-items-center rounded-full border border-line bg-surface text-ink-muted transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
            </button>
            {selected && (
              <button
                type="button"
                aria-label="Remove this link"
                onClick={() => removeEdge(id)}
                className="grid h-5 w-5 place-items-center rounded-full border border-line bg-surface text-destructive hover:bg-destructive hover:text-white"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

export default memo(StepEdge);
