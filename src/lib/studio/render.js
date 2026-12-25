import { FILTERS, FONTS, effectById } from "@/lib/studio/library";
import { clipEnd, isImageProject, layersOf } from "@/lib/studio/project";

// One renderer paints the preview, the template thumbnails and the exported
// frames, so what you see in the studio is exactly what comes out of it.

const DRAW_ORDER = ["main", "overlay", "text"];
let snapCanvas = null;

const ease = (p) => 1 - (1 - Math.min(1, Math.max(0, p))) ** 3;

function snapshot(ctx) {
  const canvas = ctx.canvas;
  if (!snapCanvas) snapCanvas = document.createElement("canvas");
  if (snapCanvas.width !== canvas.width || snapCanvas.height !== canvas.height) {
    snapCanvas.width = canvas.width;
    snapCanvas.height = canvas.height;
  }
  const snap = snapCanvas.getContext("2d");
  snap.clearRect(0, 0, canvas.width, canvas.height);
  snap.drawImage(canvas, 0, 0);
  return snapCanvas;
}

function path(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  const r = Math.max(0, Math.min(radius || 0, w / 2, h / 2));
  if (r > 0 && ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

function transitionState(clip, local) {
  const state = { alpha: 1, dx: 0, dy: 0, scale: 1, rot: 0, blur: 0, wipe: 1 };
  const apply = (tr, progress, leaving) => {
    const e = ease(progress);
    const dir = leaving ? -1 : 1;
    switch (tr.type) {
      case "slide":
        state.dx += dir * (1 - e) * 0.22;
        state.alpha *= 0.3 + 0.7 * e;
        break;
      case "slideup":
        state.dy += dir * (1 - e) * 0.22;
        state.alpha *= 0.3 + 0.7 * e;
        break;
      case "zoomin":
        state.scale *= 0.7 + 0.3 * e;
        state.alpha *= e;
        break;
      case "zoomout":
        state.scale *= 1.35 - 0.35 * e;
        state.alpha *= e;
        break;
      case "wipe":
        state.wipe = Math.min(state.wipe, e);
        break;
      case "blur":
        state.blur += (1 - e) * 16;
        state.alpha *= 0.3 + 0.7 * e;
        break;
      case "spin":
        state.rot += dir * (1 - e) * (Math.PI / 2);
        state.scale *= 0.6 + 0.4 * e;
        state.alpha *= e;
        break;
      default:
        state.alpha *= e;
    }
  };
  if (clip.tin && local < clip.tin.dur) apply(clip.tin, local / clip.tin.dur, false);
  const remaining = clip.dur - local;
  if (clip.tout && remaining < clip.tout.dur) apply(clip.tout, remaining / clip.tout.dur, true);
  return state;
}

export function drawCover(ctx, source, sw, sh, w, h, { fit = "cover", zoom = 1, radius = 0, crop = null, flipX = false, flipY = false } = {}) {
  if (!sw || !sh) return;
  const scale = fit === "contain" ? Math.min(w / sw, h / sh) : Math.max(w / sw, h / sh);
  const z = zoom * (crop?.zoom || 1);
  const dw = sw * scale * z;
  const dh = sh * scale * z;
  // The crop pans inside whatever the zoom pushed past the frame.
  const px = (crop?.px || 0) * Math.max(0, (dw - w) / 2);
  const py = (crop?.py || 0) * Math.max(0, (dh - h) / 2);
  ctx.save();
  path(ctx, 0, 0, w, h, radius);
  ctx.clip();
  if (flipX || flipY) {
    ctx.translate(flipX ? w : 0, flipY ? h : 0);
    ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
  }
  ctx.drawImage(source, (w - dw) / 2 - px, (h - dh) / 2 - py, dw, dh);
  ctx.restore();
}

// A linear gradient across a w × h box at an angle in degrees (180 = top to bottom).
export function linearGradient(ctx, w, h, deg, stops) {
  const angle = ((deg ?? 180) * Math.PI) / 180;
  const dx = Math.sin(angle);
  const dy = -Math.cos(angle);
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  const gradient = ctx.createLinearGradient(w / 2 - dx * half, h / 2 - dy * half, w / 2 + dx * half, h / 2 + dy * half);
  stops.forEach((color, index) => gradient.addColorStop(stops.length === 1 ? 0 : index / (stops.length - 1), color));
  return gradient;
}

function wrapLines(ctx, text, maxWidth) {
  const lines = [];
  String(text ?? "")
    .split("\n")
    .forEach((paragraph) => {
      let line = "";
      paragraph.split(/\s+/).forEach((word) => {
        const test = line ? `${line} ${word}` : word;
        if (line && ctx.measureText(test).width > maxWidth) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
      });
      lines.push(line);
    });
  return lines;
}

function drawText(ctx, clip, w, h, canvasH, local) {
  const style = clip.style || {};
  const px = Math.max(6, (style.size ?? 0.06) * canvasH);
  const family = (FONTS[style.font] || FONTS.sans).css;
  let text = String(clip.text ?? "");
  if (style.upper) text = text.toUpperCase();
  if (style.anim === "type") {
    const count = Math.floor(text.length * Math.min(1, local / Math.max(0.5, clip.dur * 0.6)));
    text = text.slice(0, count);
  }

  ctx.font = `${style.italic ? "italic " : ""}${style.weight || 600} ${px}px ${family}`;
  ctx.letterSpacing = `${(style.track || 0) * px}px`;
  const padX = style.bg ? px * 0.7 : 0;
  const padY = style.bg ? px * 0.38 : 0;
  const lines = wrapLines(ctx, text, Math.max(10, w - padX * 2));
  const lineH = px * (style.leading || 1.22);
  const widest = Math.max(...lines.map((line) => ctx.measureText(line).width), 1);
  const align = style.align || "center";
  const boxW = style.bg ? Math.min(w, widest + padX * 2) : w;
  const boxH = lines.length * lineH + padY * 2;
  const boxX = align === "left" ? 0 : align === "right" ? w - boxW : (w - boxW) / 2;
  const boxY = (h - boxH) / 2;

  if (style.bg) {
    ctx.fillStyle = style.bg;
    path(ctx, boxX, boxY, boxW, boxH, (style.radius ?? 0.2) * boxH);
    ctx.fill();
  }

  ctx.textBaseline = "middle";
  ctx.textAlign = align;
  const textX = align === "left" ? boxX + padX : align === "right" ? boxX + boxW - padX : boxX + boxW / 2;

  if (style.shadow) {
    ctx.shadowColor = "rgba(0,0,0,0.55)";
    ctx.shadowBlur = px * 0.22;
    ctx.shadowOffsetY = px * 0.05;
  }
  lines.forEach((line, index) => {
    const y = boxY + padY + lineH * (index + 0.5);
    if (style.stroke) {
      ctx.lineJoin = "round";
      ctx.lineWidth = Math.max(1, (style.strokeW || 0.01) * canvasH);
      ctx.strokeStyle = style.stroke;
      ctx.strokeText(line, textX, y);
    }
    ctx.fillStyle = style.color || "#ffffff";
    ctx.fillText(line, textX, y);
  });
  ctx.letterSpacing = "0px";
}

// Outline shapes drawn from SVG path data in a 100 × 100 box. The shelf's
// previews use the same data, so what you pick is what you get.
const star = () => {
  const points = [];
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 ? 20 : 49;
    const angle = (Math.PI * i) / 5 - Math.PI / 2;
    points.push(`${(50 + radius * Math.cos(angle)).toFixed(1)} ${(53 + radius * Math.sin(angle)).toFixed(1)}`);
  }
  return `M${points.join(" L")} Z`;
};

export const SHAPE_PATHS = {
  triangle: "M50 6 L96 92 L4 92 Z",
  diamond: "M50 4 L96 50 L50 96 L4 50 Z",
  hexagon: "M25 8 H75 L98 50 L75 92 H25 L2 50 Z",
  star: star(),
  heart: "M50 90 C10 60 2 38 12 22 C22 8 42 10 50 28 C58 10 78 8 88 22 C98 38 90 60 50 90 Z",
  arrow: "M4 38 H58 V14 L96 50 L58 86 V62 H4 Z",
  bubble: "M10 8 H90 Q96 8 96 14 V62 Q96 68 90 68 H42 L22 92 L26 68 H10 Q4 68 4 62 V14 Q4 8 10 8 Z",
  cross: "M36 4 H64 V36 H96 V64 H64 V96 H36 V64 H4 V36 H36 Z",
  burst: "M50 2 L60 22 L80 10 L78 34 L98 40 L82 56 L94 76 L72 74 L68 96 L50 82 L32 96 L28 74 L6 76 L18 56 L2 40 L22 34 L20 10 L40 22 Z",
};

function drawShape(ctx, clip, w, h, canvasH) {
  const min = Math.min(w, h);
  const outline = SHAPE_PATHS[clip.shape];
  let shape2d = null;
  if (outline) {
    shape2d = new Path2D(outline);
    ctx.save();
    ctx.scale(w / 100, h / 100);
  } else if (clip.shape === "ellipse") {
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else {
    path(ctx, 0, 0, w, h, (clip.radius || 0) * min);
  }
  const fill = (style) => {
    ctx.fillStyle = style;
    if (shape2d) ctx.fill(shape2d);
    else ctx.fill();
  };
  if (clip.grad) {
    // The path was set up in unscaled units for plain shapes; paths use 100-unit space.
    const box = shape2d ? [100, 100] : [w, h];
    fill(linearGradient(ctx, box[0], box[1], clip.gradDeg ?? 180, clip.grad));
  } else if (clip.fill) {
    fill(clip.fill);
  }
  if (clip.stroke) {
    const scale = shape2d ? (w + h) / 200 : 1;
    ctx.lineWidth = Math.max(1, (clip.strokeW || 0.004) * canvasH) / scale;
    ctx.lineJoin = "round";
    ctx.strokeStyle = clip.stroke;
    if (clip.dash) ctx.setLineDash([ctx.lineWidth * 3, ctx.lineWidth * 2]);
    if (shape2d) ctx.stroke(shape2d);
    else ctx.stroke();
    ctx.setLineDash([]);
  }
  if (shape2d) ctx.restore();
}

const filterCss = (id) => FILTERS.find((item) => item.id === id)?.css || "none";

// The sliders under Adjust, as one CSS filter chain.
export function adjustCss(adjust) {
  if (!adjust) return "";
  const parts = [];
  if (adjust.brightness !== undefined && adjust.brightness !== 1) parts.push(`brightness(${adjust.brightness})`);
  if (adjust.contrast !== undefined && adjust.contrast !== 1) parts.push(`contrast(${adjust.contrast})`);
  if (adjust.saturate !== undefined && adjust.saturate !== 1) parts.push(`saturate(${adjust.saturate})`);
  if (adjust.hue) parts.push(`hue-rotate(${adjust.hue}deg)`);
  if (adjust.sepia) parts.push(`sepia(${adjust.sepia})`);
  if (adjust.gray) parts.push(`grayscale(${adjust.gray})`);
  if (adjust.invert) parts.push(`invert(${adjust.invert})`);
  if (adjust.blur) parts.push(`blur(${adjust.blur}px)`);
  return parts.join(" ");
}

function drawClip(ctx, clip, time, pool, W, H, poster) {
  const canvasH = H;
  const local = time - clip.start;
  const tr = transitionState(clip, local);
  if (tr.alpha <= 0.002) return;
  const w = clip.w * W;
  const h = clip.h * H;
  const style = clip.style || {};

  let anim = { dy: 0, scale: 1, alpha: 1 };
  if (clip.type === "text" && local < 0.5 && style.anim === "rise") {
    const e = ease(local / 0.5);
    anim = { dy: (1 - e) * 0.05, scale: 1, alpha: e };
  } else if (clip.type === "text" && local < 0.4 && style.anim === "pop") {
    const e = ease(local / 0.4);
    anim = { dy: 0, scale: 0.6 + 0.4 * e, alpha: e };
  }

  ctx.save();
  ctx.globalAlpha = (clip.opacity ?? 1) * tr.alpha * anim.alpha;
  ctx.translate(clip.x * W + w / 2 + tr.dx * W, clip.y * H + h / 2 + (tr.dy + anim.dy) * H);
  const rot = ((clip.rot || 0) * Math.PI) / 180 + tr.rot;
  if (rot) ctx.rotate(rot);
  const scale = tr.scale * anim.scale;
  if (scale !== 1) ctx.scale(scale, scale);
  ctx.translate(-w / 2, -h / 2);

  const css = [filterCss(clip.filter), adjustCss(clip.adjust), tr.blur ? `blur(${tr.blur}px)` : ""].filter((v) => v && v !== "none");
  ctx.filter = css.length ? css.join(" ") : "none";
  if (clip.blend && clip.blend !== "normal") ctx.globalCompositeOperation = clip.blend;
  if (clip.shadow && clip.type !== "effect") {
    const s = clip.shadow;
    ctx.shadowColor = s.color || "rgba(0,0,0,0.45)";
    ctx.shadowBlur = (s.blur ?? 0.02) * canvasH;
    ctx.shadowOffsetX = (s.x ?? 0) * canvasH;
    ctx.shadowOffsetY = (s.y ?? 0.01) * canvasH;
  }

  if (tr.wipe < 1) {
    ctx.beginPath();
    ctx.rect(0, 0, w * tr.wipe, h);
    ctx.clip();
  }

  if (clip.type === "video") {
    if (poster) {
      const img = pool.image(clip.thumb);
      if (img) drawCover(ctx, img, img.naturalWidth, img.naturalHeight, w, h, { fit: clip.fit, radius: (clip.radius || 0) * Math.min(w, h) });
    } else {
      const el = pool.video(clip);
      if (el && el.readyState >= 2) {
        drawCover(ctx, el, el.videoWidth, el.videoHeight, w, h, { fit: clip.fit, radius: (clip.radius || 0) * Math.min(w, h) });
      }
    }
  } else if (clip.type === "image") {
    const img = pool.image(poster ? clip.thumb || clip.src : clip.src);
    if (img) {
      drawCover(ctx, img, img.naturalWidth, img.naturalHeight, w, h, {
        fit: clip.fit,
        zoom: clip.kenburns ? 1 + 0.14 * Math.min(1, local / Math.max(0.1, clip.dur)) : 1,
        radius: (clip.radius || 0) * Math.min(w, h),
        crop: clip.crop,
        flipX: clip.flipX,
        flipY: clip.flipY,
      });
      if (clip.border) {
        ctx.shadowColor = "transparent";
        ctx.lineWidth = Math.max(1, (clip.border.w || 0.006) * canvasH);
        ctx.strokeStyle = clip.border.color || "#ffffff";
        path(ctx, 0, 0, w, h, (clip.radius || 0) * Math.min(w, h));
        ctx.stroke();
      }
    }
  } else if (clip.type === "text") {
    drawText(ctx, clip, w, h, H, local);
  } else if (clip.type === "shape") {
    drawShape(ctx, clip, w, h, H);
  }
  ctx.restore();
}

// Deterministic noise so film grain doesn't flicker between a pause and a redraw.
function noise(seed) {
  let value = seed * 9301 + 49297;
  return () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
}

function paintOverlay(ctx, name, W, H, k, time) {
  ctx.save();
  switch (name) {
    case "vignette": {
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) / 2);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, `rgba(0,0,0,${0.62 * k})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      break;
    }
    case "letterbox":
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, W, H * 0.09 * k);
      ctx.fillRect(0, H - H * 0.09 * k, W, H * 0.09 * k);
      break;
    case "warm":
      ctx.globalCompositeOperation = "soft-light";
      ctx.fillStyle = `rgba(255,150,40,${0.35 * k})`;
      ctx.fillRect(0, 0, W, H);
      break;
    case "cool":
      ctx.globalCompositeOperation = "soft-light";
      ctx.fillStyle = `rgba(40,120,255,${0.35 * k})`;
      ctx.fillRect(0, 0, W, H);
      break;
    case "grain": {
      const rand = noise(Math.floor(time * 24) + 1);
      for (let i = 0; i < 700; i += 1) {
        ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${0.1 * k})` : `rgba(0,0,0,${0.12 * k})`;
        ctx.fillRect(rand() * W, rand() * H, 2, 2);
      }
      break;
    }
    case "pulse": {
      const beat = ((Math.sin(time * Math.PI * 4) + 1) / 2) ** 3;
      ctx.globalCompositeOperation = "overlay";
      ctx.fillStyle = `rgba(255,255,255,${0.38 * beat * k})`;
      ctx.fillRect(0, 0, W, H);
      break;
    }
    case "leak": {
      const shift = ((time * 0.25) % 1) * W * 0.3;
      const g = ctx.createLinearGradient(-shift, 0, W * 0.8 - shift, H);
      g.addColorStop(0, `rgba(255,170,60,${0.6 * k})`);
      g.addColorStop(0.5, "rgba(255,90,120,0.0)");
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      break;
    }
    default:
  }
  ctx.restore();
}

function applyEffect(ctx, clip, W, H, time) {
  const def = effectById(clip.effect);
  const k = clip.intensity ?? 1;
  if (def.filter) {
    const snap = snapshot(ctx);
    ctx.save();
    ctx.globalAlpha = Math.min(1, k);
    ctx.filter = def.filter;
    ctx.drawImage(snap, 0, 0, W, H);
    ctx.restore();
  }
  if (def.overlay === "glow") {
    const snap = snapshot(ctx);
    ctx.save();
    ctx.globalAlpha = 0.45 * k;
    ctx.globalCompositeOperation = "screen";
    ctx.filter = "blur(18px)";
    ctx.drawImage(snap, 0, 0, W, H);
    ctx.restore();
  } else if (def.overlay) {
    paintOverlay(ctx, def.overlay, W, H, k, time);
  }
}

export function drawFrame(ctx, project, time, pool, { poster = false } = {}) {
  const W = project.w;
  const H = project.h;
  const k = ctx.canvas.width / W;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.globalAlpha = 1;
  ctx.filter = "none";
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = project.bgGrad ? linearGradient(ctx, W, H, project.bgGrad.deg, project.bgGrad.colors) : project.bg || "#000000";
  ctx.fillRect(0, 0, W, H);

  const active = (clip) => time >= clip.start - 1e-6 && time < clipEnd(clip) - 1e-6;

  if (isImageProject(project)) {
    // Still designs stack every layer by its own order, not by track kind.
    layersOf(project).forEach(({ clip, track }) => {
      if (!track.hidden && active(clip)) drawClip(ctx, clip, time, pool, W, H, poster);
    });
  } else {
    DRAW_ORDER.forEach((kind) => {
      project.tracks.forEach((track) => {
        if (track.kind !== kind || track.hidden) return;
        track.clips.forEach((clip) => {
          if (active(clip)) drawClip(ctx, clip, time, pool, W, H, poster);
        });
      });
    });
  }

  project.tracks.forEach((track) => {
    if (track.kind !== "effect" || track.hidden) return;
    track.clips.forEach((clip) => {
      if (active(clip)) applyEffect(ctx, clip, W, H, time);
    });
  });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// The visible clips under a point (0..1 canvas coordinates), topmost first.
export function hitTest(project, time, nx, ny) {
  const inside = (clip) => {
    // Rotated layers are tested in their own frame.
    const cx = clip.x + clip.w / 2;
    const cy = clip.y + clip.h / 2;
    const rad = (-(clip.rot || 0) * Math.PI) / 180;
    const aspect = project.w / project.h;
    const dx = (nx - cx) * aspect;
    const dy = ny - cy;
    const rx = (dx * Math.cos(rad) - dy * Math.sin(rad)) / aspect;
    const ry = dx * Math.sin(rad) + dy * Math.cos(rad);
    return Math.abs(rx) <= clip.w / 2 && Math.abs(ry) <= clip.h / 2;
  };

  if (isImageProject(project)) {
    return layersOf(project)
      .filter(({ clip, track }) => !track.hidden && !track.locked && time >= clip.start && time < clipEnd(clip) && inside(clip))
      .map(({ clip }) => clip)
      .reverse();
  }

  const hits = [];
  [...DRAW_ORDER].forEach((kind, order) => {
    project.tracks.forEach((track) => {
      if (track.kind !== kind || track.hidden || track.locked) return;
      track.clips.forEach((clip) => {
        if (time < clip.start || time >= clipEnd(clip)) return;
        if (nx >= clip.x && nx <= clip.x + clip.w && ny >= clip.y && ny <= clip.y + clip.h) {
          hits.push({ clip, order });
        }
      });
    });
  });
  return hits.sort((a, b) => b.order - a.order).map((hit) => hit.clip);
}
