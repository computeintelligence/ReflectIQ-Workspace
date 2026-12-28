import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getServiceClient } from "@/lib/supabase-admin.server";

// The workspaces a person keeps — the name, the account type behind it and the
// logo that stands for it — and which one is current. Every function runs as the
// signed-in caller and then reads or writes with the service role, so one person
// can never reach another person's workspace.

const COLUMNS = "id, name, type, logo_url, is_current, created_date";
const cleanName = (value) => String(value || "").trim().slice(0, 80);

async function workspacesFor(admin, userId) {
  const { data, error } = await admin
    .from("workspaces")
    .select(COLUMNS)
    .eq("user_id", userId)
    .order("created_date", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

// The first visit after onboarding: the account someone just described becomes
// the workspace they work in, so the menu has a name and a logo to show.
async function ensureWorkspace(admin, userId) {
  const existing = await workspacesFor(admin, userId);
  if (existing.length) return existing;

  const { data: account } = await admin
    .from("accounts")
    .select("type, full_name, company_name")
    .eq("user_id", userId)
    .maybeSingle();
  // Until onboarding has described the account there is nothing to name it after.
  if (!account) return existing;

  const { data, error } = await admin
    .from("workspaces")
    .insert({
      user_id: userId,
      created_by_id: userId,
      name: cleanName(account?.company_name) || cleanName(account?.full_name) || "My workspace",
      type: account?.type === "organization" ? "organization" : "individual",
      is_current: true,
    })
    .select(COLUMNS)
    .single();
  if (error) throw error;

  // Everything made before workspaces existed joins this first one, so no file
  // or chat disappears the first time the app scopes by workspace.
  await Promise.all(
    ["doc_files", "books", "chapters", "assistant_chats"].map((table) =>
      admin.from(table).update({ workspace_id: data.id }).eq("user_id", userId).is("workspace_id", null),
    ),
  );
  return [data];
}

export const getWorkspaces = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const admin = await getServiceClient();
    const workspaces = await ensureWorkspace(admin, context.user.id);

    const { data: members, error } = await admin
      .from("team_members")
      .select("id, name, email, role, status")
      .eq("owner_id", context.user.id)
      .neq("status", "removed")
      .order("created_date", { ascending: true })
      .limit(50);
    if (error) throw error;

    return { workspaces, members: members ?? [] };
  });

export const createWorkspace = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      name: z.string().trim().min(1, "Give the workspace a name.").max(80),
      type: z.enum(["individual", "organization"]).default("individual"),
    }),
  )
  .handler(async ({ data, context }) => {
    const admin = await getServiceClient();
    await admin.from("workspaces").update({ is_current: false }).eq("user_id", context.user.id);

    const { data: workspace, error } = await admin
      .from("workspaces")
      .insert({
        user_id: context.user.id,
        created_by_id: context.user.id,
        name: cleanName(data.name),
        type: data.type,
        is_current: true,
      })
      .select(COLUMNS)
      .single();
    if (error) throw error;
    return workspace;
  });

export const switchWorkspace = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const admin = await getServiceClient();
    const { data: workspace, error } = await admin
      .from("workspaces")
      .select(COLUMNS)
      .eq("id", data.id)
      .eq("user_id", context.user.id)
      .maybeSingle();
    if (error) throw error;
    if (!workspace) throw Object.assign(new Error("That workspace isn't yours."), { status: 404 });

    await admin.from("workspaces").update({ is_current: false }).eq("user_id", context.user.id);
    const { error: failed } = await admin
      .from("workspaces")
      .update({ is_current: true })
      .eq("id", workspace.id)
      .eq("user_id", context.user.id);
    if (failed) throw failed;

    return { ...workspace, is_current: true };
  });

export const updateWorkspace = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().uuid(),
      name: z.string().trim().max(80).optional(),
      logo_url: z.string().max(600).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const values = {};
    if (data.name !== undefined) {
      if (!data.name) throw Object.assign(new Error("Give the workspace a name."), { status: 400 });
      values.name = data.name;
    }
    if (data.logo_url !== undefined) values.logo_url = data.logo_url.trim() || null;
    if (!Object.keys(values).length) throw Object.assign(new Error("Nothing to change."), { status: 400 });

    const admin = await getServiceClient();
    const { data: workspace, error } = await admin
      .from("workspaces")
      .update(values)
      .eq("id", data.id)
      .eq("user_id", context.user.id)
      .select(COLUMNS)
      .maybeSingle();
    if (error) throw error;
    if (!workspace) throw Object.assign(new Error("That workspace isn't yours."), { status: 404 });
    return workspace;
  });
