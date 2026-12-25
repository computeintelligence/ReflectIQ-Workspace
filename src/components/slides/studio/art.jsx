// Small drawings for the ribbon: one per slide transition, in the design's two blues.
const B = "#5b8ce6";
const L = "#b3c8f2";
const D = "#2e2e2e";
const frame = <rect x="1.5" y="3.5" width="21" height="17" rx="1.5" fill="#fff" stroke={D} />;
const r = (x, y, w, h, f = B) => <rect key={`${x}-${y}-${w}`} x={x} y={y} width={w} height={h} fill={f} />;
const p = (d, f = B, s = D) => <path key={d} d={d} fill={f} stroke={s} strokeLinejoin="round" />;
const arrow = (d) => <path d={d} fill="none" stroke={D} strokeWidth="1.3" />;

const ART = {
  none: <rect x="1.5" y="3.5" width="21" height="17" rx="1.5" fill={L} stroke={D} />,
  morph: <>{frame}<circle cx="9" cy="12" r="4.5" fill={L} stroke={D} />{p("M12 8h8v8h-8z")}</>,
  fade: <>{p("M2 4h13v10H2z", L)}{p("M9 10h13v10H9z")}</>,
  push: <>{frame}{r(2, 4, 20, 7)}{arrow("M12 18v-8m-3 3l3-3l3 3")}</>,
  wipe: <>{frame}{r(2, 4, 7, 16)}{r(9, 4, 6, 16, L)}</>,
  split: <>{frame}{r(9, 4, 6, 16)}{r(5, 4, 4, 16, L)}{r(15, 4, 4, 16, L)}</>,
  cut: <>{p("M2 4h13v10H2z")}{p("M9 10h13v10H9z", L)}</>,
  randomBars: <>{frame}{[4, 7, 11, 13, 17, 20].map((x, i) => r(x, 4, i % 2 ? 1 : 2, 16))}</>,
  shape: <>{frame}<circle cx="12" cy="12" r="5.5" fill={B} /></>,
  uncover: <>{frame}{r(15, 4, 7, 16)}{arrow("M13 12H5m3-3l-3 3l3 3")}</>,
  cover: <>{frame}{r(10, 4, 12, 16)}{arrow("M19 12h-7m3-3l-3 3l3 3")}</>,
  dissolve: <>{frame}{[[3, 5], [9, 5], [16, 7], [5, 11], [12, 11], [18, 13], [3, 16], [9, 16], [15, 17]].map(([x, y]) => r(x, y, 4, 3))}</>,
  checker: <>{frame}{[[2, 4], [12, 4], [7, 9.3], [17, 9.3], [2, 14.6], [12, 14.6]].map(([x, y]) => r(x, y, 5, 5.3))}</>,
  blinds: <>{frame}{[2, 7, 12, 17].map((x) => p(`M${x} 4l5 8l-5 8z`, B, B))}</>,
  clock: <>{frame}{r(2, 4, 20, 16)}{p("M12 12V4h10v8z", L, L)}</>,
  ripple: <>{frame}{[2.5, 5, 7.5].map((q) => <circle key={q} cx="12" cy="12" r={q} fill="none" stroke={B} strokeWidth="1.2" />)}</>,
  honeycomb: <>{frame}{[[7, 9], [13, 8], [10, 14], [17, 13], [5, 16]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.4" fill={B} />)}</>,
  vortex: <>{frame}{[[4, 6], [10, 7], [16, 6], [6, 11], [13, 12], [18, 11], [4, 16], [11, 17], [17, 16]].map(([x, y]) => r(x, y, 3, 1.6))}</>,
  switch: <>{p("M2 5l8 4v6l-8 4z", L)}{p("M22 4L11 9v6l11 5z")}</>,
  flip: <>{p("M2 9l7-4v14l-7-4z", L)}{arrow("M12 2v20")}{p("M22 9l-7-4v14l7-4z")}</>,
  gallery: <>{p("M2 12l9-2v8l-9 2z", L)}{p("M8 6l14-2v11L8 17z")}</>,
  cube: <>{p("M12 2l9 4v12l-9 4z")}{p("M12 2L3 6v12l9 4z", L)}</>,
  doors: <>{p("M2 4l5 3v10l-5 3z")}{p("M22 4l-5 3v10l5 3z")}{p("M9 8h6v8H9z", L)}</>,
  box: <>{p("M2 4l9 5v6l-9 5z")}{p("M22 4l-9 5v6l9 5z", L)}</>,
  comb: <>{frame}{[4, 9.3, 14.6].map((y, i) => r(i % 2 ? 9 : 2, y, 13, 3.4))}</>,
  zoom: <>{frame}{r(8, 9, 8, 6)}{arrow("M5 9V7h3m8 0h3v2m0 6v2h-3m-8 0H5v-2")}</>,
  random: <><rect x="1.5" y="3.5" width="21" height="17" rx="1.5" fill={L} stroke={D} /><text x="12" y="16.5" fontSize="12" textAnchor="middle" fill={D}>?</text></>,
  ferris: <>{frame}{p("M3 9c5 3 10 1 11-5H3z", B, B)}{p("M9 20c1-5 7-8 13-6v6z", B, B)}</>,
  rotate: <>{p("M11 3L3 8v8l8 5z", L)}{p("M13 3l8 5v8l-8 5z")}</>,
  window: <>{p("M2 4l5 3v10l-5 3z", L)}{p("M22 4l-5 3v10l5 3z", L)}{p("M8 8h8v8H8z")}</>,
  orbit: <>{frame}{p("M6 6l14 2v8L6 18z", B, B)}</>,
};

export function TransitionArt({ id, size = 24 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">{ART[id] || ART.none}</svg>;
}

const STAR = { in: "#3a9d5d", emph: "#e0a100", out: "#d64545" };
export function EffectArt({ kind }) {
  return <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1l6.6.9l-4.8 4.6l1.2 6.6L12 17.5l-5.9 3.2l1.2-6.6L2.5 9.5l6.6-.9z" fill={STAR[kind] || "#e6e6e6"} fillOpacity=".25" stroke={STAR[kind] || "#777"} strokeWidth="1.3" strokeLinejoin="round" /></svg>;
}

// The Insert and AI commands whose symbols carry the design's blue accent.
const PICTURES = {
  textBox: <><rect x="4" y="3" width="16" height="16" /><path d="M8 7.5h8M12 7.5v8" stroke="#3e6fce" strokeWidth="1.8" /><path d="M2.5 1.5h3v3h-3zM18.5 1.5h3v3h-3zM2.5 17.5h3v3h-3zM18.5 17.5h3v3h-3z" fill="#fff" /></>,
  textArt: <><path d="M6 15L12 2l6 13M8.3 10.5h7.4" /><path d="M4 19.5h16" stroke="#3e6fce" strokeWidth="2.2" /></>,
  headerFooter: <><rect x="4" y="2" width="16" height="18" /><path d="M6.5 5h11M6.5 17h11" stroke="#3e6fce" strokeWidth="2.4" /></>,
  slideNumber: <><path d="M5 2h9l5 5v13H5zM14 2v5h5" /><path d="M10.5 9.5l-1 8M14.5 9.5l-1 8M8 12h8M7.6 15h8" stroke="#3e6fce" /></>,
  smartArt: <><path d="M2.5 4h9l4 4l-4 4h-9l3-4z" /><path d="M11 13h10v7H11z" fill="#fff" /><path d="M13.5 15.5h5M13.5 17.7h5" stroke="#3e6fce" /></>,
  chat: <><path d="M14 4H3v13h3.5v4L11 17h10v-6" /><path d="M18.5 1.5l1.2 3.3L23 6l-3.300 1.200L18.500 10.500L17.300 7.200L14 6l3.300-1.200z" /></>,
};
export const Picture = ({ id }) => <svg width="24" height="22" viewBox="0 0 24 22" fill="none" stroke="#333" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">{PICTURES[id]}</svg>;
