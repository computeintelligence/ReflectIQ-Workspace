import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { listTools, getTool } from "@/lib/composio.server";
import { getServiceClient } from "@/lib/supabase-admin.server";
import { STEPS } from "@/lib/automations/catalog";
import { checkGraph, MAX_STEPS, storedGraph, triggerOf } from "@/lib/automations/graph";
import { executeRun } from "@/lib/automations/engine.server";
import { nextCheck } from "@/lib/automations/scheduler.server";
import { sampleTrigger } from "@/lib/automations/triggers.server";

// What the browser can't do for itself: going live, running and stopping. Each
// call first shows that the automation belongs to the person asking.

const Id = z.string().uuid();
const NodeId = z.string().min(1).max(60);
const Slug = z.string().min(1).max(120).regex(/^[a-zA-Z0-9_-]+$/);

const Graph = z.object({
  nodes: z
    .array(
      z.object({
        id: NodeId,
        position: z.object({ x: z.number().finite(), y: z.number().finite() }),
        data: z.object({
          kind: z.enum(Object.keys(STEPS)),
          key: z.string().max(60).regex(/^[a-z][a-z0-9_]*$/),
          label: z.string().max(80),
          config: z.record(z.string(), z.any()),
          disabled: z.boolean().optional(),
          retries: z.number().int().min(0).max(3).optional(),
          onError: z.enum(["stop", "continue"]).optional(),
        }),
      })
    )
    .max(MAX_STEPS),
  edges: z.array(z.object({ id: z.string().max(200), source: NodeId, target: NodeId, sourceHandle: z.string().max(60).nullish() })).max(200),
});

const HOURLY_MANUAL_RUNS = 120;
const RUN_BUDGET_MS = 50000;

async function ownAutomation(admin, id, userId) {
  const { data, error } = await admin.from("automations").select("*").eq("id", id).eq("user_id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw Object.assign(new Error("That automation doesn't exist any more."), { status: 404 });
  return data;
}

function requireValid(graph) {
  const problems = checkGraph(graph).filter((problem) => problem.level === "error");
  if (!problems.length) return;
  const label = graph.nodes.find((node) => node.id === problems[0].nodeId)?.data.label;
  throw new Error(label ? `${label}: ${problems[0].message}` : problems[0].message);
}

async function goLive(admin, automation, graph) {
  requireValid(graph);
  const trigger = triggerOf(graph).data;
  const { error } = await admin
    .from("automations")
    .update({
      published_graph: graph,
      published_at: new Date().toISOString(),
      active: true,
      trigger_kind: trigger.kind,
      trigger_config: trigger.config,
      trigger_state: {},
      next_run_at: nextCheck(graph),
      consecutive_failures: 0,
    })
    .eq("id", automation.id);
  if (error) throw new Error(error.message);
}

export const publishAutomation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: Id, graph: Graph }))
  .handler(async ({ data, context }) => {
    const admin = await getServiceClient();
    const automation = await ownAutomation(admin, data.id, context.user.id);
    const graph = storedGraph(data.graph);
    await goLive(admin, automation, graph);
    const { error } = await admin.from("automations").update({ graph }).eq("id", automation.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const setAutomationActive = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: Id, active: z.boolean() }))
  .handler(async ({ data, context }) => {
    const admin = await getServiceClient();
    const automation = await ownAutomation(admin, data.id, context.user.id);
    if (data.active) {
      await goLive(admin, automation, automation.published_graph || automation.graph);
    } else {
      const { error } = await admin.from("automations").update({ active: false, next_run_at: null }).eq("id", automation.id);
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

// Runs the workflow now and stays with it. The page supplies the run's id so it
// can follow each step while this call is still working.
async function runNow({ admin, automation, runId, graph, triggerData, isTest }) {
  const { count } = await admin
    .from("automation_runs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", automation.user_id)
    .is("dedupe_key", null)
    .gte("created_date", new Date(Date.now() - 3600000).toISOString());
  if ((count || 0) >= HOURLY_MANUAL_RUNS) throw new Error("That's a lot of runs in one hour. Try again a little later.");

  const { data: run, error } = await admin
    .from("automation_runs")
    .insert({
      id: runId,
      automation_id: automation.id,
      user_id: automation.user_id,
      status: "running",
      trigger_kind: triggerOf(graph).data.kind,
      trigger_data: triggerData,
      graph,
      is_test: isTest,
      lease_token: crypto.randomUUID(),
      lease_until: new Date(Date.now() + 180000).toISOString(),
      started_at: new Date().toISOString(),
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);

  const status = await executeRun(admin, run, { deadline: Date.now() + RUN_BUDGET_MS });
  // Too long for one call: the background runner takes over from here.
  if (status === "queued") await admin.rpc("automation_kick");
  return { runId, status };
}

export const runAutomation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: Id, runId: Id, graph: Graph.optional() }))
  .handler(async ({ data, context }) => {
    const admin = await getServiceClient();
    const automation = await ownAutomation(admin, data.id, context.user.id);
    const graph = data.graph ? storedGraph(data.graph) : automation.published_graph;
    if (!graph) throw new Error("Turn this automation on before running it.");
    requireValid(graph);
    const triggerData = await sampleTrigger({ admin, userId: context.user.id, node: triggerOf(graph) });
    return runNow({ admin, automation, runId: data.runId, graph, triggerData, isTest: Boolean(data.graph) });
  });

// The same starting data through the workflow as it is now, so a fix can be
// proved on exactly the case that failed.
export const retryAutomationRun = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: Id, runId: Id }))
  .handler(async ({ data, context }) => {
    const admin = await getServiceClient();
    const { data: past } = await admin.from("automation_runs").select("*").eq("id", data.id).eq("user_id", context.user.id).maybeSingle();
    if (!past) throw new Error("That run isn't in the history any more.");
    const automation = await ownAutomation(admin, past.automation_id, context.user.id);
    const graph = past.is_test ? automation.graph : automation.published_graph || automation.graph;
    requireValid(graph);
    if (triggerOf(graph).data.kind !== past.trigger_kind) throw new Error("The trigger has changed since, so this run can't be repeated.");
    return runNow({ admin, automation, runId: data.runId, graph, triggerData: past.trigger_data, isTest: past.is_test });
  });

export const cancelAutomationRun = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: Id }))
  .handler(async ({ data, context }) => {
    const admin = await getServiceClient();
    const { error } = await admin
      .from("automation_runs")
      .update({ status: "cancelled", finished_at: new Date().toISOString(), lease_token: null, lease_until: null })
      .eq("id", data.id)
      .eq("user_id", context.user.id)
      .in("status", ["queued", "running", "waiting"]);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const renewWebhookKey = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: Id }))
  .handler(async ({ data, context }) => {
    const admin = await getServiceClient();
    const automation = await ownAutomation(admin, data.id, context.user.id);
    const key = [...crypto.getRandomValues(new Uint8Array(24))].map((byte) => byte.toString(16).padStart(2, "0")).join("");
    const { error } = await admin.from("automations").update({ webhook_key: key }).eq("id", automation.id);
    if (error) throw new Error(error.message);
    return { key };
  });

export const searchAppActions = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ toolkit: Slug, search: z.string().max(80).default("") }))
  .handler(async ({ data }) => {
    const tools = await listTools(data.toolkit, { search: data.search, limit: 60 });
    return tools
      .filter((tool) => !tool.tags.includes("deprecated"))
      .map(({ slug, name, description, tags }) => ({
        slug,
        name,
        description: description.slice(0, 240),
        readOnly: tags.includes("readOnlyHint"),
        deletes: tags.includes("destructiveHint") || /(^|_)(DELETE|REMOVE|TRASH)_/.test(slug),
        common: tags.includes("important"),
      }))
      // Everyday actions first; the ones that destroy data are never the first offer.
      .sort((a, b) => Number(a.deletes) - Number(b.deletes) || Number(b.common) - Number(a.common));
  });

export const getAppAction = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ slug: Slug }))
  .handler(async ({ data }) => {
    const { slug, name, inputParameters } = await getTool(data.slug);
    const required = inputParameters.required || [];
    return {
      slug,
      name,
      fields: Object.entries(inputParameters.properties || {}).map(([key, schema]) => ({
        name: key,
        label: schema.title || key.replaceAll("_", " "),
        description: String(schema.description || "").slice(0, 300),
        type: schema.type || schema.anyOf?.find((option) => option.type !== "null")?.type || "string",
        options: (schema.enum || []).map(String),
        fallback: ["string", "number", "boolean"].includes(typeof schema.default) ? String(schema.default) : "",
        required: required.includes(key),
      })),
    };
  });
