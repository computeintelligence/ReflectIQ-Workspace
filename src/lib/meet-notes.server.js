import { getServiceClient } from "@/lib/supabase-admin.server";
import { languageLabel } from "@/lib/meet";

// Where a meeting's live transcript ends up: a Markdown file in the workspace's
// own storage, listed with everything else the team keeps. Saving again during
// the same call overwrites that one file, so a meeting leaves exactly one set of
// notes. The caller has already established who is signed in.

const NOTES_BUCKET = "files";
const NOTES_FOLDER = "Meeting notes";

function stamp(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
}

export function notesMarkdown(data) {
  const started = new Date(data.startedAt);
  const ended = new Date(data.endedAt);
  const minutes = Math.max(1, Math.round((ended.getTime() - started.getTime()) / 60000));
  const head = [
    `# Meeting notes — ${data.title || data.roomId}`,
    "",
    `Room ${data.roomId} · ${minutes} min · language: ${languageLabel(data.language)} · transcribed live by ReflectIQ AI`,
    "",
  ].join("\n");

  const body = data.lines
    .map((line) => {
      const who = String(line.author || "").replace(/\s+/g, " ").trim();
      return `**${stamp(line.at)}${who ? ` · ${who}` : ""}** — ${String(line.text).replace(/\s+/g, " ").trim()}`;
    })
    .join("\n\n");

  return `${head}\n${body}\n`;
}

export async function saveMeetingNotes({ user, backend, data }) {
  const text = notesMarkdown(data);
  const bytes = new TextEncoder().encode(text);
  const started = new Date(data.startedAt);
  const key = Number.isNaN(started.getTime()) ? Date.now() : started.getTime();
  const path = `${user.id}/meetings/${data.roomId}-${key}.md`;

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
