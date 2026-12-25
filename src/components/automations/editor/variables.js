import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { stepOf } from "@/lib/automations/catalog";
import { getFileSnapshot, keys } from "@/lib/automations/client";
import { formFields } from "@/lib/automations/forms";
import { ancestorsOf, loopBody, triggerOf } from "@/lib/automations/graph";
import { asText, readPath } from "@/lib/automations/template";

export const useFileSnapshot = (id) =>
  useQuery({ queryKey: [...keys.all, "file", id], queryFn: () => getFileSnapshot(id), enabled: Boolean(id) });

// What each step produced the last time the workflow ran, by reference name.
export function lastOutputs(graph, steps) {
  const outputs = {};
  const byId = new Map(graph.nodes.map((node) => [node.id, node]));
  for (const step of steps || []) {
    const node = byId.get(step.node_id);
    if (node && step.output && !step.output.shortened) outputs[node.data.key] = step.output;
  }
  // Inside a For each, "current item" is shown using the first one of its list.
  for (const node of graph.nodes) {
    if (node.data.kind !== "logic.loop") continue;
    const list = readPath(outputs, String(node.data.config.list).replace(/^\s*\{\{\s*|\s*\}\}\s*$/g, ""));
    if (Array.isArray(list) && list.length) outputs[node.data.key] = { ...outputs[node.data.key], item: list[0], number: 1, count: list.length };
  }
  return outputs;
}

function nested(value, prefix, depth = 0) {
  if (!value || typeof value !== "object" || depth > 3) return [];
  const entries = Array.isArray(value) ? value.slice(0, 1).map((item, index) => [`[${index}]`, item]) : Object.entries(value).slice(0, 40);
  return entries.flatMap(([key, child]) => {
    if (!Array.isArray(value) && !/^[\w-]+$/.test(key)) return [];
    const path = Array.isArray(value) ? prefix + key : prefix ? `${prefix}.${key}` : key;
    return [{ path, label: path }, ...nested(child, path, depth + 1)];
  });
}

// The values a step may use: everything produced by the steps before it, named
// from the catalog and completed with what the last run really returned.
export function useVariables(graph, nodeId, outputs) {
  const trigger = triggerOf(graph);
  const formId = trigger?.data.kind === "trigger.form" ? trigger.data.config.formId : "";
  const { data: form } = useFileSnapshot(formId);

  return useMemo(() => {
    const before = ancestorsOf(graph, nodeId);
    const sources = graph.nodes.filter((node) => before.has(node.id)).sort((a, b) => b.position.y - a.position.y);
    const groups = sources.map((node) => {
      const { kind, key, label, config } = node.data;
      const inside = kind === "logic.loop" && loopBody(graph, node.id).has(nodeId);
      const known = (stepOf(kind)?.outputs?.(config, { formFields: formFields(form?.snapshot) }) || []).filter(
        (item) => kind !== "logic.loop" || (inside ? item.path !== "results" : ["results", "count"].includes(item.path))
      );
      const seen = new Set(known.map((item) => item.path));
      const found = nested(outputs[key], "").filter((item) => !seen.has(item.path) && (kind !== "logic.loop" || inside === item.path.startsWith("item")));
      const fallible = node.data.onError === "continue" && !seen.has("error") ? [{ path: "error", label: "Error, if it failed" }] : [];
      return {
        key,
        kind,
        label,
        items: [...known, ...fallible, ...found].slice(0, 80).map((item) => ({
          ...item,
          token: `{{${key}.${item.path}}}`,
          sample: asText(readPath(outputs, `${key}.${item.path}`)).replace(/\s+/g, " ").slice(0, 80),
        })),
      };
    });
    return [
      ...groups,
      { key: "general", label: "General", items: [{ path: "today", label: "Today's date", token: "{{today}}", sample: "" }, { path: "now", label: "Date and time (UTC)", token: "{{now}}", sample: "" }] },
    ].filter((group) => group.items.length);
  }, [graph, nodeId, outputs, form]);
}
