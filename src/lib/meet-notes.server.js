import { getServiceClient } from "@/lib/supabase-admin.server";
import { NOTES_FOLDER, notesMarkdown } from "@/lib/meet-notes";

// Where a meeting's live transcript ends up: a Markdown file in the workspace's
// own storage, listed with everything else the team keeps. Saving again during
// the same call overwrites that one file, so a meeting leaves exactly one set of
// notes. The caller has already established who is signed in.

const NOTES_BUCKET = "files";

export async function saveMeetingNotes({ user, backend, data }) {
  const text = notesMarkdown(data);
  const bytes = new TextEncoder().encode(text);
  const started = new Date(data.startedAt);
  const key = Number.isNaN(started.getTime()) ? Date.now() : started.getTime();
  // The room comes from the address bar, so it never gets to shape the path.
  const room = data.roomId.replace(/[^a-zA-Z0-9-]+/g, "-");
  const path = `${user.id}/meetings/${room}-${key}.md`;

  const admin = await getServiceClient();
  const { error } = await admin.storage.from(NOTES_BUCKET).upload(path, bytes, {
    contentType: "text/markdown",
    upsert: true,
  });
  if (error) throw new Error(`We couldn't save the meeting notes: ${error.message}`);

  const file_uri = `${NOTES_BUCKET}/${path}`;
  const values = {
    kind: "upload",
    title: `Meeting notes — ${data.title || data.roomId}`,
    folder: NOTES_FOLDER,
    file_uri,
    mime_type: "text/markdown",
    size_bytes: bytes.byteLength,
    description: `Live AI transcript of room ${data.roomId}.`,
  };

  const existing = await backend.entities.DocFile.filter({ file_uri }, { limit: 1 });
  const record = existing.items?.length
    ? await backend.entities.DocFile.update(existing.items[0].id, values)
    : await backend.entities.DocFile.create(values);

  return { id: record.id, title: record.title, file_uri };
}
