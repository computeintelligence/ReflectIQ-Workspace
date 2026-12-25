// Slide transitions. Each one is a function of time (0 → 1) that styles two
// stacked slides, so the ribbon's preview and the live show play the same thing.
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const out = (t) => 1 - (1 - t) ** 3;
const clamp = (v) => Math.max(0, Math.min(1, v));
const rnd = (i) => { const v = Math.sin(i * 91.7 + 13.3) * 43758.5; return v - Math.floor(v); };
const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`;
const clip = (node, d) => { node.style.clipPath = `path("${d || "M0 0"}")`; };
const move = (node, css) => { node.style.transform = css; };
const VEC = { Left: [1, 0], Right: [-1, 0], Top: [0, 1], Bottom: [0, -1] };
const SIDES = ["Left", "Right", "Top", "Bottom"];

function grid(cols, rows, W, H, fn) {
  const cw = W / cols; const ch = H / rows;
  let d = "";
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) d += fn(c, r, c * cw, r * ch, cw, ch) || "";
  return d;
}
const turn = (node, origin, css) => { node.style.transformOrigin = origin; node.style.backfaceVisibility = "hidden"; move(node, css); };

const PLAY = {
  morph: (t, { P, N, pairs }) => {
    const k = ease(t);
    N.style.opacity = clamp(k * 1.6);
    pairs.forEach(({ from, a, to, b }) => {
      from.style.visibility = "hidden";
      to.style.transformOrigin = "0 0";
      to.style.transform = `translate(${(a.x - b.x) * (1 - k)}px, ${(a.y - b.y) * (1 - k)}px) scale(${(a.w / b.w) * (1 - k) + k}, ${(a.h / b.h) * (1 - k) + k}) rotate(${((a.rot || 0) - (b.rot || 0)) * (1 - k)}deg)`;
    });
    if (pairs.length) P.style.opacity = clamp(1 - k * 1.6);
    if (pairs.length) N.style.opacity = 1;
  },
  fade: (t, { P, N, opt }) => {
    if (opt === "Through black") { N.style.opacity = clamp(t * 2 - 1); P.style.opacity = clamp(1 - t * 2); } else N.style.opacity = t;
  },
  push: (t, { P, N, W, H, opt }) => { const [x, y] = VEC[opt] || VEC.Bottom; const k = ease(t); move(N, `translate(${-x * W * (1 - k)}px, ${-y * H * (1 - k)}px)`); move(P, `translate(${x * W * k}px, ${y * H * k}px)`); },
  wipe: (t, { N, W, H, opt }) => { const k = ease(t); clip(N, { Right: box(W * (1 - k), 0, W * k, H), Top: box(0, 0, W, H * k), Bottom: box(0, H * (1 - k), W, H * k) }[opt] || box(0, 0, W * k, H)); },
  split: (t, { N, W, H, opt }) => { const k = ease(t); if (opt === "Horizontal out") clip(N, box(0, (H * (1 - k)) / 2, W, H * k)); else if (opt === "Vertical in") clip(N, box(0, 0, (W * k) / 2, H) + box(W - (W * k) / 2, 0, (W * k) / 2, H)); else clip(N, box((W * (1 - k)) / 2, 0, W * k, H)); },
  cut: (t, { N }) => { N.style.opacity = t > 0.5 ? 1 : 0; },
  randomBars: (t, { N, W, H, opt }) => { let d = ""; for (let i = 0; i < 60; i += 1) if (rnd(i) < t) d += opt === "Horizontal" ? box(0, (H / 60) * i, W, H / 60 + 0.6) : box((W / 60) * i, 0, W / 60 + 0.6, H); clip(N, d); },
  shape: (t, { N, W, H, opt }) => { const k = ease(t); if (opt === "Diamond") clip(N, `M${W / 2} ${H / 2 - H * k}L${W / 2 + W * k} ${H / 2}L${W / 2} ${H / 2 + H * k}L${W / 2 - W * k} ${H / 2}Z`); else if (opt === "Box") clip(N, box((W * (1 - k)) / 2, (H * (1 - k)) / 2, W * k, H * k)); else N.style.clipPath = `circle(${k * 72}% at 50% 50%)`; },
  uncover: (t, { P, N, W, H, opt }) => { const [x, y] = VEC[opt] || VEC.Left; P.style.zIndex = 3; N.style.zIndex = 1; const k = ease(t); move(P, `translate(${-x * W * k}px, ${-y * H * k}px)`); },
  cover: (t, { N, W, H, opt }) => { const [x, y] = VEC[opt] || VEC.Right; const k = ease(t); move(N, `translate(${-x * W * (1 - k)}px, ${-y * H * (1 - k)}px)`); N.style.boxShadow = "0 0 60px rgba(0,0,0,.35)"; },
  dissolve: (t, { N, W, H }) => clip(N, grid(32, 18, W, H, (c, r, x, y, w, h) => (rnd(c * 31 + r * 7) < t ? box(x, y, w + 0.6, h + 0.6) : ""))),
  checker: (t, { N, W, H }) => clip(N, grid(8, 6, W, H, (c, r, x, y, w, h) => { const k = clamp((c + r) % 2 ? t * 2 - 1 : t * 2); return k ? box(x, y, w * k + 0.6, h + 0.6) : ""; })),
  blinds: (t, { N, W, H, opt }) => { const k = ease(t); clip(N, Array.from({ length: 8 }, (_, i) => (opt === "Horizontal" ? box(0, (H / 8) * i, W, (H / 8) * k + 0.4) : box((W / 8) * i, 0, (W / 8) * k + 0.4, H))).join("")); },
  clock: (t, { N, W, H, opt }) => { const R = W + H; const steps = 48; const dir = opt === "Counterclockwise" ? -1 : 1; const sweep = Math.min(t, 0.9999) * Math.PI * 2; let d = `M${W / 2} ${H / 2}`; for (let i = 0; i <= steps; i += 1) { const a = -Math.PI / 2 + (dir * sweep * i) / steps; d += `L${W / 2 + R * Math.cos(a)} ${H / 2 + R * Math.sin(a)}`; } clip(N, `${d}Z`); },
  ripple: (t, { P, N, W, H }) => { const R = Math.hypot(W, H) / 2; const k = out(t) * R * 1.05; let d = ""; [0, 1, 2].forEach((i) => { const o = Math.max(0, k - i * R * 0.12 * (1 - t)); d += `M${W / 2 - o} ${H / 2}a${o} ${o} 0 1 0 ${o * 2} 0a${o} ${o} 0 1 0 ${-o * 2} 0z`; }); N.style.clipPath = `path(evenodd, "${d}")`; move(P, `scale(${1 + Math.sin(t * Math.PI * 4) * 0.02 * (1 - t)})`); if (t > 0.97) N.style.clipPath = "none"; },
  honeycomb: (t, { P, N, W, H }) => { const r = W / 18; clip(N, grid(13, 9, W * 1.08, H * 1.12, (c, row, x, y, w, h) => { const k = clamp(t * 2.2 - rnd(c * 17 + row * 5) * 1.2); if (!k) return ""; const cx = x + w / 2 + (row % 2 ? w / 2 : 0) - W * 0.04; const cy = y + h / 2 - H * 0.05; const s = r * k * 1.35; return `M${[0, 1, 2, 3, 4, 5].map((i) => `${cx + s * Math.cos((i * 60 + 30) * 0.01745)} ${cy + s * Math.sin((i * 60 + 30) * 0.01745)}`).join("L")}Z`; })); move(P, `scale(${1 + t * 0.12}) rotate(${t * 3}deg)`); },
  vortex: (t, { P, N, W, H }) => { move(P, `rotate(${ease(t) * 120}deg) scale(${1 - ease(t) * 0.9})`); P.style.opacity = 1 - t * 0.6; clip(N, grid(32, 18, W, H, (c, r, x, y, w, h) => { const far = Math.hypot(c - 16, (r - 9) * 1.4) / 20; return t > (1 - far) * 0.7 + rnd(c * 13 + r) * 0.28 ? box(x, y, w + 0.6, h + 0.6) : ""; })); },
  switch: (t, { P, N, W }) => { const k = ease(t); const s = Math.sin(t * Math.PI); move(P, `translate3d(${-s * W * 0.45}px,0,${-k * 500}px) rotateY(${s * 28}deg)`); move(N, `translate3d(${s * W * 0.45}px,0,${-(1 - k) * 500}px) rotateY(${-s * 28}deg)`); N.style.zIndex = t > 0.5 ? 3 : 1; P.style.zIndex = 2; },
  flip: (t, { P, N, opt }) => { const s = opt === "Left" ? -1 : 1; const k = ease(t); turn(P, "50% 50%", `rotateY(${s * 180 * k}deg)`); turn(N, "50% 50%", `rotateY(${s * (180 * k - 180)}deg)`); },
  gallery: (t, { P, N, W }) => { const k = ease(t); const z = -Math.sin(t * Math.PI) * 420; move(P, `translate3d(${-W * 1.1 * k}px,0,${z}px) rotateY(${k * 24}deg)`); move(N, `translate3d(${W * 1.1 * (1 - k)}px,0,${z}px) rotateY(${-(1 - k) * 24}deg)`); },
  cube: (t, { P, N, W, opt }) => { const s = opt === "Left" ? -1 : 1; const k = ease(t); const z = W / 2; const o = `50% 50% ${-z}px`; turn(P, o, `rotateY(${-s * 90 * k}deg)`); turn(N, o, `rotateY(${s * 90 * (1 - k)}deg)`); },
  doors: (t, { P, N, W, H }) => { const k = ease(t); const w = (W / 2) * (1 - k); P.style.zIndex = 3; N.style.zIndex = 1; clip(P, box(0, 0, w, H) + box(W - w, 0, w, H)); move(N, `scale(${0.6 + 0.4 * k})`); },
  box: (t, { P, N, W, opt }) => { const s = opt === "Left" ? -1 : 1; const k = ease(t); const o = `50% 50% ${W / 2}px`; turn(P, o, `rotateY(${s * 90 * k}deg)`); turn(N, o, `rotateY(${-s * 90 * (1 - k)}deg)`); },
  comb: (t, { N, W, H, opt }) => { const k = ease(t); clip(N, Array.from({ length: 10 }, (_, i) => (opt === "Vertical" ? box((W / 10) * i, i % 2 ? H * (1 - k) : 0, W / 10 + 0.5, H * k) : box(i % 2 ? W * (1 - k) : 0, (H / 10) * i, W * k, H / 10 + 0.5))).join("")); },
  zoom: (t, { P, N, opt }) => { const k = ease(t); if (opt === "Out") { P.style.zIndex = 3; N.style.zIndex = 1; move(P, `scale(${1 - k * 0.8})`); P.style.opacity = 1 - k; move(N, `scale(${1.3 - 0.3 * k})`); } else { move(P, `scale(${1 + k})`); move(N, `scale(${0.3 + 0.7 * k})`); N.style.opacity = clamp(k * 1.5); } },
  ferris: (t, { P, N, H, opt }) => { const s = opt === "Left" ? -1 : 1; const k = ease(t); const o = `50% ${H * 2.4}px`; turn(P, o, `rotate(${-s * 60 * k}deg)`); turn(N, o, `rotate(${s * 60 * (1 - k)}deg)`); },
  rotate: (t, { P, N, opt }) => { const s = opt === "Left" ? -1 : 1; const k = ease(t); turn(P, "50% 50%", `rotateY(${s * 90 * clamp(k * 2)}deg)`); turn(N, "50% 50%", `rotateY(${-s * 90 * (1 - clamp(k * 2 - 1))}deg)`); N.style.opacity = k > 0.5 ? 1 : 0; },
  window: (t, { P, N, W, H }) => { const k = ease(t); const w = (W / 2) * k; P.style.zIndex = 1; clip(N, box(W / 2 - w, 0, w * 2, H)); move(N, `translateZ(${-(1 - k) * 600}px)`); move(P, `scale(${1 + k * 0.25})`); P.style.opacity = 1 - k; },
  orbit: (t, { P, N, W, opt }) => { const s = opt === "Left" ? -1 : 1; const k = ease(t); move(P, `translateX(${-s * W * 0.8 * k}px) translateZ(${-900 * k}px) rotateY(${s * 55 * k}deg)`); P.style.opacity = 1 - k; move(N, `translateX(${s * W * 0.8 * (1 - k)}px) translateZ(${-900 * (1 - k)}px) rotateY(${-s * 55 * (1 - k)}deg)`); N.style.opacity = clamp(k * 1.6); },
};

const LR = ["Right", "Left"];
export const TRANSITIONS = [
  ["Subtle", [["none", "None"], ["morph", "Morph"], ["fade", "Fade", ["Smoothly", "Through black"]], ["push", "Push", ["Bottom", "Left", "Right", "Top"]], ["wipe", "Wipe", SIDES], ["split", "Split", ["Vertical out", "Vertical in", "Horizontal out"]], ["cut", "Cut"], ["randomBars", "Random Bars", ["Vertical", "Horizontal"]], ["shape", "Shape", ["Circle", "Diamond", "Box"]], ["uncover", "Uncover", SIDES], ["cover", "Cover", ["Right", "Left", "Top", "Bottom"]]]],
  ["Exciting", [["dissolve", "Dissolve"], ["checker", "Checker"], ["blinds", "Blinds", ["Vertical", "Horizontal"]], ["clock", "Clock", ["Clockwise", "Counterclockwise"]], ["ripple", "Ripple"], ["honeycomb", "Honeycomb"], ["vortex", "Vortex"], ["switch", "Switch"], ["flip", "Flip", LR], ["gallery", "Gallery"], ["cube", "Cube", LR], ["doors", "Doors"], ["box", "Box", LR], ["comb", "Comb", ["Horizontal", "Vertical"]], ["zoom", "Zoom", ["In", "Out"]], ["random", "Random"]]],
  ["Dynamic Content", [["ferris", "Ferris Wheel", LR], ["rotate", "Rotate", LR], ["window", "Window"], ["orbit", "Orbit", LR]]],
].map(([group, items]) => ({ group, items: items.map(([id, name, options]) => ({ id, name, options: options || [] })) }));

export const ALL_TRANSITIONS = TRANSITIONS.flatMap((item) => item.items);

const PROPS = ["opacity", "transform", "transformOrigin", "clipPath", "zIndex", "boxShadow", "backfaceVisibility"];

export function playTransition({ stage, prev, next, transition, size, pairs = [], onDone }) {
  let type = transition?.type || "none";
  if (type === "random") { const keys = Object.keys(PLAY); type = keys[Math.floor(Math.random() * keys.length)]; }
  const run = PLAY[type];
  const reset = () => {
    [prev, next].forEach((node) => node && PROPS.forEach((name) => { node.style[name] = ""; }));
    pairs.forEach(({ from, to }) => { from.style.visibility = ""; to.style.transform = ""; to.style.transformOrigin = ""; });
  };
  if (!run || !prev || !next) { onDone?.(); return () => {}; }
  stage.style.perspective = "1800px";
  prev.style.zIndex = 1;
  next.style.zIndex = 2;
  const ctx = { P: prev, N: next, W: size.w, H: size.h, opt: transition.option, pairs };
  const ms = Math.max(80, (Number(transition.duration) || 0.5) * 1000);
  const start = performance.now();
  let frame = 0;
  let over = false;
  const stop = () => { if (over) return false; over = true; cancelAnimationFrame(frame); reset(); return true; };
  const finish = () => { if (stop()) onDone?.(); };
  const tick = (now) => {
    if (over) return;
    const t = clamp((now - start) / ms);
    if (t >= 1) { finish(); return; }
    run(t, ctx);
    frame = requestAnimationFrame(tick);
  };
  run(0, ctx);
  frame = requestAnimationFrame(tick);
  return stop;
}
