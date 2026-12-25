import { createFileRoute } from "@tanstack/react-router";
import { verifyCaller } from "@/lib/auth-middleware";
import { runTick } from "@/lib/automations/scheduler.server";
import { getServiceClient } from "@/lib/supabase-admin.server";

// The background runner's visit: the database calls this when a schedule is due
// or a run is waiting. The secret it sends is stored where only the server and
// the database can read it.
async function fromRunner({ request }) {
  const sent = new TextEncoder().encode(request.headers.get("x-automation-secret") || "");
  const { data } = await (await getServiceClient()).from("automation_runtime").select("secret").single();
  const expected = new TextEncoder().encode(data?.secret || "");
  if (!expected.length || sent.length !== expected.length) return null;
  let difference = 0;
  for (let index = 0; index < sent.length; index += 1) difference |= sent[index] ^ expected[index];
  return difference === 0 ? { runner: true } : null;
}

export const Route = createFileRoute("/api/public-routes/automations/tick")({
  server: {
    middleware: [verifyCaller(fromRunner)],
    handlers: { POST: async () => Response.json(await runTick()) },
  },
});
