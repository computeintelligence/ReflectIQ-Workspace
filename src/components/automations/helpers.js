import { stepOf } from "@/lib/automations/catalog";
import { reachableFrom, triggerOf } from "@/lib/automations/graph";
import { describeSchedule } from "@/lib/automations/schedule";
import { ago, lasted } from "@/lib/automations/time";

export const PANEL = "rounded-3xl bg-surface shadow-soft ring-1 ring-line/60";

export function startsWhen(graph) {
  const trigger = triggerOf(graph)?.data;
  if (!trigger) return "No trigger yet";
  return trigger.kind === "trigger.schedule" ? describeSchedule(trigger.config) : stepOf(trigger.kind)?.label;
}

// The kinds of step that will run, in the order they appear on the canvas.
export function orderedKinds(graph) {
  const trigger = triggerOf(graph);
  const live = trigger ? reachableFrom(graph, [trigger.id]) : new Set(graph.nodes.map((node) => node.id));
  return graph.nodes.filter((node) => live.has(node.id)).sort((a, b) => a.position.y - b.position.y).map((node) => node.data.kind);
}

export function stateOf({ active, published_at }) {
  if (active) return "live";
  return published_at ? "off" : "draft";
}

// Why an automation needs a look, or an empty string.
export function problemOf({ active, trigger_state, last_status, last_run_at }) {
  if (active && trigger_state?.error) return `Mailbox check failed: ${trigger_state.error}`;
  if (last_status !== "failed") return "";
  return active ? `The last run failed ${ago(last_run_at)}` : "Turned off, and its last run failed";
}

export function howLong(ms) {
  if (ms === null || ms === undefined || ms < 3600000) return lasted(ms);
  const hours = Math.floor(ms / 3600000);
  return hours < 48 ? `${hours} h ${Math.floor((ms % 3600000) / 60000)} min` : `${Math.floor(hours / 24)} days ${hours % 24} h`;
}

export const runTime = ({ started_at, finished_at }) =>
  started_at && finished_at ? Math.max(0, new Date(finished_at) - new Date(started_at)) : null;

export function saveFile(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const fileNameOf = (name) => name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "automation";
