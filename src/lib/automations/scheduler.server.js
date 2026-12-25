import { getServiceClient } from "@/lib/supabase-admin.server";
import { triggerOf } from "@/lib/automations/graph";
import { nextRuns } from "@/lib/automations/schedule";
import { executeRun } from "@/lib/automations/engine.server";
import { readInbox, scheduleData } from "@/lib/automations/triggers.server";

const RUNS_AT_ONCE = 5;
const TICK_BUDGET_MS = 40000;
const REMEMBERED_MESSAGES = 200;

const minutesFromNow = (minutes) => new Date(Date.now() + minutes * 60000).toISOString();

// When the runner should next look at an automation, or null when its trigger is
// an event that arrives by itself.
export function nextCheck(graph) {
  const { kind, config } = triggerOf(graph).data;
  if (kind === "trigger.schedule") return nextRuns(config)[0].toISOString();
  if (kind === "trigger.email") return new Date().toISOString();
  return null;
}

async function enqueue(admin, automationId, data, dedupe) {
  const { error } = await admin.rpc("enqueue_automation_run", { p_automation: automationId, p_data: data, p_dedupe: dedupe });
  if (error) throw new Error(error.message);
}

async function startDue(admin, automation) {
  const config = automation.trigger_config;
  if (automation.trigger_kind === "trigger.schedule") {
    const due = new Date(automation.next_run_at);
    // After an outage the missed times are made up for once, not one by one.
    await enqueue(admin, automation.id, scheduleData(due, config.timezone || "UTC"), `at:${due.toISOString()}`);
    await admin
      .from("automations")
      .update({ next_run_at: nextRuns(config)[0]?.toISOString() ?? null })
      .eq("id", automation.id)
      .eq("active", true);
    return;
  }

  let state = automation.trigger_state || {};
  try {
    const messages = await readInbox(automation.user_id, config, 25);
    // The first look only notes what is already there: turning an automation on
    // must not start it for last month's mail.
    if (state.seen) {
      for (const message of messages.filter((item) => !state.seen.includes(item.id)).reverse()) {
        await enqueue(admin, automation.id, message, `mail:${message.id}`);
      }
    }
    const ids = messages.map((message) => message.id);
    state = { seen: [...new Set([...ids, ...(state.seen || [])])].slice(0, REMEMBERED_MESSAGES) };
  } catch (error) {
    state = { ...state, error: String(error?.message || "The mailbox couldn't be read.").slice(0, 300) };
  }
  await admin
    .from("automations")
    .update({ trigger_state: state, next_run_at: minutesFromNow(Number(config.minutes) || 5) })
    .eq("id", automation.id)
    .eq("active", true);
}

// One visit from the background runner: queue what is due, then work through the
// queue until it is empty or this call's time is up. Whatever is left is picked
// up by the next visit.
export async function runTick() {
  const admin = await getServiceClient();
  const deadline = Date.now() + TICK_BUDGET_MS;

  const { data: due, error } = await admin.rpc("claim_due_automations", { p_limit: 20 });
  if (error) throw new Error(error.message);
  const started = await Promise.allSettled((due || []).map((automation) => startDue(admin, automation)));
  for (const result of started) if (result.status === "rejected") console.error("automation trigger failed", result.reason);

  let handled = 0;
  while (Date.now() < deadline) {
    const { data: runs, error: claimError } = await admin.rpc("claim_automation_runs", { p_limit: RUNS_AT_ONCE });
    if (claimError) throw new Error(claimError.message);
    if (!runs?.length) break;
    handled += runs.length;
    const results = await Promise.allSettled(runs.map((run) => executeRun(admin, run, { deadline })));
    for (const result of results) if (result.status === "rejected") console.error("automation run failed", result.reason);
  }
  return { due: due?.length || 0, runs: handled };
}
