import { supabase } from "@/api/supabaseClient";
import { storedGraph } from "@/lib/automations/graph";

// The browser's reads and draft edits, under row-level security. Going live and
// running go through src/lib/automation-fns.js.
const LIST_COLUMNS = "id, name, description, graph, active, trigger_kind, trigger_state, next_run_at, last_run_at, last_status, published_at, updated_date";
const RUN_COLUMNS = "id, automation_id, status, trigger_kind, is_test, error, resume_at, started_at, finished_at, created_date";

const unwrap = ({ data, error }) => {
  if (error) throw new Error(error.message);
  return data;
};

export const keys = {
  all: ["automations"],
  one: (id) => ["automations", "one", id],
  runs: (id) => ["automations", "runs", id || "all"],
  versions: (id) => ["automations", "versions", id],
  steps: (runId) => ["automations", "steps", runId],
};

export const isActive = (status) => ["queued", "running", "waiting"].includes(status);

export const listAutomations = async () =>
  unwrap(await supabase.from("automations").select(LIST_COLUMNS).order("updated_date", { ascending: false }).limit(200));

export const getAutomation = async (id) => unwrap(await supabase.from("automations").select("*").eq("id", id).maybeSingle());

export const createAutomation = async ({ name, description = "", graph = { nodes: [], edges: [] } }) =>
  unwrap(await supabase.from("automations").insert({ name: name.slice(0, 120), description, graph: storedGraph(graph) }).select("id").single());

export async function saveDraft(id, changes) {
  const saved = unwrap(await supabase.from("automations").update(changes).eq("id", id).select("id"));
  if (!saved.length) throw new Error("This automation doesn't exist any more.");
}

export const deleteAutomation = async (id) => unwrap(await supabase.from("automations").delete().eq("id", id));

export async function listRuns(automationId, limit = 40) {
  let query = supabase.from("automation_runs").select(automationId ? RUN_COLUMNS : `${RUN_COLUMNS}, automations(name)`);
  if (automationId) query = query.eq("automation_id", automationId);
  return unwrap(await query.order("created_date", { ascending: false }).limit(limit));
}

export const listSteps = async (runId) =>
  unwrap(await supabase.from("automation_run_steps").select("*").eq("run_id", runId).order("started_at", { ascending: true }).limit(700));

export async function weekStats() {
  const since = new Date(Date.now() - 7 * 86400000).toISOString();
  const count = async (status) => {
    let query = supabase.from("automation_runs").select("id", { count: "exact", head: true }).eq("is_test", false).gte("created_date", since);
    if (status) query = query.eq("status", status);
    const { count: total, error } = await query;
    if (error) throw new Error(error.message);
    return total || 0;
  };
  const [runs, succeeded, failed] = await Promise.all([count(), count("succeeded"), count("failed")]);
  return { runs, succeeded, failed };
}

// Real runs of the last days, for charts. The database hands out at most 1000
// rows at a time.
export async function listActivity(days = 14) {
  const since = new Date(Date.now() - days * 86400000).toISOString();
  const page = async (from) =>
    unwrap(
      await supabase
        .from("automation_runs")
        .select("id, automation_id, status, created_date, started_at, finished_at")
        .eq("is_test", false)
        .gte("created_date", since)
        .order("created_date", { ascending: false })
        .order("id")
        .range(from, from + 999)
    );
  const first = await page(0);
  return first.length < 1000 ? first : [...first, ...(await page(1000))];
}

export const listVersions = async (id) =>
  unwrap(await supabase.from("automation_versions").select("id, number, graph, note, created_date").eq("automation_id", id).order("number", { ascending: false }).limit(30));

export const listFilesOfKind = async (kind) =>
  unwrap(await supabase.from("doc_files").select("id, title").eq("kind", kind).order("updated_date", { ascending: false }).limit(200));

export const getFileSnapshot = async (id) =>
  unwrap(await supabase.from("doc_files").select("id, title, snapshot").eq("id", id).maybeSingle());
