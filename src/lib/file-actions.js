import { backend } from "@/api/backend";
import { FILES_BUCKET, supabase } from "@/api/supabaseClient";
import { downloadPrivateFile, fetchPrivateFile } from "@/lib/download";
import { isNotesFile } from "@/lib/meet-notes";
import { createDoc, docPath } from "@/lib/office";
import { deletePdf } from "@/lib/pdf/files";
import { parseProject } from "@/lib/studio/project";
import { removeDesign, saveDesign } from "@/lib/studio/storage";

// Everything the more-options menu can do to a file, wherever it is listed.
// `type` says which record it is: a "file" from Storage, a written "document",
// or a "design" (both of those are kept as books).
const { Book, Chapter, DocFile } = backend.entities;

const OPENS = ["sheet", "slides", "form", "pdf"];
// Sharing, history and chat belong to the original, not to a copy of it.
const PRIVATE_PARTS = ["share", "versions", "chat", "collabKey", "original_uri"];
const COPIED = ["title", "emoji", "content", "content_json", "content_format", "position", "word_count"];

export function pathOf(file, type = "file") {
  if (type === "document") return `/composer/${file.id}`;
  if (type === "design") return `/design/${file.id}`;
  return OPENS.includes(file.kind) ? docPath(file) : null;
}

export const canDownload = (file, type = "file") => type === "file" && Boolean(file.file_uri);
export const canMove = (file, type = "file") => type === "file" && !isNotesFile(file);

const extensionOf = (file) => {
  const stored = /\.[a-z0-9]{1,5}$/i.exec(file.file_uri || "")?.[0] || "";
  return stored && !file.title?.toLowerCase().endsWith(stored.toLowerCase()) ? stored : "";
};

export const downloadFile = (file) => downloadPrivateFile(file.file_uri, `${file.title || "file"}${extensionOf(file)}`);

export async function renameFile(file, type, title) {
  if (type === "file") return DocFile.update(file.id, { title });
  // A design also carries its name inside the project it opens with.
  const project = type === "design" ? parseProject(file.design_scene) : null;
  if (project) return saveDesign(file.id, { ...project, name: title }, Boolean(file.design?.owned));
  return Book.update(file.id, { title });
}

export const moveFile = (file, folder) => DocFile.update(file.id, { folder });
export const starFile = (file) => DocFile.update(file.id, { starred: !file.starred });

export async function duplicateFile(file, type) {
  const title = `${file.title || "Untitled"} (copy)`;
  if (type === "file") {
    const snapshot = file.snapshot && Object.fromEntries(Object.entries(file.snapshot).filter(([key]) => !PRIVATE_PARTS.includes(key)));
    const copy = { title, description: file.description, content: file.content, folder: file.folder, mime_type: file.mime_type, size_bytes: file.size_bytes, snapshot };
    if (file.file_uri) {
      // Its own bytes, so deleting one of the two never empties the other.
      const blob = await fetchPrivateFile(file.file_uri);
      const name = `${file.title || "file"}${extensionOf(file)}`;
      copy.file_uri = (await backend.integrations.Core.UploadPrivateFile({ file: new File([blob], name, { type: file.mime_type || blob.type }) })).file_uri;
    }
    return createDoc(file.kind, copy);
  }

  const { id, user_id: _user, created_by_id: _by, created_date: _created, updated_date: _updated, is_sample: _sample, ...rest } = file;
  const project = type === "design" ? parseProject(file.design_scene) : null;
  const book = await Book.create({ ...rest, title, ...(project ? { design_scene: JSON.stringify({ ...project, name: title }), design: { ...file.design, owned: true } } : {}) });
  if (type === "design") return book;
  try {
    const { items } = await Chapter.filter({ book_id: id }, { sort: "position", limit: 500 });
    for (const chapter of items) await Chapter.create({ book_id: book.id, ...Object.fromEntries(COPIED.map((key) => [key, chapter[key]])) });
  } catch (error) {
    await Book.delete(book.id).catch(() => {});
    throw error;
  }
  return book;
}

export async function removeFile(file, type) {
  if (type === "document") return Book.delete(file.id);
  if (type === "design") return removeDesign(file);
  if (file.kind === "pdf") return deletePdf(file);
  if (file.kind !== "form") return DocFile.delete(file.id);
  // The database removes the answers with the form; their files go here.
  const folder = `${file.user_id}/form-uploads/${file.id}`;
  const { data: sent } = await supabase.storage.from(FILES_BUCKET).list(folder, { limit: 1000 });
  await DocFile.delete(file.id);
  if (sent?.length) await supabase.storage.from(FILES_BUCKET).remove(sent.map((item) => `${folder}/${item.name}`));
}
