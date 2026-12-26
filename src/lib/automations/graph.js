import { exitsOf, isTrigger, OPERATORS, stepOf, visibleFields } from "@/lib/automations/catalog";
import { scheduleProblem } from "@/lib/automations/schedule";
import { settingsOf } from "@/lib/automations/settings";
import { referencedSteps } from "@/lib/automations/template";

// The rules a workflow has to follow. The editor shows what this finds beside
// each step, and the server runs the same check before anything goes live.
export const MAX_STEPS = 60;
export const BUILT_INS = ["now", "today", "run"];

export const incoming = (graph, id) => graph.edges.filter((edge) => edge.target === id);
export const outgoing = (graph, id, exit) =>
  graph.edges.filter((edge) => edge.source === id && (exit === undefined || (edge.sourceHandle || "next") === exit));

function walk(start, next) {
  const seen = new Set();
  const queue = [...start];
  while (queue.length) {
    const id = queue.pop();
    if (seen.has(id)) continue;
    seen.add(id);
    queue.push(...next(id));
  }
  return seen;
}

export const reachableFrom = (graph, ids) => walk(ids, (id) => outgoing(graph, id).map((edge) => edge.target));

// Everything that has already happened by the time a step runs.
export function ancestorsOf(graph, id) {
  const parents = (nodeId) => incoming(graph, nodeId).map((edge) => edge.source);
  return walk(parents(id), parents);
}

export const loopBody = (graph, loopId) =>
  reachableFrom(graph, outgoing(graph, loopId, "item").map((edge) => edge.target));

export const wouldLoopBack = (graph, source, target) => source === target || reachableFrom(graph, [target]).has(source);

export const triggerOf = (graph) => graph.nodes.find((node) => isTrigger(node.data?.kind));

const isBlank = (value) =>
  value === undefined || value === null || (typeof value === "string" && !value.trim()) || (Array.isArray(value) && !value.length);

function fieldProblem(field, config) {
  const value = config[field.name];
  if (field.type === "json" && !isBlank(value)) {
    try {
      const parsed = JSON.parse(value);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return `${field.label} must be a JSON object, like { "name": "Ada" }.`;
    } catch {
      return `${field.label} isn't valid JSON.`;
    }
  }
  if (!field.required) return "";
  if (field.type === "rules") {
    const complete = (rule) => !isBlank(rule.left) && (OPERATORS.find((op) => op.value === rule.op)?.unary || !isBlank(rule.right));
    return value?.length && value.every(complete) ? "" : "Finish every condition.";
  }
  if (field.type === "cases") {
    if (!value?.length || value.some((item) => isBlank(item.value))) return "Give every path a value.";
    return new Set(value.map((item) => item.value.trim().toLowerCase())).size === value.length ? "" : "Two paths have the same value.";
  }
  if (field.type === "pairs") {
    const names = (value || []).map((pair) => pair.name?.trim());
    if (!names.length || names.some((name) => !name)) return `Name every entry under ${field.label}.`;
    if (names.some((name) => !/^[A-Za-z_][\w-]*$/.test(name))) return "Names can use letters, numbers and underscores.";
    return new Set(names).size === names.length ? "" : "Two values have the same name.";
  }
  if (field.type === "columns") return Object.values(value || {}).some((cell) => !isBlank(cell)) ? "" : "Fill in at least one column.";
  if (field.type === "number") {
    const number = Number(value);
    return number >= field.min && number <= field.max ? "" : `${field.label} must be between ${field.min} and ${field.max}.`;
  }
  return isBlank(value) ? `${field.label} is needed.` : "";
}

export function checkGraph(graph) {
  const problems = [];
  const add = (nodeId, message, level = "error") => problems.push({ nodeId, message, level });
  const nodes = graph.nodes || [];
  const byKey = new Map();

  for (const node of nodes) {
    if (byKey.has(node.data.key)) add(node.id, "Another step has the same name in references.");
    byKey.set(node.data.key, node);
  }

  const triggers = nodes.filter((node) => isTrigger(node.data.kind));
  if (!triggers.length) add(null, "Add a trigger to decide when this runs.");
  if (triggers.length > 1) add(triggers[1].id, "An automation has one trigger. Remove this one.");
  if (nodes.length > MAX_STEPS) add(null, `An automation can have up to ${MAX_STEPS} steps.`);
  if (triggers.length === 1 && nodes.length === 1) add(null, "Add at least one step after the trigger.");

  const live = triggers.length ? reachableFrom(graph, [triggers[0].id]) : new Set();
  const loops = nodes.filter((node) => node.data.kind === "logic.loop");
  const bodies = new Map(loops.map((loop) => [loop.id, loopBody(graph, loop.id)]));

  for (const node of nodes) {
    const { kind, config = {}, disabled } = node.data;
    if (!stepOf(kind)) {
      add(node.id, "This kind of step no longer exists. Remove it.");
      continue;
    }
    if (reachableFrom(graph, outgoing(graph, node.id).map((edge) => edge.target)).has(node.id)) {
      add(node.id, "This step leads back to itself. Use For each to repeat steps.");
    }
    if (live.size && !live.has(node.id)) {
      add(node.id, "Not connected, so it won't run.", "warning");
      continue;
    }
    if (disabled) continue;

    for (const field of visibleFields(kind, config)) {
      const problem = fieldProblem(field, config);
      if (problem) add(node.id, problem);
    }
    if (kind === "trigger.schedule") {
      const problem = scheduleProblem(config);
      if (problem) add(node.id, problem);
    }
    if (kind === "app.action") {
      for (const name of config.required || []) {
        if (isBlank(config.args?.[name])) add(node.id, `${name[0].toUpperCase()}${name.slice(1).replaceAll("_", " ")} is needed.`);
      }
    }

    const before = ancestorsOf(graph, node.id);
    for (const key of referencedSteps(config)) {
      if (BUILT_INS.includes(key)) continue;
      const source = byKey.get(key);
      if (!source) add(node.id, `It uses {{${key}}}, but no step has that name.`);
      else if (!before.has(source.id)) add(node.id, `It uses ${source.data.label}, which doesn't run before it.`);
    }

    const inLoops = loops.filter((loop) => bodies.get(loop.id).has(node.id));
    if (inLoops.length && kind === "logic.loop") add(node.id, "A For each can't sit inside another For each.");
    if (inLoops.length && kind === "logic.wait") add(node.id, "Wait can't be used inside a For each.");
    for (const loop of inLoops) {
      const body = bodies.get(loop.id);
      if (incoming(graph, node.id).some((edge) => edge.source !== loop.id && !body.has(edge.source)) ||
          incoming(graph, node.id).some((edge) => edge.source === loop.id && edge.sourceHandle === "done")) {
        add(node.id, "A step repeated by For each can only follow steps on its Each item path.");
      }
    }
  }

  return problems;
}

// Edges left behind by a removed step or path are dropped before saving.
export function cleanEdges(graph) {
  const nodes = new Map(graph.nodes.map((node) => [node.id, node]));
  return graph.edges.filter((edge) => {
    const source = nodes.get(edge.source);
    return source && nodes.has(edge.target) && exitsOf(source).some((exit) => exit.id === (edge.sourceHandle || "next"));
  });
}

// Only what defines the workflow is stored; React Flow's own measurements aren't.
export function storedGraph({ nodes, edges, settings }) {
  const graph = {
    nodes: nodes.map(({ id, position, data }) => ({
      id,
      type: "step",
      position: { x: Math.round(position.x), y: Math.round(position.y) },
      data: {
        kind: data.kind,
        key: data.key,
        label: data.label,
        config: data.config,
        ...(data.disabled ? { disabled: true } : {}),
        ...(data.retries !== undefined ? { retries: data.retries } : {}),
        ...(data.onError === "continue" ? { onError: "continue" } : {}),
      },
    })),
    edges: edges.map(({ id, source, target, sourceHandle }) => ({ id, source, target, sourceHandle: sourceHandle || "next" })),
    ...(settings ? { settings: settingsOf({ settings }) } : {}),
  };
  return { ...graph, edges: cleanEdges(graph) };
}
