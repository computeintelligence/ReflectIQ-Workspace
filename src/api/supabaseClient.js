import { createClient } from "@supabase/supabase-js";

// The browser client. It carries the visitor's Supabase session, so every read
// and write goes through row-level security as that visitor. Only public
// configuration lives here: the publishable (anon) key, never the service role.
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !key) {
  throw new Error("Supabase is not configured: set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.");
}

export const supabase = createClient(url, key, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: "pkce",
  },
});

export const MEDIA_BUCKET = "media";
export const FILES_BUCKET = "files";
