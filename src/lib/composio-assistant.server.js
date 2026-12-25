import { chatWithTools } from "@/lib/ai.server";
import { listConnections, listTools, runTool } from "@/lib/composio.server";
import { integrationAccessMap } from "@/lib/integration-access.server";

// The assistant's access to the apps a person has connected. It reads that
// person's own connections, offers the tools that match what they asked for,
// runs the calls as that same person — reads and actions alike, so "email this
// to Sam" is actually sent — and hands the answers back as context. Nothing
// here runs for a visitor with no connected app.
const MAX_TOOLKITS = 6;
const MAX_TOOLS = 18;
const MIN_TOOLS = 6;
const MAX_STEPS = 3;
const MAX_CALLS_PER_STEP = 3;
const MAX_RESULT_CHARS = 3500;
const MAX_DIGEST_CHARS = 9000;

const INSTRUCTIONS = `You are the assistant inside ReflectIQ, a documents workspace. The person you are talking to has connected their own apps to it, and you use those apps for them.

Act on what they asked for. When they ask you to send an email, reply to one, create an event, add a row, post a message or save a note, call the tool that does it. Do not describe what could be done and do not ask them to confirm — they asked, so do it, then say what you did.

Fill the arguments from what they wrote. Where a small detail is missing — a greeting, a subject line, a time zone — choose a sensible one instead of asking. Read before you write when the write needs an id from their account: search or list first, then call the action tool with the real ids.

If a call fails, read the error, correct the arguments and call it again once. Never invent data from an app: only report what the tools actually returned.

When you have no tool that can do what was asked in an app, that app is read-only or paused for this person: say you can't change anything there yet, and that they can allow it on the Integrations page.`;

// What the assistant may not do on its own: anything that deletes, trashes or
// otherwise destroys the person's data. Everything else — reads, and the
// create/update/send actions — runs.
const BLOCKED_TAGS = new Set(["destructiveHint"]);
const BLOCKED_PREFIX = /^(DELETE|REMOVE|TRASH|STOP_WATCH|REVOKE|CANCEL_)/;
const DEPRECATED_TAG = "deprecated";

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "your", "you", "are", "can", "please", "about",
  "into", "have", "will", "would", "should", "could", "them", "they", "then", "than", "what", "when",
  "where", "which", "there", "here", "just", "make", "made", "some", "more", "most", "also", "very",
  "need", "want", "like", "get", "got", "let", "all", "any", "how", "who", "why", "our", "out", "not",
  "but", "its", "was", "were", "has", "had", "been", "being", "does", "did", "doing", "now", "new",
  "one", "two", "give", "sending", "sent", "emails", "tell",
]);

// `access` is the level the person set for this app on the Integrations page:
// "write" offers everything allowed, "read" only the tools that look things up.
function usableTool(tool, access = "write") {
  if (!tool?.slug) return false;
  if (tool.tags?.some((tag) => BLOCKED_TAGS.has(tag))) return false;
  if (tool.tags?.includes(DEPRECATED_TAG)) return false;
  if (BLOCKED_PREFIX.test(tool.slug)) return false;
  if (access === "read") return (tool.tags || []).includes("readOnlyHint");
  return true;
}

// Words from the person's message, used to put the tools that can actually
// answer it at the top of the list the model sees.
function keywords(text) {
  const words = String(text || "")
    .toLowerCase()
    .match(/[a-z0-9]+/g) || [];
  return [...new Set(words)].filter((word) => word.length > 2 && !STOP_WORDS.has(word));
}

function scoreTool(tool, words) {
  const slug = String(tool.slug || "").toLowerCase();
  const body = `${tool.name || ""} ${tool.description || ""}`.toLowerCase();
  let score = 0;
  for (const word of words) {
    if (slug.includes(word)) score += 3;
    else if (body.includes(word)) score += 1;
  }
  return score;
}

// The tools worth showing the model: the ones whose name or description matches
// the request first, topped up with a couple of everyday tools per app so a
// vague message ("anything I should know?") still has something to reach for.
function pickTools(catalog, message) {
  const words = keywords(message);
  const scored = catalog
    .map((tool) => ({ tool, score: scoreTool(tool, words) }))
    .sort((a, b) => b.score - a.score);

  const chosen = scored.filter((item) => item.score > 0).slice(0, MAX_TOOLS).map((item) => item.tool);
  if (chosen.length >= MIN_TOOLS) return chosen;

  const seen = new Set(chosen.map((tool) => tool.slug));
  for (const { tool } of scored) {
    if (chosen.length >= MIN_TOOLS) break;
    if (seen.has(tool.slug)) continue;
    seen.add(tool.slug);
    chosen.push(tool);
  }
  return chosen;
}

// Whether a message is about one of the connected apps at all. Without this the
// tool loop would run — and spend a minute calling tools — on a request that has
// nothing to do with them ("make me a proposal").
const APP_WORDS =
  /\b(e-?mail|mail|inbox|draft|reply|forward|cc|bcc|calendar|invite|appointment|event|meeting|contact|slack|notion|drive|docs?|sheet|spreadsheet|trello|linear|jira|github|asana|hubspot|salesforce|outlook|zoom|whatsapp|telegram|todoist|stripe|shopify|message|ticket|issue|reminder|schedule)\b/i;

function mentionsApps(message, toolkits) {
  if (APP_WORDS.test(message)) return true;
  const named = new Set(
    toolkits
      .flatMap(([slug, name]) => `${slug} ${name}`.toLowerCase().match(/[a-z0-9]+/g) || [])
      .filter((word) => word.length > 2)
  );
  return keywords(message).some((word) => named.has(word));
}

function parseArgs(raw) {
  try {
    const parsed = JSON.parse(raw || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function conversation(history) {
  return (Array.isArray(history) ? history : [])
    .slice(-6)
    .map((turn) => ({ role: turn.role === "assistant" ? "assistant" : "user", content: String(turn.text || "").slice(0, 1500) }))
    .filter((turn) => turn.content);
}

export async function connectedAppContext({ userId, message, history = [] }) {
  const [accounts, access] = await Promise.all([listConnections(userId), integrationAccessMap(userId)]);
  // A paused app is left out entirely; a read-only one keeps only its read tools.
  const connections = accounts.filter(
    (account) => account.status === "ACTIVE" && access.get(account.toolkit) !== "paused"
  );
  if (!connections.length) return { apps: [], digest: "" };

  const toolkits = [
    ...new Map(connections.map((account) => [account.toolkit, account.toolkitName || account.toolkit])).entries(),
  ];
  const chosen = toolkits.slice(0, MAX_TOOLKITS);
  const names = chosen.map(([, name]) => name);
  if (!mentionsApps(`${message} ${conversation(history).map((turn) => turn.content).join(" ")}`, chosen)) {
    return { apps: names, digest: "" };
  }

  const catalog = (
    await Promise.all(
      chosen.map(async ([slug]) => {
        const tools = await listTools(slug).catch(() => []);
        return tools
          .filter((tool) => usableTool(tool, access.get(slug) || "write"))
          .map((tool) => ({ ...tool, toolkit: slug }));
      })
    )
  ).flat();
  if (!catalog.length) return { apps: chosen.map(([, name]) => name), digest: "" };

  const offered = pickTools(catalog, `${message} ${conversation(history).map((turn) => turn.content).join(" ")}`);

  const definitions = offered.map((tool) => ({
    type: "function",
    function: {
      name: tool.slug,
      description: `${tool.description} (${tool.toolkit} app)`.slice(0, 400),
      parameters: tool.inputParameters,
    },
  }));

  const messages = [
    {
      role: "system",
      content: `${INSTRUCTIONS}\n\nThe apps available right now: ${chosen.map(([, name]) => name).join(", ")}.`,
    },
    ...conversation(history),
    { role: "user", content: message },
  ];
  const results = [];

  for (let step = 0; step < MAX_STEPS; step += 1) {
    const reply = await chatWithTools({ messages, tools: definitions });
    const calls = Array.isArray(reply?.tool_calls) ? reply.tool_calls : [];
    if (!calls.length) break;

    messages.push({ role: "assistant", content: reply?.content || "", tool_calls: calls });
    for (const call of calls.slice(0, MAX_CALLS_PER_STEP)) {
      const tool = catalog.find((item) => item.slug === call.function?.name);
      let output;
      if (!tool) {
        output = { error: "That tool is not available." };
      } else {
        try {
          const outcome = await runTool({
            userId,
            toolSlug: tool.slug,
            version: tool.version,
            args: parseArgs(call.function?.arguments),
          });
          output = outcome.data ?? { successful: outcome.successful };
        } catch (error) {
          output = { error: String(error?.message || "The call failed.") };
        }
      }
      const text = JSON.stringify(output).slice(0, MAX_RESULT_CHARS);
      results.push({ tool: tool?.slug || call.function?.name || "tool", text });
      messages.push({ role: "tool", tool_call_id: call.id, content: text });
    }
  }

  return {
    apps: chosen.map(([, name]) => name),
    digest: results.map((result) => `### ${result.tool}\n${result.text}`).join("\n\n").slice(0, MAX_DIGEST_CHARS),
  };
}
