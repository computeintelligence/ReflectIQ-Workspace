import { backend } from "@/api/backend";

const MAX_BYTES = 2 * 1024 * 1024;

// A logo stands for the workspace everywhere, so it is kept on the public media
// bucket: the profile icon can show it without asking for a signed link each time.
export async function uploadWorkspaceLogo(file) {
  if (!file) throw new Error("Choose an image first.");
  if (!/^image\//.test(file.type)) throw new Error("Choose a PNG, JPG or SVG image.");
  if (file.size > MAX_BYTES) throw new Error("Keep the logo under 2 MB.");

  const { file_url } = await backend.integrations.Core.UploadPublicFile({ file });
  return file_url;
}
