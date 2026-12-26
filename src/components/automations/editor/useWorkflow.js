import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { applyEdgeChanges, applyNodeChanges } from "@xyflow/react";
import isEqual from "lodash/isEqual";
import { exitsOf, isTrigger, stepOf } from "@/lib/automations/catalog";
import { arrange, edgeOf, makeNode, newId, ROW_GAP, uniqueKey } from "@/lib/automations/build";
import { checkGraph, cleanEdges, MAX_STEPS, outgoing, reachableFrom, storedGraph, wouldLoopBack } from "@/lib/automations/graph";
import { saveDraft } from "@/lib/automations/client";
import { renameReference } from "@/lib/automations/template";

const HISTORY = 60;
const SAVE_DELAY_MS = 700;

// The draft being edited: its steps and links, undo and redo, and autosave.
export function useWorkflow(automation) {
  const [nodes, setNodes] = useState(() => automation.graph.nodes || []);
  const [edges, setEdges] = useState(() => automation.graph.edges || []);
  const [name, setName] = useState(automation.name);
  const [saveState, setSaveState] = useState("saved");
  const [history, setHistory] = useState({ past: [], future: [] });
  const current = useRef({ nodes, edges });
  current.current = { nodes, edges };
  const burst = useRef({ key: "", at: 0 });

  // Settings are changed outside the editor, so they follow the stored ones and
  // aren't part of undo; saving only passes them along.
  const { settings } = automation.graph;
  const graph = useMemo(() => storedGraph({ nodes, edges, settings }), [nodes, edges, settings]);
  const problems = useMemo(() => checkGraph(graph), [graph]);

  const saved = useRef({ graph, name: automation.name });
  const latest = useRef({});
  latest.current = { graph, name: name.trim() || "Untitled automation" };
  const saving = useRef(Promise.resolve());

  const flush = useCallback(() => {
    const next = latest.current;
    if (isEqual(next.graph, saved.current.graph) && next.name === saved.current.name) return saving.current;
    saving.current = saving.current
      .catch(() => {})
      .then(async () => {
        setSaveState("saving");
        try {
          await saveDraft(automation.id, next);
          saved.current = next;
          setSaveState(latest.current.graph === next.graph && latest.current.name === next.name ? "saved" : "pending");
        } catch (error) {
          setSaveState("error");
          throw error;
        }
      });
    return saving.current;
  }, [automation.id]);

  useEffect(() => {
    if (isEqual(graph, saved.current.graph) && latest.current.name === saved.current.name) return undefined;
    setSaveState("pending");
    const timer = setTimeout(() => flush().catch(() => {}), SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [graph, name, flush]);

  useEffect(() => {
    const warn = (event) => {
      if (isEqual(latest.current.graph, saved.current.graph) && latest.current.name === saved.current.name) return;
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      flush().catch(() => {});
    };
  }, [flush]);

  // Remembers the workflow as it is, so the change about to be made can be
  // undone. Typing in one field counts as a single change.
  const remember = useCallback((burstKey = "") => {
    const now = Date.now();
    const sameBurst = burstKey && burst.current.key === burstKey && now - burst.current.at < 1200;
    burst.current = { key: burstKey, at: now };
    if (sameBurst) return;
    const snapshot = current.current;
    setHistory(({ past }) => ({ past: [...past, snapshot].slice(-HISTORY), future: [] }));
  }, []);

  const historyRef = useRef(history);
  historyRef.current = history;
  const travel = useCallback((from, to) => {
    const state = historyRef.current;
    const target = state[from].at(-1);
    if (!target) return;
    setHistory({ [from]: state[from].slice(0, -1), [to]: [...state[to], current.current] });
    setNodes(target.nodes);
    setEdges(target.edges);
    burst.current = { key: "", at: 0 };
  }, []);
  const undo = useCallback(() => travel("past", "future"), [travel]);
  const redo = useCallback(() => travel("future", "past"), [travel]);

  const onNodesChange = useCallback((changes) => setNodes((list) => applyNodeChanges(changes, list)), []);
  const onEdgesChange = useCallback((changes) => setEdges((list) => applyEdgeChanges(changes, list)), []);

  const canConnect = useCallback(({ source, target }) => {
    const { nodes: list, edges: links } = current.current;
    const goal = list.find((node) => node.id === target);
    return Boolean(goal) && !isTrigger(goal.data.kind) && !wouldLoopBack({ nodes: list, edges: links }, source, target);
  }, []);

  const connect = useCallback(
    ({ source, target, sourceHandle }) => {
      if (!canConnect({ source, target })) return;
      const edge = edgeOf(source, sourceHandle, target);
      if (current.current.edges.some((item) => item.id === edge.id)) return;
      remember();
      setEdges((list) => [...list, edge]);
    },
    [canConnect, remember]
  );

  // Adds a step: after another one, in the middle of a link, or loose on the
  // canvas. A second trigger takes the first one's place.
  const addStep = useCallback(
    (kind, { source, exit = "next", edge, position } = {}) => {
      const { nodes: list, edges: links } = current.current;
      if (list.length >= MAX_STEPS) return null;
      remember();
      const taken = new Set(list.map((node) => node.data.key));

      if (isTrigger(kind)) {
        const old = list.find((node) => isTrigger(node.data.kind));
        if (old) {
          const fresh = makeNode(kind);
          setNodes(list.map((node) => (node.id === old.id ? { ...node, selected: true, data: { ...fresh.data, key: old.data.key } } : { ...node, selected: false })));
          return old.id;
        }
      }

      const from = list.find((node) => node.id === (edge?.source || source));
      let place = position;
      if (!place && from) {
        const exits = exitsOf(from);
        const lane = exits.findIndex((item) => item.id === (edge?.sourceHandle || exit)) - (exits.length - 1) / 2;
        place = { x: from.position.x + lane * 300, y: from.position.y + ROW_GAP };
      }
      const top = list.length ? Math.min(...list.map((node) => node.position.y)) : 0;
      const node = makeNode(kind, { taken, position: place || { x: list[0]?.position.x || 0, y: isTrigger(kind) ? top - ROW_GAP : 0 } });

      let nextNodes = list;
      let nextEdges = links;
      if (edge) {
        // Everything after the link moves down to make room.
        const below = reachableFrom({ nodes: list, edges: links }, [edge.target]);
        nextNodes = list.map((item) => (below.has(item.id) ? { ...item, position: { ...item.position, y: item.position.y + ROW_GAP } } : item));
        nextEdges = links.filter((item) => item.id !== edge.id);
        // After a loop, what followed runs once it is finished.
        const onward = kind === "logic.loop" ? "done" : exitsOf(node)[0].id;
        nextEdges = [...nextEdges, edgeOf(edge.source, edge.sourceHandle, node.id), edgeOf(node.id, onward, edge.target)];
      } else if (from) {
        nextEdges = [...links, edgeOf(from.id, exit, node.id)];
      } else if (isTrigger(kind)) {
        // A new trigger leads into whatever nothing else leads into yet.
        const starts = list.filter((item) => !links.some((link) => link.target === item.id));
        nextEdges = [...links, ...starts.slice(0, 1).map((item) => edgeOf(node.id, "next", item.id))];
      }
      setNodes([...nextNodes.map((item) => ({ ...item, selected: false })), { ...node, selected: true }]);
      setEdges(nextEdges);
      return node.id;
    },
    [remember]
  );

  // Removing a step from the middle of a line joins what is left.
  const removeSteps = useCallback(
    (ids) => {
      const { nodes: list, edges: links } = current.current;
      const gone = new Set(ids);
      if (!list.some((node) => gone.has(node.id))) return;
      remember();
      let nextEdges = links;
      if (gone.size === 1) {
        const [id] = gone;
        const into = links.filter((edge) => edge.target === id);
        const outOf = links.filter((edge) => edge.source === id);
        if (into.length && outOf.length === 1) nextEdges = [...links, ...into.map((edge) => edgeOf(edge.source, edge.sourceHandle, outOf[0].target))];
      }
      const unique = [...new Map(nextEdges.map((edge) => [edge.id, edge])).values()];
      setNodes(list.filter((node) => !gone.has(node.id)));
      setEdges(unique.filter((edge) => !gone.has(edge.source) && !gone.has(edge.target)));
    },
    [remember]
  );

  const removeEdge = useCallback(
    (id) => {
      remember();
      setEdges((list) => list.filter((edge) => edge.id !== id));
    },
    [remember]
  );

  const duplicateStep = useCallback(
    (id) => {
      const { nodes: list } = current.current;
      const source = list.find((node) => node.id === id);
      if (!source || isTrigger(source.data.kind) || list.length >= MAX_STEPS) return;
      remember();
      const copy = {
        id: newId(),
        type: "step",
        selected: true,
        position: { x: source.position.x + 300, y: source.position.y + 24 },
        data: { ...structuredClone(source.data), key: uniqueKey(source.data.kind, new Set(list.map((node) => node.data.key))), label: `${source.data.label} copy`.slice(0, 80) },
      };
      setNodes([...list.map((node) => ({ ...node, selected: false })), copy]);
    },
    [remember]
  );

  const updateStep = useCallback(
    (id, changes, field = "") => {
      remember(field ? `${id}:${field}` : "");
      const { nodes: list, edges: links } = current.current;
      const nextNodes = list.map((node) => (node.id === id ? { ...node, data: { ...node.data, ...changes } } : node));
      setNodes(nextNodes);
      // A path taken away takes its links with it.
      if (changes.config) setEdges((now) => (now === links ? cleanEdges({ nodes: nextNodes, edges: now }) : now));
    },
    [remember]
  );

  // The name other steps use for this one; every use of it follows along.
  const renameKey = useCallback(
    (id, key) => {
      const { nodes: list } = current.current;
      const node = list.find((item) => item.id === id);
      if (!node || node.data.key === key) return "";
      if (!/^[a-z][a-z0-9_]{0,39}$/.test(key)) return "Use small letters, numbers and underscores, starting with a letter.";
      if (["now", "today", "run"].includes(key) || list.some((item) => item.data.key === key)) return "That name is already taken.";
      remember();
      setNodes(
        list.map((item) => {
          const config = renameReference(item.data.config, node.data.key, key);
          return { ...item, data: { ...item.data, config, ...(item.id === id ? { key } : {}) } };
        })
      );
      return "";
    },
    [remember]
  );

  // Puts another workflow, such as an earlier version, in place of this one.
  const replaceGraph = useCallback(
    (next) => {
      remember();
      setNodes(next.nodes);
      setEdges(next.edges);
    },
    [remember]
  );

  const tidy = useCallback(() => {
    remember();
    setNodes((list) => arrange(list, current.current.edges));
  }, [remember]);

  const select = useCallback((id) => setNodes((list) => list.map((node) => ({ ...node, selected: node.id === id }))), []);

  // Where a step added from the library goes: after the selected one, or at the
  // end of the longest line, on the first way out still free.
  const nextOpening = useCallback(() => {
    const { nodes: list, edges: links } = current.current;
    const free = (node) => exitsOf(node).find((exit) => !outgoing({ edges: links }, node.id, exit.id).length);
    const chosen = list.find((node) => node.selected);
    if (chosen && free(chosen)) return { source: chosen.id, exit: free(chosen).id };
    const last = [...list].filter(free).sort((a, b) => b.position.y - a.position.y)[0];
    return last ? { source: last.id, exit: free(last).id } : {};
  }, []);

  return {
    nodes, edges, graph, problems, name, setName, saveState, flush,
    onNodesChange, onEdgesChange, canConnect, connect, remember,
    addStep, removeSteps, removeEdge, duplicateStep, updateStep, renameKey, replaceGraph, tidy, select, nextOpening,
    undo, redo, canUndo: history.past.length > 0, canRedo: history.future.length > 0,
  };
}

export const hasEffect = (node) => Boolean(stepOf(node.data.kind)?.effect) && !node.data.disabled;
