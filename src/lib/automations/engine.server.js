import { exitsOf, stepOf } from "@/lib/automations/catalog";
import { incoming, loopBody, reachableFrom, triggerOf } from "@/lib/automations/graph";
import { listOf, prepareStep, requireAccess } from "@/lib/automations/actions.server";
import { settingsOf } from "@/lib/automations/settings";
import { StepError } from "@/lib/automations/step-error.server";
import { renderValue } from "@/lib/automations/template";
import { triggerOutput } from "@/lib/automations/triggers.server";
import { sendMail } from "@/lib/mail-calendar.server";

// Runs one automation, one step at a time, saving after each. Because everything
// a run knows is stored, it can pause for days, continue in a later call when
// time runs out, or be picked up by another server after a crash.
//
// state.nodes    how each step ended: { status: done | skipped | waiting, exit }
// state.outputs  what each step produced, by the name references use
// state.loops    how far each For each has got
// state.inflight the step being carried out right now, to notice an interrupted one
const LEASE_MS = 3 * 60000;
const STEP_TIMEOUT_MS = 75000;
const MAX_OUTPUT = 256 * 1024;
const MAX_STATE = 2 * 1024 * 1024;
const MAX_STEPS_PER_RUN = 600;
const LOG_LIMIT = 16000;
const FAILURES_BEFORE_OFF = 10;

class LostRun extends Error {}
class OutOfTime extends Error {}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function forLog(value) {
  if (value === undefined) return null;
  const text = JSON.stringify(value);
  return text.length > LOG_LIMIT ? { shortened: `${text.slice(0, LOG_LIMIT)}…` } : value;
}

function withTimeout(work) {
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("The step took too long and was stopped.")), STEP_TIMEOUT_MS);
  });
  return Promise.race([work, limit]).finally(() => clearTimeout(timer));
}

export async function executeRun(admin, run, { deadline }) {
  const graph = run.graph;
  const state = { nodes: {}, outputs: {}, loops: {}, steps: 0, ...run.state };
  const trigger = triggerOf(graph);
  const live = reachableFrom(graph, [trigger.id]);
  const byId = new Map(graph.nodes.map((node) => [node.id, node]));
  const context = { admin, userId: run.user_id, automationId: run.automation_id };

  // Every save proves this call still holds the run. Once it was cancelled or
  // handed to someone else nothing more is written and nothing more is done.
  const save = async (changes = {}) => {
    if (JSON.stringify(state).length > MAX_STATE) throw new StepError("This run collected too much data. Work with fewer or smaller items.");
    const { data, error } = await admin
      .from("automation_runs")
      .update({ state, lease_until: new Date(Date.now() + LEASE_MS).toISOString(), ...changes })
      .eq("id", run.id)
      .eq("lease_token", run.lease_token)
      .eq("status", "running")
      .select("id");
    if (error) throw new Error(error.message);
    if (!data.length) throw new LostRun();
  };

  const openStep = async (node, iteration, input) => {
    const { data, error } = await admin
      .from("automation_run_steps")
      .insert({
        run_id: run.id,
        user_id: run.user_id,
        node_id: node.id,
        kind: node.data.kind,
        label: node.data.label || "",
        iteration: iteration || null,
        status: "running",
        input: forLog(input),
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return data.id;
  };
  const closeStep = (id, changes) => admin.from("automation_run_steps").update(changes).eq("id", id);

  const scope = () => {
    const now = new Date();
    return {
      ...state.outputs,
      now: now.toISOString(),
      today: now.toISOString().slice(0, 10),
      run: { id: run.id, test: run.is_test },
    };
  };

  // Carries out one step with its retries. Returns how it ended.
  async function perform(node, iteration) {
    const { kind, key, disabled, onError } = node.data;
    if (disabled) {
      state.outputs[key] = {};
      return { status: "done", exit: exitsOf(node)[0].id };
    }
    state.steps += 1;
    if (state.steps > MAX_STEPS_PER_RUN) throw new StepError(`A run can carry out up to ${MAX_STEPS_PER_RUN} steps.`);

    const hasEffect = Boolean(stepOf(kind)?.effect);
    const began = Date.now();
    let stepId;
    let attempts = 0;
    try {
      const prepared = prepareStep(node, scope());
      stepId = await openStep(node, iteration, prepared.record);
      if (hasEffect) state.inflight = node.id;
      await save();

      const tries = 1 + (node.data.retries ?? stepOf(kind)?.retries ?? 0);
      let result;
      for (;;) {
        attempts += 1;
        try {
          result = await withTimeout(Promise.resolve(prepared.run(context)));
          break;
        } catch (error) {
          if (error.fatal || attempts >= tries) throw error;
          await sleep(1000 * 3 ** (attempts - 1));
        }
      }
      delete state.inflight;

      if (result.waitUntil) {
        await closeStep(stepId, { status: "waiting", output: { until: result.waitUntil } });
        return { status: "waiting", until: result.waitUntil, stepId };
      }
      if (JSON.stringify(result.output ?? null).length > MAX_OUTPUT) {
        throw new StepError("This step returned more data than an automation can hold. Ask for less at a time.");
      }
      state.outputs[key] = result.output ?? {};
      await closeStep(stepId, { status: "succeeded", output: forLog(result.output), attempts, duration_ms: Date.now() - began });
      return { status: "done", exit: result.exit || "next" };
    } catch (error) {
      if (error instanceof LostRun) throw error;
      delete state.inflight;
      const message = String(error?.message || "The step failed.").slice(0, 1000);
      if (!stepId) stepId = await openStep(node, iteration, node.data.config);
      await closeStep(stepId, { status: "failed", error: message, attempts: Math.max(1, attempts), duration_ms: Date.now() - began });
      if (onError !== "continue") throw new StepError(`${node.data.label}: ${message}`);
      state.outputs[key] = { error: message };
      return { status: "done", exit: exitsOf(node).at(-1).id };
    }
  }

  // Works through a set of steps. One is ready once everything leading to it has
  // ended and at least one way in was taken; when none was, it is skipped.
  async function runSteps(ids, nodes, iteration) {
    const taken = (edge) => {
      const source = nodes[edge.source] || state.nodes[edge.source];
      return source?.status === "done" && source.exit === (edge.sourceHandle || "next");
    };
    let last;
    for (;;) {
      const settled = (id) => ["done", "skipped"].includes((nodes[id] || (iteration ? state.nodes[id] : null))?.status);
      const open = [...ids].filter((id) => !nodes[id]);
      const ready = open.filter((id) => incoming(graph, id).filter((edge) => live.has(edge.source)).every((edge) => settled(edge.source)));
      if (!ready.length) return last;

      const id = ready[0];
      const node = byId.get(id);
      if (!incoming(graph, id).some(taken)) {
        nodes[id] = { status: "skipped" };
        continue;
      }
      // Items of a loop are checkpointed together, so a loop only stops between them.
      if (!iteration && Date.now() > deadline) throw new OutOfTime();
      nodes[id] = node.data.kind === "logic.loop" && !node.data.disabled ? await runLoop(node) : await perform(node, iteration);
      last = state.outputs[node.data.key];
      if (!iteration) await save();
    }
  }

  async function runLoop(node) {
    const { key, config } = node.data;
    const body = loopBody(graph, node.id);
    let progress = state.loops[node.id];
    if (!progress) {
      const all = listOf(renderValue(config.list, scope()));
      const items = all.slice(0, Number(config.limit) || 50);
      const stepId = await openStep(node, null, { items: items.length, ...(all.length > items.length ? { left_out: all.length - items.length } : {}) });
      progress = { items, index: 0, results: [], stepId, began: Date.now() };
      state.loops[node.id] = progress;
      await save();
    }
    const count = progress.items.length;
    // While the body runs, the loop itself counts as having gone to "Each item".
    while (progress.index < count) {
      if (Date.now() > deadline) throw new OutOfTime();
      const number = progress.index + 1;
      // A path not taken for this item must not show the previous item's values.
      for (const id of body) delete state.outputs[byId.get(id).data.key];
      state.outputs[key] = { item: progress.items[progress.index], number, count };
      try {
        const result = await runSteps(body, { [node.id]: { status: "done", exit: "item" } }, number);
        progress.results.push(result ?? null);
      } catch (error) {
        if (!(error instanceof LostRun)) {
          await closeStep(progress.stepId, { status: "failed", error: `Stopped at item ${number} of ${count}.`, duration_ms: Date.now() - progress.began });
        }
        throw error;
      }
      progress.index += 1;
      await save();
    }
    state.outputs[key] = { count, results: progress.results };
    await closeStep(progress.stepId, { status: "succeeded", output: forLog(state.outputs[key]), duration_ms: Date.now() - progress.began });
    // The items are done with; keeping them would only make later saves heavier.
    state.loops[node.id] = { done: true };
    return { status: "done", exit: "done" };
  }

  // Steps inside a loop belong to that loop, not to the run's own sequence.
  const repeated = new Set(graph.nodes.filter((node) => node.data.kind === "logic.loop").flatMap((node) => [...loopBody(graph, node.id)]));
  const topLevel = [...live].filter((id) => id !== trigger.id && !repeated.has(id));

  try {
    if (state.inflight) {
      const label = byId.get(state.inflight)?.data.label || "A step";
      await admin
        .from("automation_run_steps")
        .update({ status: "failed", error: "Interrupted while running." })
        .eq("run_id", run.id)
        .eq("status", "running");
      throw new StepError(`${label} was interrupted. It wasn't repeated, because it may already have gone through.`);
    }

    if (!state.nodes[trigger.id]) {
      const stepId = await openStep(trigger, null, null);
      let output;
      try {
        output = await triggerOutput({ ...context, kind: trigger.data.kind, data: run.trigger_data });
      } catch (error) {
        await closeStep(stepId, { status: "failed", error: error.message });
        throw error;
      }
      state.outputs[trigger.data.key] = output;
      state.nodes[trigger.id] = { status: "done", exit: "next" };
      await closeStep(stepId, { status: "succeeded", output: forLog(output), duration_ms: 0 });
      await save();
    }

    for (const [id, node] of Object.entries(state.nodes)) {
      if (node.status !== "waiting" || Date.parse(node.until) > Date.now()) continue;
      const output = { resumed_at: new Date().toISOString() };
      state.outputs[byId.get(id).data.key] = output;
      state.nodes[id] = { status: "done", exit: "next" };
      await closeStep(node.stepId, { status: "succeeded", output });
    }

    await runSteps(topLevel, state.nodes, 0);

    const waits = Object.values(state.nodes).filter((node) => node.status === "waiting").map((node) => node.until);
    if (waits.length) {
      await save({ status: "waiting", resume_at: waits.sort()[0], lease_token: null, lease_until: null });
      return "waiting";
    }
    await save({ status: "succeeded", finished_at: new Date().toISOString(), lease_token: null, lease_until: null });
    await recordOutcome(admin, run, "succeeded");
    return "succeeded";
  } catch (error) {
    if (error instanceof LostRun) return "lost";
    if (error instanceof OutOfTime) {
      await save({ status: "queued", resume_at: new Date().toISOString(), lease_token: null, lease_until: null });
      return "queued";
    }
    const message = String(error?.message || "The run failed.").slice(0, 1000);
    const { data } = await admin
      .from("automation_runs")
      .update({ status: "failed", error: message, finished_at: new Date().toISOString(), lease_token: null, lease_until: null })
      .eq("id", run.id)
      .eq("lease_token", run.lease_token)
      .select("id");
    if (data?.length) await recordOutcome(admin, run, "failed", message);
    return "failed";
  }
}

// The run is over by now, so an alert that can't be emailed is only logged.
async function emailAlert(userId, { toolkit, to }, name, message) {
  try {
    await requireAccess(userId, toolkit, "write");
    const subject = `Automation failed: ${name}`.replace(/\s+/g, " ");
    await withTimeout(sendMail({ userId, toolkit, to, cc: "", bcc: "", subject, body: `${message}\n\nOpen Automations in your workspace to see what happened.` }));
  } catch (error) {
    console.error("automation alert email failed", error);
  }
}

// Keeps the automation's own summary, tells its owner when it fails (as often as
// its settings ask) and turns it off when it keeps failing, so a broken one can't run on unnoticed.
async function recordOutcome(admin, run, status, message) {
  if (run.is_test) return;
  const { data: automation } = await admin.from("automations").select("name, active, consecutive_failures, published_graph").eq("id", run.automation_id).maybeSingle();
  if (!automation) return;
  const failures = status === "failed" ? automation.consecutive_failures + 1 : 0;
  const turnOff = automation.active && failures >= FAILURES_BEFORE_OFF;
  await admin
    .from("automations")
    .update({
      last_run_at: new Date().toISOString(),
      last_status: status,
      consecutive_failures: failures,
      ...(turnOff ? { active: false, next_run_at: null } : {}),
    })
    .eq("id", run.automation_id);
  const { alert, alertEmail } = settingsOf(automation.published_graph);
  const wanted = failures > 0 && (alert === "every" || (alert === "first" && failures === 1));
  if (!wanted && !turnOff) return;
  const notice = turnOff
    ? `“${automation.name}” was turned off after failing ${failures} times in a row.`
    : `“${automation.name}” failed. ${message}`.slice(0, 500);
  await admin.from("notifications").insert({
    user_id: run.user_id,
    created_by_id: run.user_id,
    message: notice,
    type: "error",
    read: false,
    link: `/automations/${run.automation_id}`,
  });
  if (alertEmail) await emailAlert(run.user_id, alertEmail, automation.name, notice);
}
