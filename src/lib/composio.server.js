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
    throw error;
  }
  return payload;
}

// The catalog as the page shows it: what each app is, and whether a person can
// connect it here or it needs the app owner's own credentials first.
export async function listToolkits({ search = "", limit = 24 } = {}) {
  const page = await composio("/toolkits", { query: { search, limit } });
  return (page?.items || []).map((toolkit) => ({
    slug: toolkit.slug,
    name: toolkit.name || toolkit.slug,
    logo: toolkit.meta?.logo || "",
    description: toolkit.meta?.description || "",
    toolsCount: toolkit.meta?.tools_count || 0,
    noAuth: Boolean(toolkit.no_auth),
    connectable: Boolean(toolkit.no_auth) || (toolkit.composio_managed_auth_schemes || []).length > 0,
  }));
}

export async function listConnections(userId) {
  const page = await composio("/connected_accounts", { query: { user_ids: userId, limit: 100 } });
  return (page?.items || []).map((account) => ({
    id: account.id,
    toolkit: account.toolkit?.slug || "",
    toolkitName: account.toolkit?.name || account.toolkit?.slug || "",
    status: account.status || "",
  }));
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
// sign-in itself, so the app never builds an OAuth flow or sees a token.
export async function startConnection({ userId, toolkitSlug }) {
  const config = await authConfigFor(toolkitSlug);
  const link = await composio("/connected_accounts/link", {
    method: "POST",
    body: { toolkit_slug: toolkitSlug, user_id: userId, auth_config_id: config.id },
  });
  return { redirectUrl: link.redirect_url, connectedAccountId: link.connected_account_id };
}

export async function listTools(toolkitSlug) {
  const page = await composio("/tools", { query: { toolkit_slug: toolkitSlug, limit: 100 } });
  return (page?.items || []).map((tool) => ({
    slug: tool.slug,
    name: tool.name || tool.slug,
    description: tool.description || "",
    version: tool.version || "",
    tags: tool.tags || [],
    inputParameters: tool.input_parameters || { type: "object", properties: {} },
  }));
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
  };
}
