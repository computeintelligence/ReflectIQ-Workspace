import { supabase } from "@/api/supabaseClient";
import { fileUrl } from "@/lib/office";

// A private file is read through the app itself, with the visitor's own token,
// so the bytes never depend on storage answering a cross-origin request.
export async function fetchPrivateFile(uri) {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  const response = await fetch(fileUrl(uri), {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) throw new Error("We couldn't open that file.");
  return response.blob();
}

export async function downloadPrivateFile(uri, name) {
  const blob = await fetchPrivateFile(uri);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name || "file";
  link.click();
  URL.revokeObjectURL(url);
}
