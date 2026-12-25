import { backend } from "@/api/backend";
import { downloadBlob, fileSlug } from "@/lib/reflectiq-files";

// A generated image lives on the image service, so it is fetched once and handed
// to the browser as a file — the same bytes that go to Storage.
async function imageBlob(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("We couldn't fetch that image.");
  return response.blob();
}

// Download and keep behave the same wherever an image is delivered.
export async function downloadImage(url, title) {
  const blob = await imageBlob(url);
  downloadBlob(blob, `${fileSlug(title)}.png`);
}

export async function saveImageToStorage({ url, title, description = "" }) {
  const blob = await imageBlob(url);
  const file = new File([blob], `${fileSlug(title)}.png`, { type: blob.type || "image/png" });
  const { file_uri } = await backend.integrations.Core.UploadPrivateFile({ file });

  return backend.entities.DocFile.create({
    kind: "image",
    title,
    description,
    file_uri,
    mime_type: blob.type || "image/png",
    size_bytes: blob.size,
    folder: "My files",
    last_opened_at: new Date().toISOString(),
  });
}