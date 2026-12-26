import { invokeLLM } from "@/lib/ai.server";
import { buildFlow } from "@/lib/automations/build";
import { exitsOf, isTrigger, OPERATORS, stepOf, STEPS } from "@/lib/automations/catalog";
import { cleanConfig } from "@/lib/automations/clean";
import { storedGraph, wouldLoopBack } from "@/lib/automations/graph";

// Turns a description in plain words into a draft. The AI answers in the short
// form buildFlow() takes; everything it says is checked here before it is used.
const MAX_DRAFT_STEPS = 20;
const NAME = /^[a-z][a-z0-9_]{0,39}$/;
const FAILED = "We couldn't turn that into an automation. Try describing what starts it and what should happen.";

// Accounts, files and app actions depend on what the person has, so they choose.
const CHOSEN_BY_HAND = ["account", "file", "tool", "columns", "webhook"];
const LISTS = ["rules", "pairs", "cases", "days"];

const FORMATS = {
  rules: `JSON list like [{"left":"{{trigger.subject}}","op":"contains","right":"invoice"}], op is one of ${OPERATORS.map((operator) => operator.value).join(", ")}`,
  pairs: 'JSON list like [{"name":"summary","value":"One sentence"}], names in snake_case',
  cases: 'JSON list like [{"value":"billing"},{"value":"technical"}], at most 6',
  days: 'JSON list of weekdays, "0" is Sunday and "6" is Saturday, like ["1","5"]',
  time: "HH:MM, 24-hour",
  json: "an example JSON object",
  timezone: "IANA name, only when the person names a place or time zone",
  template: "text, may hold {{references}}",
};

const MORE_OUTPUTS = {
  "trigger.manual": "every name in sample",
  "trigger.form": "answers.<question in snake_case>, like answers.email",
  "trigger.webhook": "body.<name>",
  "logic.set": "every name in values",
  "ai.ask": "with format details: every name in details instead of text",
};
const EXITS = { "logic.switch": "case_1, case_2 and so on in the order of cases, then else" };

function describe(kind) {
  const step = STEPS[kind];
  const fields = step.fields
    .filter((field) => !CHOSEN_BY_HAND.includes(field.type))
    .map((field) => {
      const format = field.options ? `one of ${field.options.map((option) => option.value).join(", ")}` : FORMATS[field.type] || (field.type === "number" ? `${field.min} to ${field.max}` : "text");
      return `  - ${field.name}${field.required ? " (needed)" : ""}: ${field.label}. ${format}`;
    });
  const outputs = [...step.outputs(step.defaults).map((output) => output.path), MORE_OUTPUTS[kind]].filter(Boolean);
  const exits = EXITS[kind] || exitsOf({ data: { kind, config: step.defaults } }).map((exit) => exit.id).join(", ");
  return [`${kind}: ${step.description}`, `  exits: ${exits}`, `  outputs: ${outputs.join("; ")}`, ...fields].join("\n");
}

const system = () => `You design workflows for an automation editor. Turn the person's description into steps and links, using only the step kinds below.

Rules:
- Exactly one step is a trigger, and it comes first. Add at least one step after it, and no more than the description needs (at most ${MAX_DRAFT_STEPS}).
- Name the trigger "trigger". Name every other step after the last part of its kind with a number: ask_1, ask_2, if_1, email_1.
- label is a short plain title for the step, like "Judge the message".
- config lists the fields to set. value is always text; where a field takes a JSON list, write that JSON as text. Leave a field out to keep its default.
- To use what an earlier step produced, write {{name.output}}, like {{trigger.subject}} or {{ask_1.text}}. Only refer to steps that run before. {{today}} and {{now}} also work.
- links join steps: from, exit (one of that step's exits, usually next) and to. Every step after the trigger needs a link leading to it. Links never lead back.
- Steps inside logic.loop start from its item exit; what follows the loop starts from done. Never put a loop or a wait inside a loop.
- Mailboxes, calendars, forms, spreadsheets, their columns, and app actions are chosen by the person later. Never invent addresses or email recipients; leave them out when they aren't given.
- Text that has to be written, such as a reply, a summary or a report, comes from an ai.ask step; later steps then use its text.
- When the AI has to decide something, use ai.ask with format details and say what each value may be, then logic.if or logic.switch.
- Add only what was asked for: no extra conditions or alerts.

Step kinds:
${Object.keys(STEPS).map(describe).join("\n")}`;

const object = (properties) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
const string = { type: "string" };
const ANSWER = object({
  name: { type: "string", description: "A short title in plain words, like: Sort contact form messages" },
  description: { type: "string", description: "One plain sentence on what it does. Never empty" },
  steps: {
    type: "array",
    items: object({
      name: string,
      kind: { type: "string", enum: Object.keys(STEPS) },
      label: string,
      config: { type: "array", items: object({ field: string, value: string }) },
    }),
  },
  links: { type: "array", items: object({ from: string, exit: string, to: string }) },
});

function isTimezone(value) {
  try {
    return Boolean(value && Intl.DateTimeFormat("en", { timeZone: value }));
  } catch {
    return false;
  }
}

function readConfig(kind, entries, timezone) {
  const given = {};
  for (const entry of Array.isArray(entries) ? entries : []) {
    const field = stepOf(kind).fields.find((item) => item.name === entry?.field);
    if (!field || CHOSEN_BY_HAND.includes(field.type)) continue;
    try {
      given[field.name] = LISTS.includes(field.type) && typeof entry.value === "string" ? JSON.parse(entry.value) : entry.value;
    } catch {
      // Not the list that was asked for: the field keeps its default.
    }
  }
  const config = cleanConfig(kind, given);
  // Paths are named by their order, which is how the AI refers to them.
  if (config.cases) config.cases = config.cases.slice(0, 6).map((item, index) => ({ ...item, id: `case_${index + 1}` }));
  if ("timezone" in stepOf(kind).defaults && !isTimezone(config.timezone)) config.timezone = timezone;
  return config;
}

// The AI's answer as a draft, or null when it can't be one.
export function toDraft(answer, timezone = "UTC") {
  const given = Array.isArray(answer?.steps) ? answer.steps : [];
  const names = new Set(given.map((step) => step?.name));
  if (given.length < 2 || given.length > MAX_DRAFT_STEPS || names.size !== given.length) return null;
  if (!given.every((step) => NAME.test(step?.name) && Object.hasOwn(STEPS, step.kind))) return null;
  if (given.filter((step) => isTrigger(step.kind)).length !== 1) return null;

  const steps = {};
  for (const { name, kind, label, config } of given) {
    steps[name] = [kind, { label: String(label || "").trim().slice(0, 80), config: readConfig(kind, config, timezone) }];
  }

  const links = [];
  const edges = [];
  for (const { from, exit, to } of (Array.isArray(answer.links) ? answer.links : []).filter(Boolean)) {
    if (!names.has(from) || !names.has(to) || isTrigger(steps[to][0]) || wouldLoopBack({ edges }, from, to)) continue;
    const [kind, { config }] = steps[from];
    const exits = exitsOf({ data: { kind, config: { ...stepOf(kind).defaults, ...config } } });
    const said = String(exit || "").trim().toLowerCase();
    const way = exits.length === 1 ? exits[0] : exits.find((item) => [item.id, item.label.toLowerCase()].includes(said));
    const link = way && `${from}.${way.id} > ${to}`;
    if (!link || links.includes(link)) continue;
    links.push(link);
    edges.push({ source: from, target: to });
  }
  if (!edges.some((edge) => isTrigger(steps[edge.source][0]))) return null;

  const flow = buildFlow(steps, links);
  // buildFlow numbers the steps itself; references follow from the AI's names.
  const keys = new Map(given.map((step, index) => [step.name, flow.nodes[index].data.key]));
  const follow = (config) =>
    JSON.parse(JSON.stringify(config).replace(/(\{\{\s*)([a-z][a-z0-9_]*)/g, (_, open, name) => open + (keys.get(name) || name)));
  return {
    name: String(answer.name || "").trim().slice(0, 120) || "Untitled automation",
    description: String(answer.description || "").trim().slice(0, 500),
    graph: storedGraph({ ...flow, nodes: flow.nodes.map((node) => ({ ...node, data: { ...node.data, config: follow(node.data.config) } })) }),
  };
}

export async function draftFromPrompt(prompt, timezone) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const answer = await invokeLLM({ prompt, system: system(), response_json_schema: ANSWER });
    const draft = toDraft(answer, isTimezone(timezone) ? timezone : "UTC");
    if (draft) return draft;
  }
  throw new Error(FAILED);
}
