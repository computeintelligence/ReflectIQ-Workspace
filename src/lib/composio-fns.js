import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  createCustomToolkit,
  deleteCustomToolkit,
  disconnectAccount,
  getToolkit,
  listConnectedApps,
  listConnections,
  listToolkitCategories,
  listToolkits,
  listTools,
  runTool,
  startConnection,
} from "@/lib/composio.server";
import {
  ACCESS_LEVELS,
  clearIntegrationAccess,
  listIntegrationAccess,
  setIntegrationAccess,
} from "@/lib/integration-access.server";

// The Integrations pages' server boundary. Every call is scoped to the signed-in
// user: the app's own account is what Composio connects, and the project key
// never leaves the server.

const ToolkitSlug = z.string().min(1).max(80).regex(/^[a-zA-Z0-9_-]+$/);
const CategorySlug = z.string().max(80).regex(/^[a-zA-Z0-9_&/.-]+$/);
const Cursor = z.string().max(80).regex(/^[a-zA-Z0-9_=+-]+$/);

export const listComposioApps = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      search: z.string().max(80).default(""),
      category: z.union([CategorySlug, z.literal("")]).default(""),
      cursor: z.union([Cursor, z.literal("")]).default(""),
      limit: z.number().int().min(1).max(60).default(24),
    })
  )
  .handler(async ({ data, context }) =>
    listToolkits({
      search: data.search.trim(),
      category: data.category,
      cursor: data.cursor,
      limit: data.limit,
      userId: context.user.id,
    })
  );

export const listComposioCategories = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async () => listToolkitCategories());

export const getComposioApp = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ toolkitSlug: ToolkitSlug }))
  .handler(async ({ data }) => getToolkit(data.toolkitSlug));

export const listComposioConnections = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => listConnections(context.user.id));

export const listComposioConnectedApps = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => listConnectedApps(context.user.id));

// `returnTo` is where the provider sends the person back once they finish: the
// page they started from, so the Email and Calendar pages get their own return.
export const startComposioConnection = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      toolkitSlug: ToolkitSlug,
      returnTo: z.string().max(60).regex(/^\/[a-zA-Z0-9/-]*$/).default("/integrations"),
    })
  )
  .handler(async ({ data, context }) =>
    startConnection({ userId: context.user.id, toolkitSlug: data.toolkitSlug, returnTo: data.returnTo })
  );

export const disconnectComposioApp = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ connectedAccountId: z.string().min(3).max(80), toolkitSlug: ToolkitSlug }))
  .handler(async ({ data, context }) => {
    await disconnectAccount({ userId: context.user.id, connectedAccountId: data.connectedAccountId });
    await clearIntegrationAccess({ userId: context.user.id, toolkit: data.toolkitSlug });
    return { success: true };
  });

export const createComposioCustomApp = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      name: z.string().min(2).max(60),
      mcpUrl: z.string().url().max(300).startsWith("https://"),
      authMode: z.enum(["none", "api_key", "oauth"]),
      discoveryUrl: z.string().url().max(300).optional(),
    })
  )
  .handler(async ({ data }) => {
    if (data.authMode === "oauth" && !data.discoveryUrl) {
      throw new Error("An OAuth integration needs its discovery URL.");
    }
    return createCustomToolkit({
      name: data.name.trim(),
      mcpUrl: data.mcpUrl.trim(),
      authMode: data.authMode,
      discoveryUrl: data.discoveryUrl,
    });
  });

export const deleteComposioCustomApp = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ toolkitSlug: ToolkitSlug }))
  .handler(async ({ data, context }) => {
    await deleteCustomToolkit({ slug: data.toolkitSlug });
    await clearIntegrationAccess({ userId: context.user.id, toolkit: data.toolkitSlug });
    return { success: true };
  });

export const listComposioTools = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ toolkitSlug: ToolkitSlug }))
  .handler(async ({ data }) => listTools(data.toolkitSlug));

export const listComposioAccess = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => listIntegrationAccess(context.user.id));

export const setComposioAccess = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ toolkitSlug: ToolkitSlug, access: z.enum(ACCESS_LEVELS) }))
  .handler(async ({ data, context }) =>
    setIntegrationAccess({ userId: context.user.id, toolkit: data.toolkitSlug, access: data.access })
  );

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
