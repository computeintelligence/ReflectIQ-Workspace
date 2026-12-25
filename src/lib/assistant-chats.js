import { supabase } from "@/api/supabaseClient";

// Saved ReflectIQ conversations, one row per chat. Row-level security keeps
// every chat private to the person who had it.
const TABLE = "assistant_chats";

export const CHATS_QUERY_KEY = ["assistant-chats"];

// Titles only: transcripts can be long, so they load when a chat is opened.
export async function listChats() {
  const { data, error } = await supabase
    .from(TABLE)
    .select("id, title, updated_date")
    .order("updated_date", { ascending: false })
    .limit(100);
  if (error) throw error;
  return data;
}

export async function getChat(id) {
  const { data, error } = await supabase.from(TABLE).select("id, messages, artifact").eq("id", id).single();
  if (error) throw error;
  return data;
}

export async function saveChat({ id, messages, artifact }) {
  const firstAsk = messages.find((message) => message.role === "user")?.text || "New chat";
  const title = firstAsk.replace(/\s+/g, " ").trim().slice(0, 80);
  const { error } = await supabase.from(TABLE).upsert({ id, title, messages, artifact });
  if (error) throw error;
}
