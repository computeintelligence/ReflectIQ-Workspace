import { backend } from "@/api/backend";
import { supabase, FILES_BUCKET } from "@/api/supabaseClient";
import { createDoc } from "@/lib/office";

const asFile = (bytes, title) => new File([bytes], `${title.replace(/\.pdf$/i, "") || "document"}.pdf`, { type: "application/pdf" });

// Uploads a PDF and lists it in the workspace.
export async function addPdf(source, title) {
  const file = source instanceof File ? source : asFile(source, title);
  const { file_uri } = await backend.integrations.Core.UploadPrivateFile({ file });
  return createDoc("pdf", { title: (title || file.name).replace(/\.pdf$/i, "") || "Document", file_uri, mime_type: "application/pdf", size_bytes: file.size });
}

// Writes the edited PDF as a new stored file, then points the record at it, so
// a save that stops half way never harms what was there. The file as it was
// first uploaded is kept; in-between versions are cleared away.
export async function savePdf(record, bytes) {
  const { file_uri } = await backend.integrations.Core.UploadPrivateFile({ file: asFile(bytes, record.title) });
  const original = record.snapshot?.original_uri || record.file_uri;
  const saved = await backend.entities.DocFile.update(record.id, {
    file_uri,
    size_bytes: bytes.length,
    snapshot: { ...record.snapshot, original_uri: original },
    last_opened_at: new Date().toISOString(),
  });
  if (record.file_uri !== original) clear([record.file_uri]);
  return saved;
}

function clear(uris) {
  const paths = uris.filter((uri) => uri?.startsWith(`${FILES_BUCKET}/`)).map((uri) => uri.slice(FILES_BUCKET.length + 1));
  if (paths.length) supabase.storage.from(FILES_BUCKET).remove(paths).catch(() => {});
}

export async function deletePdf(record) {
  await backend.entities.DocFile.delete(record.id);
  clear([record.file_uri, record.snapshot?.original_uri]);
}

// The original is kept outside the record's own address, so it is read straight
// from storage as its owner.
export async function originalPdf(record) {
  const uri = record.snapshot?.original_uri || record.file_uri;
  const { signed_url } = await backend.integrations.Core.CreateFileSignedUrl({ file_uri: uri, expires_in: 120 });
  const response = await fetch(signed_url);
  if (!response.ok) throw new Error("We couldn't open the original.");
  return new Uint8Array(await response.arrayBuffer());
}

export function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
