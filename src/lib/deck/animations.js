// Element animations: entrances, emphasis and exits, as keyframes the browser
// plays. An exit is its entrance run backwards.
const IN = {
  appear: () => [{ opacity: 0 }, { opacity: 0, offset: 0.98 }, { opacity: 1 }],
  fade: () => [{ opacity: 0 }, { opacity: 1 }],
  fly: () => [{ transform: "translateY(720px)", opacity: 0 }, { transform: "none", opacity: 1 }],
  flyLeft: () => [{ transform: "translateX(-1280px)", opacity: 0 }, { transform: "none", opacity: 1 }],
  float: () => [{ transform: "translateY(80px)", opacity: 0 }, { transform: "none", opacity: 1 }],
  split: () => [{ clipPath: "inset(0 50% 0 50%)" }, { clipPath: "inset(0 0 0 0)" }],
  wipe: () => [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }],
  shape: () => [{ clipPath: "circle(0% at 50% 50%)" }, { clipPath: "circle(75% at 50% 50%)" }],
  growTurn: () => [{ transform: "scale(0) rotate(-90deg)", opacity: 0 }, { transform: "none", opacity: 1 }],
  zoom: () => [{ transform: "scale(.2)", opacity: 0 }, { transform: "none", opacity: 1 }],
  swivel: () => [{ transform: "perspective(900px) rotateY(90deg)", opacity: 0 }, { transform: "none", opacity: 1 }],
  bounce: () => [{ transform: "translateY(-420px)", opacity: 0 }, { transform: "none", opacity: 1, offset: 0.4 }, { transform: "translateY(-90px)", offset: 0.6 }, { transform: "none", offset: 0.78 }, { transform: "translateY(-26px)", offset: 0.9 }, { transform: "none" }],
};
const EMPHASIS = {
  pulse: () => [{ transform: "none" }, { transform: "scale(1.12)" }, { transform: "none" }],
  teeter: () => [0, -4, 4, -3, 3, 0].map((deg) => ({ transform: `rotate(${deg}deg)` })),
  spin: () => [{ transform: "rotate(0)" }, { transform: "rotate(360deg)" }],
  grow: () => [{ transform: "none" }, { transform: "scale(1.3)" }],
  dim: () => [{ opacity: 1 }, { opacity: 0.35 }],
  flash: () => [1, 0, 1, 0, 1].map((opacity) => ({ opacity })),
};
const list = (kind, items) => items.map(([id, name]) => ({ kind, id, name }));
const MOVES = [["appear", "Appear"], ["fade", "Fade"], ["fly", "Fly In"], ["flyLeft", "Fly Left"], ["float", "Float In"], ["split", "Split"], ["wipe", "Wipe"], ["shape", "Shape"], ["growTurn", "Grow & Turn"], ["zoom", "Zoom"], ["swivel", "Swivel"], ["bounce", "Bounce"]];

export const ANIMATIONS = [
  { group: "Entrance", items: list("in", MOVES) },
  { group: "Emphasis", items: list("emph", [["pulse", "Pulse"], ["teeter", "Teeter"], ["spin", "Spin"], ["grow", "Grow"], ["dim", "Dim"], ["flash", "Flash"]]) },
  { group: "Exit", items: list("out", MOVES.map(([id, name]) => [id, name.replace(" In", " Out").replace("Appear", "Disappear")])) },
];

export const effectName = (item) => {
  const group = ANIMATIONS.find((g) => g.items[0].kind === item.kind);
  const effect = group?.items.find((e) => e.id === item.effect);
  return effect ? `${effect.name} (${group.group.toLowerCase()})` : "None";
};

export function playEffect(node, item) {
  const make = (item.kind === "emph" ? EMPHASIS : IN)[item.effect];
  if (!node || !make) return null;
  node.style.visibility = "";
  const frames = make();
  const run = node.animate(frames, {
    duration: Math.max(20, (Number(item.duration) || 0.5) * 1000),
    delay: (Number(item.delay) || 0) * 1000,
    easing: item.effect === "bounce" ? "ease-in" : "cubic-bezier(.2,.7,.2,1)",
    direction: item.kind === "out" ? "reverse" : "normal",
    fill: "both",
  });
  if (item.kind === "out") run.finished.then(() => { node.style.visibility = "hidden"; run.cancel(); }).catch(() => {});
  if (item.kind === "in") run.finished.then(() => run.cancel()).catch(() => {});
  return run;
}

// One click plays an animation and everything set to run with or after it.
export function stepsOf(slide) {
  const steps = [];
  let auto = null;
  (slide.animations || []).forEach((item) => {
    if (item.start === "click") steps.push([item]);
    else if (steps.length) steps[steps.length - 1].push(item);
    else (auto = auto || []).push(item);
  });
  return { auto: auto || [], steps };
}

export function playStep(items, nodeOf) {
  let at = 0;
  let last = 0;
  const runs = [];
  items.forEach((item) => {
    if (item.start === "after") at = last;
    const offset = at + (Number(item.delay) || 0);
    const run = playEffect(nodeOf(item.el), { ...item, delay: offset });
    if (run) runs.push(run);
    last = Math.max(last, offset + (Number(item.duration) || 0.5));
  });
  return { runs, length: last * 1000 };
}
