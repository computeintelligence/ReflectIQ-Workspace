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

// The small model is about twice as quick; it uses the graphics chip when the
// browser has one.
const modelConfig = () => ({
  model: "isnet_quint8",
  device: typeof navigator !== "undefined" && navigator.gpu ? "gpu" : "cpu",
  output: { format: "image/png" },
});

let libPromise = null;
function loadModel() {
  if (!libPromise) {
    libPromise = import(/* @vite-ignore */ IMGLY).then(async (lib) => {
      try {
        await lib.preload?.(modelConfig());
      } catch {
        /* the first real run will fetch it instead */
      }
      return lib;
    });
    libPromise.catch(() => {
      libPromise = null;
    });
  }
  return libPromise;
}

let workerPromise = null;
function ocrWorker() {
  if (!workerPromise) {
    workerPromise = import(/* @vite-ignore */ "https://esm.sh/tesseract.js@5.1.1").then((lib) => (lib.createWorker || lib.default?.createWorker)("eng"));
    workerPromise.catch(() => {
      workerPromise = null;
    });
  }
  return workerPromise;
}

// Starts downloading the cut-out model and the text reader in the background,
// so the first remove-background or extract doesn't wait for them.
export function warmUp() {
  loadModel().catch(() => {});
  ocrWorker().catch(() => {});
}

// Returns a PNG with the background made transparent. The model looks at a
// small copy; its outline is then applied to the full-size picture, so the
// result is fast and keeps the original's detail.
export async function removeBackground(src, { onStatus } = {}) {
  const img = await loadImage(src);
  const full = rasterise(img, 2000);
  try {
    onStatus?.("Loading the cut-out model…");
    const lib = await loadModel();
    const remove = lib.removeBackground || lib.default;
    onStatus?.("Cutting out the subject…");
    const input = await toBlob(rasterise(img, 1024));
    let cutBlob;
    try {
      cutBlob = await remove(input, modelConfig());
    } catch (error) {
      if (modelConfig().device !== "gpu") throw error;
      cutBlob = await remove(input, { ...modelConfig(), device: "cpu" });
    }
    const cut = await loadImage(URL.createObjectURL(cutBlob));
    const ctx = full.getContext("2d");
    ctx.globalCompositeOperation = "destination-in";
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(cut, 0, 0, full.width, full.height);
    return toBlob(full);
  } catch {
    onStatus?.("Cutting out the background…");
    return colourKey(rasterise(img, 2000));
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

// Reads the words in a picture. Returns one entry per line of text with its
// box (in canvas pixels) and the colour it is written in.
export async function recognizeText(canvas) {
  const worker = await ocrWorker();
  const { data } = await worker.recognize(canvas);
  const lines = data.lines || (data.blocks || []).flatMap((b) => (b.paragraphs || []).flatMap((p) => p.lines || []));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const out = [];
  for (const line of lines) {
    // Keep only the words the reader is sure about, so stray marks don't count.
    const words = (line.words || []).filter((word) => word.confidence >= 70 && /[A-Za-z0-9]/.test(word.text));
    if (!words.length) continue;
    const text = words.map((word) => word.text).join(" ").replace(/\s+/g, " ").trim();
    const x0 = Math.min(...words.map((word) => word.bbox.x0));
    const y0 = Math.min(...words.map((word) => word.bbox.y0));
    const x1 = Math.max(...words.map((word) => word.bbox.x1));
    const y1 = Math.max(...words.map((word) => word.bbox.y1));
    if (text.length < 2 || y1 - y0 < 8 || y1 - y0 > canvas.height * 0.25) continue;
    const x = Math.max(0, x0);
    const y = Math.max(0, y0);
    const w = Math.min(canvas.width - x, x1 - x0);
    const h = Math.min(canvas.height - y, y1 - y0);
    if (w < 4 || h < 4) continue;
    const px = ctx.getImageData(x, y, w, h).data;
    // Backdrop = the box's most common corner-ish colour; ink = what differs most.
    let br = 0;
    let bg = 0;
    let bb = 0;
    let n = 0;
    for (let i = 0; i < px.length; i += 16) {
      br += px[i];
      bg += px[i + 1];
      bb += px[i + 2];
      n += 1;
    }
    br /= n;
    bg /= n;
    bb /= n;
    // The background dominates the box, so the average is close to it.
    let max = 0;
    for (let i = 0; i < px.length; i += 4) max = Math.max(max, Math.hypot(px[i] - br, px[i + 1] - bg, px[i + 2] - bb));
    let ink = 0;
    for (let i = 0; i < px.length; i += 4) if (Math.hypot(px[i] - br, px[i + 1] - bg, px[i + 2] - bb) > max * 0.5) ink += 1;
    const bold = ink / (px.length / 4) > 0.26;
    let r = 0;
    let g = 0;
    let b = 0;
    let c = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (Math.hypot(px[i] - br, px[i + 1] - bg, px[i + 2] - bb) > max * 0.9) {
        r += px[i];
        g += px[i + 1];
        b += px[i + 2];
        c += 1;
      }
    }
    const hex = (v) => Math.round(v).toString(16).padStart(2, "0");
    const color = c ? `#${hex(r / c)}${hex(g / c)}${hex(b / c)}` : "#111111";
    out.push({ text, x, y, w, h, color, bold });
  }
  return out;
}

// Paints over everything the pieces were lifted from — the objects' outlines
// and the text boxes — with the colours around them, so nothing is left behind.
export function inpaint(base, cutout, rects = []) {
  const { width: w, height: h } = base;
  const grow = Math.max(2, Math.round(Math.max(w, h) / 160));
  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = w;
  maskCanvas.height = h;
  const mctx = maskCanvas.getContext("2d", { willReadFrequently: true });
  for (let a = 0; a < 8; a += 1) mctx.drawImage(cutout, Math.cos((a * Math.PI) / 4) * grow, Math.sin((a * Math.PI) / 4) * grow);
  mctx.drawImage(cutout, 0, 0);
  mctx.globalCompositeOperation = "source-over";
  // Soft cutout edges: anything visible at all counts as "to be covered".
  const full = mctx.getImageData(0, 0, w, h);
  const mask = new Uint8Array(w * h);
  for (let i = 0; i < mask.length; i += 1) mask[i] = full.data[i * 4 + 3] > 8 ? 1 : 0;
  const pad = Math.max(3, Math.round(Math.max(w, h) / 300));
  rects.forEach((r) => {
    const x0 = Math.max(0, Math.floor(r.x - pad));
    const y0 = Math.max(0, Math.floor(r.y - pad));
    const x1 = Math.min(w, Math.ceil(r.x + r.w + pad));
    const y1 = Math.min(h, Math.ceil(r.y + r.h + pad));
    for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) mask[y * w + x] = 1;
  });

  // Work out the fill on a small copy, then scale it back up.
  const k = Math.min(1, 200 / Math.max(w, h));
  const sw = Math.max(2, Math.round(w * k));
  const sh = Math.max(2, Math.round(h * k));
  const small = document.createElement("canvas");
  small.width = sw;
  small.height = sh;
  const sctx = small.getContext("2d", { willReadFrequently: true });
  sctx.drawImage(base, 0, 0, sw, sh);
  const img = sctx.getImageData(0, 0, sw, sh);
  const px = img.data;
  const sm = new Uint8Array(sw * sh);
  for (let y = 0; y < sh; y += 1) {
    for (let x = 0; x < sw; x += 1) {
      const x0 = Math.floor(x / k);
      const y0 = Math.floor(y / k);
      const x1 = Math.min(w, Math.ceil((x + 1) / k));
      const y1 = Math.min(h, Math.ceil((y + 1) / k));
      let hit = 0;
      for (let yy = y0; yy < y1 && !hit; yy += 1) for (let xx = x0; xx < x1; xx += 1) if (mask[yy * w + xx]) { hit = 1; break; }
      sm[y * sw + x] = hit;
    }
  }
  const known = new Uint8Array(sw * sh);
  let frontier = [];
  for (let i = 0; i < known.length; i += 1) known[i] = sm[i] ? 0 : 1;
  const edge = (i) => {
    const x = i % sw;
    const y = (i - x) / sw;
    return (x > 0 && known[i - 1]) || (x < sw - 1 && known[i + 1]) || (y > 0 && known[i - sw]) || (y < sh - 1 && known[i + sw]);
  };
  for (let i = 0; i < known.length; i += 1) if (sm[i] && edge(i)) frontier.push(i);
  if (frontier.length === 0 && sm.some(Boolean)) {
    sm.fill(0); // nothing around to copy from
  }
  while (frontier.length) {
    const done = [];
    const next = [];
    for (const i of frontier) {
      const x = i % sw;
      const y = (i - x) / sw;
      let r = 0;
      let g = 0;
      let b = 0;
      let c = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= sw || ny >= sh) continue;
          const j = ny * sw + nx;
          if (known[j]) {
            r += px[j * 4];
            g += px[j * 4 + 1];
            b += px[j * 4 + 2];
            c += 1;
          }
        }
      }
      if (c) done.push([i, r / c, g / c, b / c]);
    }
    for (const [i, r, g, b] of done) {
      px[i * 4] = r;
      px[i * 4 + 1] = g;
      px[i * 4 + 2] = b;
      known[i] = 1;
    }
    for (const [i] of done) {
      const x = i % sw;
      const y = (i - x) / sw;
      [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].forEach(([nx, ny]) => {
        if (nx < 0 || ny < 0 || nx >= sw || ny >= sh) return;
        const j = ny * sw + nx;
        if (sm[j] && !known[j]) next.push(j);
      });
    }
    frontier = [...new Set(next)];
  }
  // Smooth the filled area so it blends.
  for (let pass = 0; pass < 24; pass += 1) {
    for (let i = 0; i < sm.length; i += 1) {
      if (!sm[i]) continue;
      const x = i % sw;
      const y = (i - x) / sw;
      for (let ch = 0; ch < 3; ch += 1) {
        let s = 0;
        let c = 0;
        if (x > 0) { s += px[(i - 1) * 4 + ch]; c += 1; }
        if (x < sw - 1) { s += px[(i + 1) * 4 + ch]; c += 1; }
        if (y > 0) { s += px[(i - sw) * 4 + ch]; c += 1; }
        if (y < sh - 1) { s += px[(i + sw) * 4 + ch]; c += 1; }
        px[i * 4 + ch] = s / c;
      }
    }
  }
  sctx.putImageData(img, 0, 0);

  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const octx = out.getContext("2d", { willReadFrequently: true });
  octx.drawImage(base, 0, 0);
  const fillCanvas = document.createElement("canvas");
  fillCanvas.width = w;
  fillCanvas.height = h;
  const fctx = fillCanvas.getContext("2d", { willReadFrequently: true });
  fctx.imageSmoothingQuality = "high";
  fctx.drawImage(small, 0, 0, w, h);
  const fillData = fctx.getImageData(0, 0, w, h).data;
  const result = octx.getImageData(0, 0, w, h);
  for (let i = 0; i < mask.length; i += 1) {
    if (!mask[i]) continue;
    result.data[i * 4] = fillData[i * 4];
    result.data[i * 4 + 1] = fillData[i * 4 + 1];
    result.data[i * 4 + 2] = fillData[i * 4 + 2];
    result.data[i * 4 + 3] = 255;
  }
  octx.putImageData(result, 0, 0);
  return out;
}
