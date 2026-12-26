// Signatures and initials someone has made. They are saved to their account (a
// private folder in file storage, one PNG each, so they follow them to other
// devices) and cached in this browser.
import { FILES_BUCKET, supabase } from "@/api/supabaseClient";

const key = (userId) => `reflectiq-signatures-${userId || "me"}`;
const folder = (userId) => `${userId}/signatures`;
const PNG = "data:image/png";
export const kindOf = (item) => (item.kind === "initials" ? "initials" : "signature");
// Everything needed to rebuild an entry is in its file name.
const fileName = (item) => `${kindOf(item)}-${item.id}-${Math.max(1, Math.round(item.ratio * 1000))}.png`;
const parseName = (name) => {
  const match = /^(signature|initials)-(\d+)-(\d+)\.png$/.exec(name);
  return match && { kind: match[1], id: Number(match[2]), ratio: Number(match[3]) / 1000 };
};

export function readSignatures(userId) {
  try {
    const list = JSON.parse(localStorage.getItem(key(userId)) || "[]");
    return Array.isArray(list) ? list.filter((item) => String(item?.image).startsWith(PNG)) : [];
  } catch {
    return [];
  }
}

export function writeSignatures(userId, list) {
  try {
    localStorage.setItem(key(userId), JSON.stringify(list.slice(0, 24)));
  } catch {
    // Storage is full or blocked: the signature still works for this visit.
  }
}

async function send(userId, item) {
  const blob = new Blob([dataBytes(item.image)], { type: "image/png" });
  const { error } = await supabase.storage.from(FILES_BUCKET).upload(`${folder(userId)}/${fileName(item)}`, blob, { contentType: "image/png", upsert: false });
  if (error && !/exists|duplicate/i.test(error.message)) throw new Error(error.message);
}

const asDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

const markSynced = (userId, id) => writeSignatures(userId, readSignatures(userId).map((item) => (item.id === id ? { ...item, synced: true } : item)));

// Keeps the new one in this browser at once, then saves it to the account.
// Throws if only the account save fails; it is tried again on the next sync.
export async function saveSignature(userId, item) {
  writeSignatures(userId, [item, ...readSignatures(userId)]);
  if (!userId) throw new Error("Sign in to save it to your account.");
  await send(userId, item);
  markSynced(userId, item.id);
}

export async function deleteSignature(userId, item) {
  if (userId) {
    const { data, error } = await supabase.storage.from(FILES_BUCKET).remove([`${folder(userId)}/${fileName(item)}`]);
    if (error) throw new Error(error.message);
    if (item.synced && !data?.length) {
      // Nothing was removed: fine if it was already gone, not if it is still there.
      const left = await supabase.storage.from(FILES_BUCKET).list(folder(userId), { search: fileName(item) });
      if (left.error || left.data?.length) throw new Error("We couldn't delete it from your account.");
    }
  }
  writeSignatures(userId, readSignatures(userId).filter((other) => other.id !== item.id));
}

// Brings this browser and the account level: downloads what is new, uploads what
// only this browser has, and drops what was deleted on another device.
export async function syncSignatures(userId) {
  if (!userId) return readSignatures(userId);
  const bucket = supabase.storage.from(FILES_BUCKET);
  const { data, error } = await bucket.list(folder(userId), { limit: 100 });
  if (error) throw new Error(error.message);
  const remote = new Map((data || []).map((file) => [file.name, parseName(file.name)]).filter(([, made]) => made));
  const local = readSignatures(userId);
  const kept = [];
  let failed = null;
  for (const item of local) {
    if (remote.has(fileName(item))) kept.push({ ...item, synced: true });
    else if (!item.synced) {
      try {
        await send(userId, item);
        kept.push({ ...item, synced: true });
      } catch (problem) {
        failed = problem;
        kept.push(item);
      }
    }
  }
  const have = new Set(local.map(fileName));
  for (const [name, made] of remote) {
    if (have.has(name)) continue;
    const got = await bucket.download(`${folder(userId)}/${name}`);
    if (got.error) failed = got.error;
    else kept.push({ ...made, image: await asDataUrl(got.data), synced: true });
  }
  // Anything added or deleted while this ran stays that way.
  const now = readSignatures(userId);
  const before = new Set(local.map((item) => item.id));
  const gone = new Set(local.filter((item) => !now.some((other) => other.id === item.id)).map((item) => item.id));
  const merged = [...now.filter((item) => !before.has(item.id)), ...kept.filter((item) => !gone.has(item.id))];
  kept.splice(0, kept.length, ...new Map(merged.map((item) => [item.id, item])).values());
  kept.sort((a, b) => b.id - a.id);
  writeSignatures(userId, kept);
  if (failed) throw new Error(failed.message);
  return kept;
}

// Cuts a drawing down to its ink. `paper` also clears a photographed signature's
// white background.
export function trimInk(canvas, paper = false) {
  const { width, height } = canvas;
  const context = canvas.getContext("2d");
  const image = context.getImageData(0, 0, width, height);
  const { data } = image;
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const spot = (y * width + x) * 4;
      if (paper) {
        const light = (data[spot] + data[spot + 1] + data[spot + 2]) / 3;
        data[spot + 3] = Math.min(data[spot + 3], light > 200 ? 0 : light > 140 ? ((200 - light) / 60) * 255 : 255);
      }
      if (data[spot + 3] > 12) {
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    }
  }
  if (right < left) return null;
  if (paper) context.putImageData(image, 0, 0);
  const pad = 4;
  const cut = document.createElement("canvas");
  cut.width = right - left + pad * 2;
  cut.height = bottom - top + pad * 2;
  cut.getContext("2d").drawImage(canvas, pad - left, pad - top);
  return { image: cut.toDataURL("image/png"), ratio: cut.width / cut.height };
}

export const dataBytes = (url) => Uint8Array.from(atob(url.split(",")[1]), (letter) => letter.charCodeAt(0));

// Any picture the browser can open, as something a PDF can hold.
export async function pictureBytes(file) {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error("We couldn't read that picture. Use a PNG or JPEG.");
  const ratio = bitmap.width / bitmap.height;
  const most = 2400;
  if (["image/png", "image/jpeg"].includes(file.type) && Math.max(bitmap.width, bitmap.height) <= most && file.type === "image/png") {
    return { bytes: new Uint8Array(await file.arrayBuffer()), type: file.type, ratio };
  }
  // Redrawn so a phone photo keeps its upright turn and a sensible size.
  const scale = Math.min(1, most / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const type = file.type === "image/jpeg" ? "image/jpeg" : "image/png";
  return { bytes: dataBytes(canvas.toDataURL(type, 0.9)), type, ratio };
}
