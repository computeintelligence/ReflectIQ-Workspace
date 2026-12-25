import { getServiceClient } from "@/lib/supabase-admin.server";

// What ReflectIQ may do with one connected app, per person. "write" lets the
// assistant read and act, "read" keeps it to reading, and "paused" takes the app
// out of the assistant's reach entirely until it is turned back on.
export const ACCESS_LEVELS = ["write", "read", "paused"];
export const DEFAULT_ACCESS = "write";

export async function listIntegrationAccess(userId) {
  const admin = await getServiceClient();
  const { data, error } = await admin
    .from("integration_settings")
    .select("toolkit, access")
    .eq("user_id", userId);
  if (error) throw new Error(error.message || "We couldn't read your app permissions.");
  return data || [];
}

export async function integrationAccessMap(userId) {
  const rows = await listIntegrationAccess(userId).catch(() => []);
  return new Map(rows.map((row) => [row.toolkit, row.access]));
}

export async function setIntegrationAccess({ userId, toolkit, access }) {
  if (!ACCESS_LEVELS.includes(access)) throw new Error("That isn't a permission level ReflectIQ knows.");
  const admin = await getServiceClient();
  const { error } = await admin.from("integration_settings").upsert(
    { user_id: userId, toolkit, access, updated_at: new Date().toISOString() },
    { onConflict: "user_id,toolkit" }
  );
  if (error) throw new Error(error.message || "We couldn't save that permission.");
  return { toolkit, access };
}

export async function clearIntegrationAccess({ userId, toolkit }) {
  const admin = await getServiceClient();
  const { error } = await admin.from("integration_settings").delete().eq("user_id", userId).eq("toolkit", toolkit);
  if (error) throw new Error(error.message || "We couldn't clear that app's permission.");
  return { success: true };
}
