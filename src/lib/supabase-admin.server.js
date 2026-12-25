import { createClient } from "@supabase/supabase-js";
import { serverEnv } from "@/lib/env.server";

// Server-side Supabase clients. The visitor's own client carries their access
// token, so row-level security still decides what they can read or change; the
// service-role client bypasses every rule and is only used where the handler has
// already checked ownership.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;

let serviceClient;

export async function getServiceClient() {
  if (serviceClient) return serviceClient;
  const key = await serverEnv("SUPABASE_SERVICE_ROLE_KEY");
  if (!SUPABASE_URL || !key) throw new Error("Supabase is not configured on the server.");
  serviceClient = createClient(SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return serviceClient;
}

export function createRequestClient(accessToken) {
  if (!SUPABASE_URL || !ANON_KEY) throw new Error("Supabase is not configured on the server.");
  return createClient(SUPABASE_URL, ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : {},
  });
}

export function bearerToken(request) {
  const header = request?.headers?.get?.("authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1] : null;
}

// Resolves the visitor a request carries, or null for an anonymous one.
export async function userFromToken(token) {
  if (!token) return null;
  const admin = await getServiceClient();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) return null;
  const { data: profile } = await admin.from("profiles").select("*").eq("id", data.user.id).maybeSingle();
  return {
    id: data.user.id,
    email: data.user.email,
    full_name: profile?.full_name || data.user.user_metadata?.full_name || "",
    role: profile?.role || "user",
    created_date: data.user.created_at,
  };
}
