import { STEPS } from "@/lib/automations/catalog";
import { cleanConfig } from "@/lib/automations/clean";
import { MAX_STEPS, storedGraph } from "@/lib/automations/graph";
import { GraphSchema } from "@/lib/automations/schema";
import { settingsOf } from "@/lib/automations/settings";

// An automation as a file, to keep a copy or hand it to someone else.
const APP = "reflectiq-automation";
const VERSION = 1;
const MAX_CHARACTERS = 1000000;

// Headers are where keys and passwords go, so a file only keeps their names.
const withoutSecrets = (graph) => ({
  ...graph,
  nodes: graph.nodes.map((node) =>
    Array.isArray(node.data.config?.headers)
      ? { ...node, data: { ...node.data, config: { ...node.data.config, headers: node.data.config.headers.map(({ name }) => ({ name, value: "" })) } } }
      : node
  ),
});

export const toFile = ({ name, description, graph }) =>
  JSON.stringify({ app: APP, version: VERSION, name, description: description || "", graph: withoutSecrets(storedGraph(graph)) }, null, 2);

export function fromFile(text) {
  if (String(text).length > MAX_CHARACTERS) throw new Error("That file is too large to be an automation.");
  let file;
  try {
    file = JSON.parse(text);
  } catch {
    throw new Error("We couldn't read that file. Choose one exported from Automations.");
  }
  if (file?.app !== APP || !Array.isArray(file.graph?.nodes)) throw new Error("That file isn't an exported automation.");
  if (file.version !== VERSION) throw new Error("That file comes from a different version of Automations and can't be opened here.");

  const { nodes } = file.graph;
  if (nodes.length > MAX_STEPS) throw new Error(`That automation has ${nodes.length} steps. The most you can have is ${MAX_STEPS}.`);
  const unknown = nodes.find((node) => !Object.hasOwn(STEPS, String(node?.data?.kind)));
  if (unknown) throw new Error(`That file has a kind of step we don't know: ${String(unknown?.data?.kind).slice(0, 60)}.`);

  // Settings are checked one by one below, so a bad one doesn't refuse the file.
  const { success, data } = GraphSchema.omit({ settings: true }).safeParse(file.graph);
  if (!success || new Set(nodes.map((node) => node.id)).size !== nodes.length) throw new Error("That file is damaged, so it can't be opened.");

  return {
    name: String(file.name || "").trim().slice(0, 120) || "Imported automation",
    description: String(file.description || "").slice(0, 500),
    graph: storedGraph({
      nodes: data.nodes.map((node) => ({
        ...node,
        data: { ...node.data, config: { ...structuredClone(STEPS[node.data.kind].defaults), ...cleanConfig(node.data.kind, node.data.config) } },
      })),
      edges: data.edges,
      // The file may be someone else's: failures here must not be emailed to them.
      settings: file.graph.settings && { ...settingsOf(file.graph), alertEmail: null },
    }),
  };
}
