import { getRequest } from "@tanstack/react-start/server";
import { requireServerEnv } from "@/lib/env.server";

// Composio connects the workspace to the apps a person already uses — Gmail,
// Calendar, Notion, Sheets and the rest. Every call runs on the server with the
// project key, and each one is made for the signed-in user, so one person's
// connected account is never reachable by another.
const BASE = "https://backend.composio.dev/api/v3.1";

async function composio(path, { method = "GET", body, query } = {}) {
  const key = await requireServerEnv("COMPOSIO_API_KEY");
  const url = new URL(`${BASE}${path}`);
  for (const [name, value] of Object.entries(query || {})) {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(name, String(value));
  }

  const response = await fetch(url.toString(), {
    method,
    headers: { "x-api-key": key, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = payload?.error?.message || `Composio request failed (${response.status}).`;
    const error = new Error(message);
    error.status = response.status;
    error.details = payload?.error?.errors || [];
    throw error;
  }
  return payload;
}

// Where Composio sends the person once they finish authorizing an app: back to
// the app they started from, on the origin their browser is already using.
function callbackUrl(path) {
  try {
    const origin = getRequest()?.headers?.get?.("origin") || "";
    if (!/^https?:\/\/[^/]+$/.test(origin)) return undefined;
    return `${origin}${path}`;
  } catch {
    return undefined;
  }
}

function mapToolkit(toolkit) {
  return {
    slug: toolkit.slug,
    name: toolkit.name || toolkit.slug,
    logo: toolkit.meta?.logo || "",
    description: toolkit.meta?.description || "",
    toolsCount: toolkit.meta?.tools_count || 0,
    triggersCount: toolkit.meta?.triggers_count || 0,
    appUrl: toolkit.meta?.app_url || "",
    type: toolkit.type || "native",
    categories: (toolkit.meta?.categories || []).map((category) => ({
      id: category.id || category.slug || "",
      name: category.name || category.id || "",
    })),
    noAuth: Boolean(toolkit.no_auth),
    connectable:
      Boolean(toolkit.no_auth) || (toolkit.composio_managed_auth_schemes || []).length > 0,
  };
}

// The catalog as the pages show it. A category narrows it to one kind of app,
// and `cursor` walks further into the same list, so a category can be paged.
export async function listToolkits({ search = "", category = "", cursor = "", limit = 24, userId = "" } = {}) {
  const page = await composio("/toolkits", { query: { search, category, cursor, limit, user_id: userId } });
  return {
    items: (page?.items || []).map(mapToolkit),
    nextCursor: page?.next_cursor || null,
    totalItems: page?.total_items || 0,
  };
}

// The categories Composio files its apps under, deduplicated: the raw list has
// one entry per app, so the same category arrives hundreds of times.
export async function listToolkitCategories() {
  const page = await composio("/toolkits/categories");
  const unique = new Map();
  for (const category of page?.items || []) {
    if (category?.id && !unique.has(category.id)) unique.set(category.id, category.name || category.id);
  }
  return [...unique.entries()].map(([id, name]) => ({ id, name }));
}

// Everything the detail page says about one app, plus the auth it accepts.
export async function getToolkit(slug) {
  const toolkit = await composio(`/toolkits/${slug}`);
  const meta = mapToolkit(toolkit);
  const schemes = toolkit?.composio_managed_auth_schemes || [];
  const configMode = toolkit?.auth_config_details?.[0]?.mode || "";
  return {
    ...meta,
    authGuideUrl: toolkit?.auth_guide_url || "",
    docsUrl: toolkit?.docs_url || "",
    toolkitType: toolkit?.toolkit_type || "api",
    authScheme: schemes[0] || configMode || (toolkit?.no_auth ? "No account needed" : ""),
    managedAuth: schemes,
  };
}

export async function listConnections(userId) {
  const page = await composio("/connected_accounts", { query: { user_ids: userId, limit: 100 } });
  return (page?.items || []).map((account) => ({
    id: account.id,
    toolkit: account.toolkit?.slug || "",
    toolkitName: account.toolkit?.name || account.toolkit?.slug || "",
    status: account.status || "",
    createdAt: account.created_at || "",
  }));
}

// The connected apps with the branding the page shows: the connection list only
// carries a slug, so each distinct app is read once.
export async function listConnectedApps(userId) {
  const connections = await listConnections(userId);
  const slugs = [...new Set(connections.map((connection) => connection.toolkit).filter(Boolean))];
  const details = new Map(
    await Promise.all(
      slugs.map(async (slug) => {
        const toolkit = await getToolkit(slug).catch(() => null);
        return [slug, toolkit];
      })
    )
  );
  return connections.map((connection) => {
    const toolkit = details.get(connection.toolkit);
    return {
      ...connection,
      toolkitName: toolkit?.name || connection.toolkitName,
      logo: toolkit?.logo || "",
      description: toolkit?.description || "",
      categories: toolkit?.categories || [],
    };
  });
}

// Composio-managed authentication: the first connect for an app creates its auth
// config, and every later connect reuses it. Apps without a managed scheme need
// the app owner to supply credentials, so they are refused here instead.
async function authConfigFor(toolkitSlug) {
  const existing = await composio("/auth_configs", { query: { toolkit_slug: toolkitSlug, limit: 1 } });
  const config = existing?.items?.[0];
  if (config) return config;

  const toolkit = await composio(`/toolkits/${toolkitSlug}`);
  const scheme = (toolkit?.composio_managed_auth_schemes || [])[0];
  if (!scheme) throw new Error(`${toolkit?.name || toolkitSlug} needs its own app credentials before it can be connected.`);

  const created = await composio("/auth_configs", {
    method: "POST",
    body: { toolkit: { slug: toolkitSlug }, auth_scheme: scheme, use_composio_managed_auth: true },
  });
  return created.auth_config;
}

// The page that the person authorizes the app on. Composio runs the provider's
// sign-in itself, so the app never builds an OAuth flow or sees a token. The
// callback brings them back to this app's integrations page when they are done.
export async function startConnection({ userId, toolkitSlug, returnTo = "/integrations" }) {
  const config = await authConfigFor(toolkitSlug);
  const link = await composio("/connected_accounts/link", {
    method: "POST",
    body: {
      toolkit_slug: toolkitSlug,
      user_id: userId,
      auth_config_id: config.id,
      callback_url: callbackUrl(`${returnTo}?connected=${encodeURIComponent(toolkitSlug)}`),
    },
  });
  return { redirectUrl: link.redirect_url, connectedAccountId: link.connected_account_id };
}

// Removing an app disconnects it: the connection is deleted and the provider's
// credentials are revoked, so nothing can call that app for this person again.
export async function disconnectAccount({ userId, connectedAccountId }) {
  const owned = (await listConnections(userId)).some((connection) => connection.id === connectedAccountId);
  if (!owned) throw new Error("That connection doesn't belong to you.");
  await composio(`/connected_accounts/${connectedAccountId}`, {
    method: "DELETE",
    query: { revoke_on_delete: "true" },
  });
  return { success: true };
}

// A custom integration is a remote MCP server added to the workspace catalog, so
// its tools sit beside the ones Composio ships. The definition is shared with the
// workspace — each person still connects their own account to it.
export async function createCustomToolkit({ name, mcpUrl, authMode, discoveryUrl }) {
  const authSchemes =
    authMode === "api_key"
      ? [{ mode: "API_KEY", headers: { Authorization: "Bearer {{generic_api_key}}" } }]
      : authMode === "oauth"
        ? [{ mode: "DCR_OAUTH", discovery_url: discoveryUrl }]
        : [{ mode: "NO_AUTH" }];

  const created = await composio("/custom/toolkits", {
    method: "POST",
    body: { name, mcp_url: mcpUrl, auth_schemes: authSchemes, user_id: "all" },
  });

  return { slug: String(created.slug || "").toLowerCase() };
}

// Only a custom (MCP) toolkit can be deleted this way; a catalog app never can.
export async function deleteCustomToolkit({ slug }) {
  const toolkit = await composio(`/toolkits/${slug}`);
  if (toolkit?.type !== "custom") throw new Error("Only a custom integration can be removed here.");
  await composio(`/custom/toolkits/${slug}`, { method: "DELETE" });
  return { success: true };
}

export async function listTools(toolkitSlug, { search = "", limit = 100 } = {}) {
  const page = await composio("/tools", { query: { toolkit_slug: toolkitSlug, search, limit } });
  return (page?.items || []).map((tool) => ({
    slug: tool.slug,
    name: tool.name || tool.slug,
    description: tool.description || "",
    version: tool.version || "",
    tags: tool.tags || [],
    inputParameters: tool.input_parameters || { type: "object", properties: {} },
  }));
}

// One tool by name, with the app it belongs to and the settings it takes.
export async function getTool(slug) {
  const tool = await composio(`/tools/${slug}`);
  return {
    slug: tool.slug,
    name: tool.name || tool.slug,
    toolkit: tool.toolkit?.slug || "",
    version: tool.version || "",
    tags: tool.tags || [],
    inputParameters: tool.input_parameters || { type: "object", properties: {} },
  };
}

// One real call against the provider. Composio uses the user's connected account
// for the app, and hands back the provider's own answer plus the log id that
// identifies this call in the Composio dashboard.
export async function runTool({ userId, toolSlug, version, args }) {
  const payload = await composio(`/tools/execute/${toolSlug}`, {
    method: "POST",
    body: { user_id: userId, version: version || "latest", arguments: args || {} },
  });
  return {
    successful: payload?.successful !== false,
    data: payload?.data ?? null,
    logId: payload?.log_id || "",
    error: payload?.error ? String(payload.error?.message || payload.error) : "",
  };
}
