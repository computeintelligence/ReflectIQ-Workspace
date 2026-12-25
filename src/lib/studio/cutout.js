// Picture cut-outs for the design studio: take the background off a picture and
// split what is left into separate pieces the user can click and drag.

const IMGLY = "https://esm.sh/@imgly/background-removal@1.5.5";

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("We couldn't open that picture."));
    img.src = src;
  });
}

const toBlob = (canvas) =>
  new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("We couldn't read that picture."))), "image/png")
  );

// Draws a picture onto a canvas no larger than `max` pixels on its long side.
function rasterise(img, max = 2000) {
  const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

// Fallback for when the model can't be fetched: clears whatever joins the
// picture's edge and looks like the edge colour. Works on plain backdrops.
function colourKey(canvas) {
  const { width: w, height: h } = canvas;
  const ctx = canvas.getContext("2d");
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  const sample = (x, y) => {
    const i = (y * w + x) * 4;
    r += px[i];
    g += px[i + 1];
    b += px[i + 2];
    n += 1;
  };
  for (let x = 0; x < w; x += 2) {
    sample(x, 0);
    sample(x, h - 1);
  }
  for (let y = 0; y < h; y += 2) {
    sample(0, y);
    sample(w - 1, y);
  }
  r /= n;
  g /= n;
  b /= n;
  const near = (i) => Math.hypot(px[i] - r, px[i + 1] - g, px[i + 2] - b) < 52;
  const seen = new Uint8Array(w * h);
  const stack = [];
  const push = (x, y) => {
    const k = y * w + x;
    if (seen[k] || !near(k * 4)) return;
    seen[k] = 1;
    stack.push(k);
  };
  for (let x = 0; x < w; x += 1) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y += 1) {
    push(0, y);
    push(w - 1, y);
  }
  while (stack.length) {
    const k = stack.pop();
    const x = k % w;
    const y = (k - x) / w;
    px[k * 4 + 3] = 0;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }
  ctx.putImageData(data, 0, 0);
  return toBlob(canvas);
}

// Returns a PNG with the background made transparent.
export async function removeBackground(src, { onStatus } = {}) {
  const img = await loadImage(src);
  const canvas = rasterise(img);
  const input = await toBlob(canvas);
  try {
    onStatus?.("Loading the cut-out model…");
    const lib = await import(/* @vite-ignore */ IMGLY);
    const remove = lib.removeBackground || lib.default;
    onStatus?.("Cutting out the subject…");
    return await remove(input, { output: { format: "image/png" } });
  } catch {
    onStatus?.("Cutting out the background…");
    return colourKey(canvas);
  }
}

// Splits a cut-out canvas into its separate pieces. Parts that sit close
// together (an arm and its body) stay as one piece.
export function splitPieces(canvas, { max = 8 } = {}) {
  const { width: w, height: h } = canvas;
  const scale = Math.min(1, 256 / Math.max(w, h));
  const sw = Math.max(1, Math.round(w * scale));
  const sh = Math.max(1, Math.round(h * scale));
  const small = document.createElement("canvas");
  small.width = sw;
  small.height = sh;
  const sctx = small.getContext("2d", { willReadFrequently: true });
  sctx.drawImage(canvas, 0, 0, sw, sh);
  const alpha = sctx.getImageData(0, 0, sw, sh).data;

  let solid = new Uint8Array(sw * sh);
  let total = 0;
  for (let i = 0; i < solid.length; i += 1) {
    if (alpha[i * 4 + 3] > 40) {
      solid[i] = 1;
      total += 1;
    }
  }
  if (!total) return [];

  // Grow the mask a little so near neighbours join up.
  const radius = Math.max(2, Math.round(Math.max(sw, sh) * 0.02));
  const grow = (src, horizontal) => {
    const out = new Uint8Array(src.length);
    for (let y = 0; y < sh; y += 1) {
      for (let x = 0; x < sw; x += 1) {
        if (!src[y * sw + x]) continue;
        for (let d = -radius; d <= radius; d += 1) {
          const nx = horizontal ? x + d : x;
          const ny = horizontal ? y : y + d;
          if (nx >= 0 && nx < sw && ny >= 0 && ny < sh) out[ny * sw + nx] = 1;
        }
      }
    }
    return out;
  };
  const grown = grow(grow(solid, true), false);

  const labels = new Int32Array(sw * sh);
  const parts = [];
  for (let start = 0; start < grown.length; start += 1) {
    if (!grown[start] || labels[start]) continue;
    const id = parts.length + 1;
    const part = { id, area: 0, x0: sw, y0: sh, x1: 0, y1: 0 };
    const stack = [start];
    labels[start] = id;
    while (stack.length) {
      const k = stack.pop();
      const x = k % sw;
      const y = (k - x) / sw;
      if (solid[k]) part.area += 1;
      part.x0 = Math.min(part.x0, x);
      part.y0 = Math.min(part.y0, y);
      part.x1 = Math.max(part.x1, x);
      part.y1 = Math.max(part.y1, y);
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= sw || ny >= sh) continue;
          const nk = ny * sw + nx;
          if (grown[nk] && !labels[nk]) {
            labels[nk] = id;
            stack.push(nk);
          }
        }
      }
    }
    parts.push(part);
  }

  const keep = parts
    .filter((part) => part.area >= Math.max(12, total * 0.012))
    .sort((a, b) => b.area - a.area)
    .slice(0, max);

  const pad = 2;
  return keep.map((part) => {
    const x = Math.max(0, Math.floor(part.x0 / scale) - pad);
    const y = Math.max(0, Math.floor(part.y0 / scale) - pad);
    const x2 = Math.min(w, Math.ceil((part.x1 + 1) / scale) + pad);
    const y2 = Math.min(h, Math.ceil((part.y1 + 1) / scale) + pad);
    const pw = Math.max(1, x2 - x);
    const ph = Math.max(1, y2 - y);
    const piece = document.createElement("canvas");
    piece.width = pw;
    piece.height = ph;
    const ctx = piece.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(canvas, x, y, pw, ph, 0, 0, pw, ph);
    const data = ctx.getImageData(0, 0, pw, ph);
    for (let py = 0; py < ph; py += 1) {
      for (let px = 0; px < pw; px += 1) {
        const sx = Math.min(sw - 1, Math.floor((x + px) * scale));
        const sy = Math.min(sh - 1, Math.floor((y + py) * scale));
        if (labels[sy * sw + sx] !== part.id) data.data[(py * pw + px) * 4 + 3] = 0;
      }
    }
    ctx.putImageData(data, 0, 0);
    return { canvas: piece, x, y, w: pw, h: ph };
  });
}

export const canvasToBlob = toBlob;
