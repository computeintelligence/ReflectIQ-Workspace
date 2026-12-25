import { createFileRoute } from "@tanstack/react-router";
import { verifyCaller } from "@/lib/auth-middleware";
import { getServiceClient } from "@/lib/supabase-admin.server";

const MAX_BODY = 100 * 1024;

// The key in the address is the caller's proof: 48 random characters that belong
// to one automation, which must be live and start from a webhook.
async function automationFor({ request }) {
  const key = new URL(request.url).pathname.split("/").pop();
  if (!/^[a-f0-9]{48}$/.test(key)) return null;
  const { data } = await (await getServiceClient())
    .from("automations")
    .select("id")
    .eq("webhook_key", key)
    .eq("active", true)
    .eq("trigger_kind", "trigger.webhook")
    .maybeSingle();
  return data;
}

async function readBody(request) {
  const text = await request.text();
  if (text.length > MAX_BODY) return { tooLarge: true };
  if (!text) return { body: {} };
  if ((request.headers.get("content-type") || "").includes("application/x-www-form-urlencoded")) {
    return { body: Object.fromEntries(new URLSearchParams(text)) };
  }
  try {
    return { body: JSON.parse(text) };
  } catch {
    return { body: { text } };
  }
}

export const Route = createFileRoute("/api/public-routes/automations/hook/$key")({
  server: {
    middleware: [verifyCaller(automationFor)],
    handlers: {
      POST: async ({ request, context }) => {
        const { body, tooLarge } = await readBody(request);
        if (tooLarge) return Response.json({ error: "Send at most 100 KB." }, { status: 413 });
        const delivery = request.headers.get("idempotency-key");
        const { data: runId, error } = await (await getServiceClient()).rpc("enqueue_automation_run", {
          p_automation: context.caller.id,
          p_data: { body },
          p_dedupe: delivery ? `hook:${delivery.slice(0, 200)}` : `hook:${crypto.randomUUID()}`,
        });
        if (error) return Response.json({ error: "The run couldn't be started." }, { status: 500 });
        // Nothing was queued: this delivery came before, or the hourly limit is reached.
        if (!runId) return Response.json({ accepted: false, error: "Already received, or too many calls this hour." }, { status: delivery ? 200 : 429 });
        return Response.json({ accepted: true, run_id: runId }, { status: 202 });
      },
    },
  },
});
