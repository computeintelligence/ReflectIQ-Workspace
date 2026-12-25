import dagre from "@dagrejs/dagre";
import { exitsOf, isTrigger, stepOf } from "@/lib/automations/catalog";

// Making and arranging steps, shared by the editor and the templates.
export const NODE_WIDTH = 264;
export const NODE_HEIGHT = 84;
export const ROW_GAP = 168;

export const newId = (prefix = "n") => `${prefix}_${Math.random().toString(36).slice(2, 10)}`;

export const edgeOf = (source, sourceHandle, target) => ({ id: `${source}:${sourceHandle || "next"}>${target}`, source, target, sourceHandle: sourceHandle || "next" });

export function uniqueKey(kind, taken) {
  if (isTrigger(kind) && !taken.has("trigger")) return "trigger";
  const base = kind.split(".")[1];
  let number = 1;
  while (taken.has(`${base}_${number}`)) number += 1;
  return `${base}_${number}`;
}

export function makeNode(kind, { taken = new Set(), position = { x: 0, y: 0 }, config = {}, label, onError } = {}) {
  const step = stepOf(kind);
  const timezone = "timezone" in step.defaults ? { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC" } : {};
  return {
    id: newId(),
    type: "step",
    position,
    data: {
      kind,
      key: uniqueKey(kind, taken),
      label: label || step.label,
      config: { ...structuredClone(step.defaults), ...timezone, ...config },
      ...(onError ? { onError } : {}),
    },
  };
}

// Top to bottom, with the ways out of a step kept in the order they are shown.
export function arrange(nodes, edges) {
  const graph = new dagre.graphlib.Graph();
  graph.setGraph({ rankdir: "TB", nodesep: 56, ranksep: ROW_GAP - NODE_HEIGHT });
  graph.setDefaultEdgeLabel(() => ({}));
  for (const node of nodes) graph.setNode(node.id, { width: NODE_WIDTH, height: node.measured?.height || NODE_HEIGHT });
  const order = new Map(nodes.map((node) => [node.id, exitsOf(node).map((exit) => exit.id)]));
  const rank = (edge) => order.get(edge.source)?.indexOf(edge.sourceHandle || "next") ?? 0;
  for (const edge of [...edges].sort((a, b) => rank(a) - rank(b))) graph.setEdge(edge.source, edge.target);
  dagre.layout(graph);
  return nodes.map((node) => {
    const { x, y } = graph.node(node.id);
    return { ...node, position: { x: Math.round(x - NODE_WIDTH / 2), y: Math.round(y - (node.measured?.height || NODE_HEIGHT) / 2) } };
  });
}

// A template in short form: named steps, and "from.exit > to" links between them.
export function buildFlow(steps, links) {
  const taken = new Set();
  const byName = {};
  const nodes = Object.entries(steps).map(([name, [kind, options = {}]]) => {
    const node = makeNode(kind, { taken, ...options });
    taken.add(node.data.key);
    byName[name] = node;
    return node;
  });
  const edges = links.map((link) => {
    const [from, to] = link.split(">").map((part) => part.trim());
    const [name, exit] = from.split(".");
    return edgeOf(byName[name].id, exit, byName[to].id);
  });
  return { nodes: arrange(nodes, edges), edges };
}
