// Signatures someone has made, kept on their own device and never uploaded on
// their own: they reach the server only inside a PDF they are placed on.
const key = (userId) => `reflectiq-signatures-${userId || "me"}`;

export function readSignatures(userId) {
  try {
    const list = JSON.parse(localStorage.getItem(key(userId)) || "[]");
    return Array.isArray(list) ? list.filter((item) => String(item?.image).startsWith("data:image/png")) : [];
  } catch {
    return [];
  }
}

export function writeSignatures(userId, list) {
  try {
    localStorage.setItem(key(userId), JSON.stringify(list.slice(0, 8)));
  } catch {
    // Storage is full or blocked: the signature still works for this visit.
  }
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
