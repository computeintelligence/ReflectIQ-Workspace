import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { listConnections, listToolkits, listTools, runTool, startConnection } from "@/lib/composio.server";

// The Integrations page's server boundary. Every call is scoped to the signed-in
// user: the app's own account is what Composio connects, and the project key
// never leaves the server.

const ToolkitSlug = z.string().min(1).max(60).regex(/^[a-z0-9_]+$/);

export const listComposioApps = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ search: z.string().max(80).default("") }))
  .handler(async ({ data }) => listToolkits({ search: data.search.trim() }));

export const listComposioConnections = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => listConnections(context.user.id));

export const startComposioConnection = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ toolkitSlug: ToolkitSlug }))
  .handler(async ({ data, context }) => startConnection({ userId: context.user.id, toolkitSlug: data.toolkitSlug }));

export const listComposioTools = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ toolkitSlug: ToolkitSlug }))
  .handler(async ({ data }) => listTools(data.toolkitSlug));

export const runComposioTool = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      toolSlug: z.string().min(2).max(90).regex(/^[A-Z0-9_]+$/),
      version: z.string().max(20).default(""),
      args: z.record(z.string(), z.any()).default({}),
    })
  )
  .handler(async ({ data, context }) =>
    runTool({ userId: context.user.id, toolSlug: data.toolSlug, version: data.version, args: data.args })
  );
