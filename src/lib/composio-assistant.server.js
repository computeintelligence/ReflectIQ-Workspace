import { chatWithTools } from "@/lib/ai.server";
import { listConnections, listTools, runTool } from "@/lib/composio.server";

// The assistant's access to the apps a person has connected. It reads that
// person's own connections, offers the matching tools to the model, runs the
// calls it asks for as that same person, and hands the answers back as context.
// Nothing here runs for a visitor with no connected app.
const MAX_TOOLKITS = 4;
const TOOLS_PER_TOOLKIT = 8;
const MAX_STEPS = 3;
const MAX_CALLS_PER_STEP = 3;
const MAX_RESULT_CHARS = 3500;
const MAX_DIGEST_CHARS = 7000;

const INSTRUCTIONS = `You are the assistant inside ReflectIQ, a documents workspace. You can call the tools of the apps this person has connected to their workspace.

Call a tool only when it is what answers their message: reading mail, checking a calendar, searching notes, looking something up. Ask for the smallest useful call, with arguments taken from what they wrote. If a call fails because of its arguments, read the error, correct the arguments and call it again once. Only then answer.`;

// The assistant reads from a connected app; anything that writes, sends or
// deletes is left out, so a question can never change the person's account.
const WRITE_TAGS = new Set(["createHint", "updateHint", "destructiveHint"]);

function readableTools(tools) {
  const readOnly = tools.filter((tool) => tool.tags.includes("readOnlyHint"));
  if (readOnly.length) return readOnly;
  return tools.filter((tool) => !tool.tags.some((tag) => WRITE_TAGS.has(tag)));
}

function parseArgs(raw) {
  try {
    const parsed = JSON.parse(raw || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export async function connectedAppContext({ userId, message }) {
  const connections = (await listConnections(userId)).filter((account) => account.status === "ACTIVE");
  if (!connections.length) return { apps: [], digest: "" };

  const toolkits = [...new Map(connections.map((account) => [account.toolkit, account.toolkitName || account.toolkit])).entries()];
  const chosen = toolkits.slice(0, MAX_TOOLKITS);

  const catalog = (
    await Promise.all(
      chosen.map(async ([slug]) => {
        const tools = await listTools(slug).catch(() => []);
        return readableTools(tools)
          .slice(0, TOOLS_PER_TOOLKIT)
          .map((tool) => ({ ...tool, toolkit: slug }));
      })
    )
  ).flat();
  if (!catalog.length) return { apps: chosen.map(([, name]) => name), digest: "" };

  const definitions = catalog.map((tool) => ({
    type: "function",
    function: {
      name: tool.slug,
      description: `${tool.description} (${tool.toolkit} app)`.slice(0, 400),
      parameters: tool.inputParameters,
    },
  }));

  const messages = [
    { role: "system", content: INSTRUCTIONS },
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
