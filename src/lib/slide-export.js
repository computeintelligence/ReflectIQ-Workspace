import { DECK_THEMES, deckFont } from "@/lib/deck-theme";

// Slides drawn onto a canvas, so an export needs no screenshots: the same
// colours, type and layout the presenter sees, at 1280 × 720.
export const SLIDE_W = 1280;
export const SLIDE_H = 720;

function wrapText(ctx, text, maxWidth) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  words.forEach((word) => {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  });
  if (line) lines.push(line);
  return lines;
}

function block(ctx, text, x, y, maxWidth, { size, weight = "400", family, color, lineHeight = 1.3, maxLines = 99 }) {
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillStyle = color;
  const lines = wrapText(ctx, text, maxWidth).slice(0, maxLines);
  lines.forEach((line, index) => ctx.fillText(line, x, y + index * size * lineHeight));
  return y + Math.max(1, lines.length) * size * lineHeight;
}

function tint(ctx, color, alpha, x, y, width, height) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
  ctx.restore();
}

function bullets(ctx, lines, x, y, width, { accent, ink, family, size = 28 }) {
  let top = y;
  lines.forEach((line) => {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(x + 6, top + size * 0.42, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `400 ${size}px ${family}`;
    ctx.fillStyle = ink;
    const wrapped = wrapText(ctx, line, width - 30);
    wrapped.forEach((text, index) => ctx.fillText(text, x + 24, top + index * size * 1.35));
    top += wrapped.length * size * 1.35 + 14;
  });
  return top;
}

function loadImage(url) {
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
  });
}

function drawCover(ctx, image, x, y, width, height) {
  const scale = Math.max(width / image.width, height / image.height);
  const drawW = image.width * scale;
  const drawH = image.height * scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.drawImage(image, x + (width - drawW) / 2, y + (height - drawH) / 2, drawW, drawH);
  ctx.restore();
}

export async function renderSlideCanvas(slide, theme) {
  const palette = theme || DECK_THEMES[0];
  const family = deckFont(palette.font);
  const accent = palette.accent;
  const ink = slide.color || palette.primary;
  const background = slide.background || palette.surface;

  const canvas = document.createElement("canvas");
  canvas.width = SLIDE_W;
  canvas.height = SLIDE_H;
  const ctx = canvas.getContext("2d");
  ctx.textBaseline = "top";

  const lines = String(slide.body || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const half = Math.ceil(lines.length / 2);

  ctx.fillStyle = background;
  ctx.fillRect(0, 0, SLIDE_W, SLIDE_H);

  const layout = slide.layout || "title";

  if (layout === "blank") return canvas;

  if (layout === "section") {
    tint(ctx, accent, 0.1, 0, 0, SLIDE_W, SLIDE_H);
    ctx.fillStyle = accent;
    ctx.fillRect(80, 260, 96, 6);
    const bottom = block(ctx, slide.title, 80, 300, SLIDE_W - 160, {
      size: 72,
      weight: "800",
      family,
      color: ink,
      lineHeight: 1.15,
    });
    if (lines.length) block(ctx, lines.join(" "), 80, bottom + 16, SLIDE_W - 200, { size: 30, family, color: ink, maxLines: 3 });
    return canvas;
  }

  if (layout === "bullets" || layout === "two-column" || layout === "comparison") {
    const bottom = block(ctx, slide.title, 80, 64, SLIDE_W - 160, {
      size: 52,
      weight: "700",
      family,
      color: ink,
      lineHeight: 1.15,
    });
    ctx.fillStyle = accent;
    ctx.fillRect(80, bottom + 14, 72, 4);

    if (layout === "bullets") {
      bullets(ctx, lines, 80, bottom + 44, SLIDE_W - 200, { accent, ink, family, size: 30 });
      return canvas;
    }

    if (layout === "two-column") {
      const width = (SLIDE_W - 200) / 2;
      bullets(ctx, lines.slice(0, half), 80, bottom + 44, width, { accent, ink, family, size: 26 });
      bullets(ctx, lines.slice(half), 80 + width + 40, bottom + 44, width, { accent, ink, family, size: 26 });
      return canvas;
    }

    const boxW = (SLIDE_W - 200) / 2;
    const boxTop = bottom + 40;
    const boxH = SLIDE_H - boxTop - 80;
    [0, 1].forEach((side) => {
      const x = 80 + side * (boxW + 40);
      ctx.fillStyle = background;
      ctx.strokeStyle = accent;
      ctx.globalAlpha = side ? 0.28 : 0.18;
      ctx.beginPath();
      ctx.roundRect(x, boxTop, boxW, boxH, 16);
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = 1;
      block(ctx, side ? "OPTION B" : "OPTION A", x + 24, boxTop + 20, boxW - 48, {
        size: 18,
        weight: "700",
        family,
        color: accent,
      });
      bullets(ctx, side ? lines.slice(half) : lines.slice(0, half), x + 24, boxTop + 56, boxW - 48, {
        accent,
        ink,
        family,
        size: 22,
      });
    });
    return canvas;
  }

  if (layout === "quote") {
    block(ctx, `“${slide.title}”`, 100, 200, SLIDE_W - 200, {
      size: 56,
      weight: "600",
      family,
      color: ink,
      lineHeight: 1.25,
      maxLines: 4,
    });
    if (lines.length) block(ctx, lines.join(" "), 100, SLIDE_H - 180, SLIDE_W - 200, { size: 26, family, color: ink, maxLines: 2 });
    return canvas;
  }

  if (layout === "image" || layout === "media") {
    const image = await loadImage(slide.image_url);
    if (layout === "image") {
      if (image) drawCover(ctx, image, 0, 0, SLIDE_W, SLIDE_H * 0.66);
      else tint(ctx, accent, 0.12, 0, 0, SLIDE_W, SLIDE_H * 0.66);
      block(ctx, slide.title, 80, SLIDE_H * 0.7, SLIDE_W - 160, { size: 44, weight: "700", family, color: ink, maxLines: 1 });
      if (lines.length) block(ctx, lines[0], 80, SLIDE_H * 0.7 + 60, SLIDE_W - 160, { size: 24, family, color: ink, maxLines: 1 });
      return canvas;
    }
    if (image) drawCover(ctx, image, 0, 0, SLIDE_W / 2, SLIDE_H);
    else tint(ctx, accent, 0.12, 0, 0, SLIDE_W / 2, SLIDE_H);
    const x = SLIDE_W / 2 + 60;
    const bottom = block(ctx, slide.title, x, 240, SLIDE_W / 2 - 120, {
      size: 44,
      weight: "700",
      family,
      color: ink,
      lineHeight: 1.2,
    });
    if (lines.length) block(ctx, lines.join(" "), x, bottom + 16, SLIDE_W / 2 - 120, { size: 24, family, color: ink, maxLines: 4 });
    return canvas;
  }

  // Title slide.
  const bottom = block(ctx, slide.title, 100, 250, SLIDE_W - 200, {
    size: 84,
    weight: "800",
    family,
    color: ink,
    lineHeight: 1.1,
    maxLines: 3,
  });
  if (lines.length) block(ctx, lines.join(" "), 100, bottom + 20, SLIDE_W - 260, { size: 30, family, color: ink, maxLines: 3 });
  return canvas;
}

function saveCanvas(canvas, name) {
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = name;
  link.click();
}

export async function exportSlidePng(slide, theme, name) {
  const canvas = await renderSlideCanvas(slide, theme);
  saveCanvas(canvas, `${name || "slide"}.png`);
}

export async function exportHandoutPdf(slides, theme, perPage, name) {
  const { jsPDF } = await import("jspdf");
  const pageW = 960;
  const pageH = 540;
  const pdf = new jsPDF({ orientation: "landscape", unit: "pt", format: [pageW, pageH] });
  const cols = perPage === 1 ? 1 : 2;
  const rows = perPage === 4 ? 2 : 1;
  const gap = 24;
  const cellW = (pageW - gap * (cols + 1)) / cols;
  const cellH = (pageH - gap * (rows + 1)) / rows;

  for (let index = 0; index < slides.length; index += 1) {
    const slot = index % perPage;
    if (index > 0 && slot === 0) pdf.addPage();
    const canvas = await renderSlideCanvas(slides[index], theme);
    const col = slot % cols;
    const row = Math.floor(slot / cols);
    pdf.addImage(
      canvas.toDataURL("image/png"),
      "PNG",
      gap + col * (cellW + gap),
      gap + row * (cellH + gap),
      cellW,
      cellH
    );
  }

  pdf.save(`${name || "presentation"}.pdf`);
}