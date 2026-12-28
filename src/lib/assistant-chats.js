import { supabase } from "@/api/supabaseClient";
import { whenWorkspaceId } from "@/lib/workspace-scope";

// Saved ReflectIQ conversations, one row per chat, filed under the workspace they
// were had in. Row-level security keeps every chat private to the person who had
// it; `workspace_id` keeps one workspace's history out of another's.
const TABLE = "assistant_chats";

export const CHATS_QUERY_KEY = ["assistant-chats"];

// Titles only: transcripts can be long, so they load when a chat is opened.
export async function listChats() {
  let query = supabase.from(TABLE).select("id, title, updated_date").order("updated_date", { ascending: false }).limit(100);
  const workspaceId = await whenWorkspaceId();
  if (workspaceId) query = query.eq("workspace_id", workspaceId);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function getChat(id) {
  let query = supabase.from(TABLE).select("id, messages, artifact").eq("id", id);
  const workspaceId = await whenWorkspaceId();
  if (workspaceId) query = query.eq("workspace_id", workspaceId);
  const { data, error } = await query.single();
  if (error) throw error;
  return data;
}

export async function saveChat({ id, messages, artifact }) {
  const firstAsk = messages.find((message) => message.role === "user")?.text || "New chat";
  const title = firstAsk.replace(/\s+/g, " ").trim().slice(0, 80);
  const workspaceId = await whenWorkspaceId();
  const row = { id, title, messages, artifact };
  if (workspaceId) row.workspace_id = workspaceId;
  const { error } = await supabase.from(TABLE).upsert(row);
  if (error) throw error;
}
