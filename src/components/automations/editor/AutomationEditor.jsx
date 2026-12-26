import { useCallback, useEffect, useMemo, useState } from "react";
import { Background, Controls, MiniMap, ReactFlow, ReactFlowProvider, useReactFlow } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import isEqual from "lodash/isEqual";
import { AlertCircle, LayoutGrid, PanelLeft, Plus } from "lucide-react";
import { toast } from "sonner";
import EditorHeader from "@/components/automations/editor/EditorHeader";
import Inspector from "@/components/automations/editor/Inspector";
import RunPanel from "@/components/automations/editor/RunPanel";
import StepEdge from "@/components/automations/editor/StepEdge";
import StepList from "@/components/automations/editor/StepList";
import StepNode from "@/components/automations/editor/StepNode";
import VersionsDialog from "@/components/automations/editor/VersionsDialog";
import { EditorContext } from "@/components/automations/editor/editor-context";
import { hasEffect, useWorkflow } from "@/components/automations/editor/useWorkflow";
import { lastOutputs } from "@/components/automations/editor/variables";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cancelAutomationRun, publishAutomation, retryAutomationRun, runAutomation, setAutomationActive } from "@/lib/automation-fns";
import { groupOf, GROUPS, stepOf } from "@/lib/automations/catalog";
import { NODE_WIDTH } from "@/lib/automations/build";
import { isActive, keys, listRuns, listSteps } from "@/lib/automations/client";
import { reachableFrom, triggerOf } from "@/lib/automations/graph";
import { cn } from "@/lib/utils";

const nodeTypes = { step: StepNode };
const edgeTypes = { step: StepEdge };
const ACTION_GROUPS = GROUPS.filter((group) => group.id !== "trigger").map((group) => group.id);
const TOOL_BUTTON = "inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink shadow-soft transition-colors hover:bg-canvas";

// Where steps sit doesn't change what they do, so moving them isn't "a change".
const meaning = (graph) => graph && { nodes: graph.nodes.map(({ id, data }) => ({ id, data })), edges: graph.edges.map(({ id }) => id).sort() };

const isTyping = (target) => target.closest?.("input, textarea, select, [contenteditable=true], [role=dialog]");

function Editor({ automation, initialRun }) {
  const workflow = useWorkflow(automation);
  const { nodes, edges, graph, problems, addStep, removeSteps, removeEdge, duplicateStep, select, undo, redo, flush, nextOpening } = workflow;
  const flow = useReactFlow();
  const queryClient = useQueryClient();
  const publishCall = useServerFn(publishAutomation);
  const activeCall = useServerFn(setAutomationActive);
  const runCall = useServerFn(runAutomation);
  const retryCall = useServerFn(retryAutomationRun);
  const cancelCall = useServerFn(cancelAutomationRun);

  const [library, setLibrary] = useState(() => window.innerWidth >= 1280);
  const [picker, setPicker] = useState(null);
  const [showRuns, setShowRuns] = useState(Boolean(initialRun));
  const [runId, setRunId] = useState(initialRun || null);
  const [testing, setTesting] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [confirmTest, setConfirmTest] = useState(false);
  const [showVersions, setShowVersions] = useState(false);

  const { data: runs, isError: runsError } = useQuery({
    queryKey: keys.runs(automation.id),
    queryFn: () => listRuns(automation.id),
    refetchInterval: (query) => (testing || query.state.data?.some((run) => isActive(run.status) && run.status !== "waiting") ? 1200 : showRuns ? 10000 : false),
  });
  const run = runs?.find((item) => item.id === runId) || (testing && runId ? null : runs?.[0]);
  const live = Boolean(run) && isActive(run.status) && run.status !== "waiting";
  const { data: steps, refetch: refetchSteps } = useQuery({
    queryKey: keys.steps(run?.id),
    queryFn: () => listSteps(run.id),
    enabled: Boolean(run),
    refetchInterval: live ? 1000 : false,
  });
  // One last look when a run ends: its final step lands together with its status.
  useEffect(() => {
    if (run && !live) refetchSteps();
  }, [run?.id, live, refetchSteps]);

  const sample = useMemo(() => lastOutputs(graph, steps), [graph, steps]);
  const statuses = useMemo(() => (showRuns ? Object.fromEntries((steps || []).map((step) => [step.node_id, step.status])) : {}), [showRuns, steps]);
  const usedExits = useMemo(() => new Set(edges.map((edge) => `${edge.source}:${edge.sourceHandle || "next"}`)), [edges]);
  const openPicker = useCallback((at) => setPicker(at), []);
  const context = useMemo(() => ({ problems, statuses, usedExits, openPicker, removeEdge }), [problems, statuses, usedExits, openPicker, removeEdge]);

  const selected = nodes.filter((node) => node.selected);
  const chosen = selected.length === 1 ? selected[0] : null;
  const errors = problems.filter((problem) => problem.level === "error");
  const changed = !isEqual(meaning(graph), meaning(automation.published_graph));

  const reveal = useCallback(
    // Waits for the settings panel to open, so "centre" means the canvas that is left.
    (id) => setTimeout(() => {
      const node = flow.getNode(id);
      if (node) flow.setCenter(node.position.x + NODE_WIDTH / 2, node.position.y + 60, { zoom: Math.min(1, Math.max(flow.getZoom(), 0.8)), duration: 250 });
    }, 80),
    [flow]
  );

  // Opening the runs or turning the screen changes the canvas; keep the whole workflow in view.
  useEffect(() => {
    let timer;
    const fit = () => {
      clearTimeout(timer);
      timer = setTimeout(() => flow.fitView({ padding: 0.2, maxZoom: 1, duration: 250 }), 120);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", fit);
    };
  }, [showRuns, flow]);

  const place = (kind, at) => {
    const id = addStep(kind, at);
    setPicker(null);
    if (id) reveal(id);
    else toast.error("This automation has reached its limit of 60 steps.");
  };
  const showProblem = () => {
    const [first] = errors;
    if (first.nodeId) {
      select(first.nodeId);
      reveal(first.nodeId);
    }
    toast.error(first.message);
  };

  const refresh = () => queryClient.invalidateQueries({ queryKey: keys.all });

  const follow = async (work) => {
    const id = crypto.randomUUID();
    setRunId(id);
    setShowRuns(true);
    setTesting(true);
    try {
      const { status } = await work(id);
      if (status === "succeeded") toast.success("The run finished.");
      if (status === "failed") toast.error("A step failed. Its error is shown under Runs.");
      if (status === "waiting") toast("The run is waiting and will carry on by itself.");
    } catch (error) {
      toast.error(error?.message || "The run couldn't be started.");
      setRunId(null);
    } finally {
      setTesting(false);
      queryClient.invalidateQueries({ queryKey: keys.runs(automation.id) });
      queryClient.invalidateQueries({ queryKey: keys.steps(id) });
    }
  };
  const test = () => {
    setConfirmTest(false);
    follow((id) => runCall({ data: { id: automation.id, runId: id, graph } }));
  };
  const trigger = triggerOf(graph);
  const reach = trigger ? reachableFrom(graph, [trigger.id]) : new Set();
  const effects = [...new Set(graph.nodes.filter((node) => reach.has(node.id) && hasEffect(node)).map((node) => stepOf(node.data.kind).effect))];
  const askToTest = () => {
    if (errors.length) showProblem();
    else if (effects.length) setConfirmTest(true);
    else test();
  };

  const change = async (work, done) => {
    setPublishing(true);
    try {
      await work();
      toast.success(done);
      await refresh();
    } catch (error) {
      toast.error(error?.message || "That didn't work. Try again.");
    } finally {
      setPublishing(false);
    }
  };
  const publish = () => {
    if (errors.length) return showProblem();
    return change(async () => {
      await flush();
      await publishCall({ data: { id: automation.id, graph } });
    }, automation.published_graph ? "Your changes are live." : "This automation is live.");
  };
  const restore = (version) => {
    workflow.replaceGraph(version.graph);
    setShowVersions(false);
    setTimeout(() => flow.fitView({ padding: 0.25, maxZoom: 1, duration: 250 }), 80);
    toast.success(`Version ${version.number} is in your draft. Publish to make it live.`);
  };
  const setActive = (active) => change(() => activeCall({ data: { id: automation.id, active } }), active ? "Turned on." : "Turned off.");

  useEffect(() => {
    const onKey = (event) => {
      if (isTyping(event.target)) return;
      const command = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();
      if (command && key === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      } else if (command && key === "y") {
        event.preventDefault();
        redo();
      } else if (command && key === "d" && chosen) {
        event.preventDefault();
        duplicateStep(chosen.id);
      } else if ((key === "delete" || key === "backspace") && !command) {
        const ids = nodes.filter((node) => node.selected).map((node) => node.id);
        const links = edges.filter((edge) => edge.selected);
        if (ids.length) removeSteps(ids);
        else if (links.length) removeEdge(links[0].id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [chosen, nodes, edges, undo, redo, duplicateStep, removeSteps, removeEdge]);

  const drop = (event) => {
    const kind = event.dataTransfer.getData("application/automation-step");
    if (!stepOf(kind)) return;
    event.preventDefault();
    const point = flow.screenToFlowPosition({ x: event.clientX, y: event.clientY });
    addStep(kind, { position: { x: point.x - NODE_WIDTH / 2, y: point.y - 30 } });
  };

  return (
    <EditorContext.Provider value={context}>
      <div className="flex h-[100dvh] flex-col overflow-hidden bg-canvas">
        <EditorHeader
          workflow={workflow}
          active={automation.active}
          published={Boolean(automation.published_graph)}
          changed={changed}
          errors={errors.length}
          testing={testing}
          publishing={publishing}
          showRuns={showRuns}
          onToggleRuns={() => setShowRuns((open) => !open)}
          onVersions={() => setShowVersions(true)}
          onTest={askToTest}
          onPublish={publish}
          onActive={setActive}
        />

        <div className="relative flex min-h-0 flex-1">
          {library && (
            <aside aria-label="Steps" className="absolute inset-y-0 left-0 z-20 flex w-[280px] flex-col border-r border-line bg-surface pt-3 shadow-lift xl:static xl:shadow-none">
              <StepList
                draggable
                onPick={(kind) => {
                  place(kind, nextOpening());
                  if (window.innerWidth < 1280) setLibrary(false);
                }}
              />
            </aside>
          )}

          <main className="flex min-w-0 flex-1 flex-col">
            <div className="relative min-h-0 flex-1" onDragOver={(event) => event.preventDefault()} onDrop={drop}>
              <ReactFlow
                nodes={nodes}
                edges={edges.map((edge) => ({ ...edge, type: "step" }))}
                nodeTypes={nodeTypes}
                edgeTypes={edgeTypes}
                onNodesChange={workflow.onNodesChange}
                onEdgesChange={workflow.onEdgesChange}
                onConnect={workflow.connect}
                isValidConnection={workflow.canConnect}
                onNodeDragStart={() => workflow.remember()}
                deleteKeyCode={null}
                fitView
                fitViewOptions={{ padding: 0.25, maxZoom: 1 }}
                minZoom={0.25}
                maxZoom={1.6}
                snapToGrid
                snapGrid={[8, 8]}
                connectionRadius={36}
                ariaLabelConfig={{ "controls.fitView.ariaLabel": "Show everything" }}
              >
                <Background gap={24} size={1.5} color="hsl(var(--brand-ink-muted) / 0.28)" />
                <Controls showInteractive={false} className="overflow-hidden rounded-xl border border-line shadow-soft" />
                {nodes.length > 6 && <MiniMap pannable zoomable nodeColor={(node) => groupOf(node.data.kind)?.tone} className="hidden overflow-hidden rounded-xl border border-line lg:block" />}
              </ReactFlow>

              <div className={cn("absolute left-3 top-3 z-10 flex gap-2", library && "hidden xl:flex")}>
                <button type="button" onClick={() => setLibrary((open) => !open)} className={TOOL_BUTTON}>
                  {library ? <PanelLeft className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
                  {library ? "Hide steps" : "Add step"}
                </button>
                {nodes.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      workflow.tidy();
                      setTimeout(() => flow.fitView({ padding: 0.25, maxZoom: 1, duration: 250 }), 30);
                    }}
                    className={TOOL_BUTTON}
                  >
                    <LayoutGrid className="h-4 w-4" aria-hidden="true" /> Tidy up
                  </button>
                )}
              </div>
              {library && <button type="button" aria-label="Close steps" onClick={() => setLibrary(false)} className="absolute inset-0 z-10 bg-ink/20 xl:hidden" />}

              {nodes.length > 0 && errors.length > 0 && (
                <button type="button" onClick={showProblem} className="absolute bottom-3 left-1/2 z-10 inline-flex h-9 max-w-[60%] -translate-x-1/2 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink shadow-soft hover:bg-canvas">
                  <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                  <span className="truncate">{errors.length === 1 ? "1 thing to finish" : `${errors.length} things to finish`}</span>
                </button>
              )}

              {!nodes.length && (
                <div className="absolute inset-0 z-10 flex items-center justify-center p-4">
                  <div className="flex max-h-full w-full max-w-sm flex-col rounded-3xl border border-line bg-surface pt-5 shadow-lift">
                    <div className="px-5 pb-3">
                      <h2 className="text-base font-semibold text-ink">What should start it?</h2>
                      <p className="mt-1 text-[13px] text-ink-muted">Choose a trigger. You can change it later.</p>
                    </div>
                    <StepList groups={["trigger"]} onPick={(kind) => place(kind)} />
                  </div>
                </div>
              )}
            </div>

            {showRuns && (
              <RunPanel
                runs={runs}
                runsError={runsError}
                run={run}
                steps={steps}
                busy={testing}
                onChoose={setRunId}
                onSelectStep={(id) => nodes.some((node) => node.id === id) && reveal(id)}
                onCancel={(id) => cancelCall({ data: { id } }).then(refresh).catch((error) => toast.error(error.message))}
                onRetry={(id) => follow((next) => retryCall({ data: { id, runId: next } }))}
                onClose={() => setShowRuns(false)}
              />
            )}
          </main>

          {chosen && (
            <Inspector
              key={chosen.id}
              node={chosen}
              graph={graph}
              problems={problems}
              automation={automation}
              sample={sample}
              onUpdate={(changes, field) => workflow.updateStep(chosen.id, changes, field)}
              onRename={workflow.renameKey}
              onDuplicate={() => duplicateStep(chosen.id)}
              onRemove={() => removeSteps([chosen.id])}
              onClose={() => select(null)}
            />
          )}
        </div>
      </div>

      <Dialog open={Boolean(picker)} onOpenChange={(open) => !open && setPicker(null)}>
        <DialogContent className="flex h-[min(560px,85dvh)] max-w-md flex-col gap-0 rounded-3xl p-0 pt-5">
          <DialogTitle className="px-5 text-base font-semibold text-ink">Add a step</DialogTitle>
          <DialogDescription className="px-5 pb-3 pt-1 text-[13px] text-ink-muted">What should happen here?</DialogDescription>
          <StepList groups={ACTION_GROUPS} autoFocus onPick={(kind) => place(kind, picker)} />
        </DialogContent>
      </Dialog>

      <VersionsDialog automationId={automation.id} open={showVersions} onOpenChange={setShowVersions} onRestore={restore} />

      <AlertDialog open={confirmTest} onOpenChange={setConfirmTest}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Run this for real?</AlertDialogTitle>
            <AlertDialogDescription>
              A test uses your most recent data and carries out every step it reaches. This automation {new Intl.ListFormat("en").format(effects)}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={test}>Run test</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </EditorContext.Provider>
  );
}

export default function AutomationEditor(props) {
  return (
    <ReactFlowProvider>
      <Editor {...props} />
    </ReactFlowProvider>
  );
}
