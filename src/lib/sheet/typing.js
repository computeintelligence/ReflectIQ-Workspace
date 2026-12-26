// Help while a formula is being written: what could come next, which function
// the caret sits in, and where a clicked cell may be dropped into the text.
import { FUNCTIONS, REGISTRY } from "./functions.js";
import { mapRefs, refText, tokenize } from "./refs.js";

export const REF_COLOURS = ["#2563eb", "#dc2626", "#7c3aed", "#059669", "#d97706", "#db2777", "#0891b2"];
const openQuote = (text) => (text.match(/"/g) || []).length % 2 === 1;

export function helpAt(text, caret, names = {}) {
  if (text[0] !== "=" || caret < 1) return { options: [], call: null };
  const before = text.slice(0, caret);
  if (openQuote(before)) return { options: [], call: null };
  const word = /[A-Za-z_][\w.]*$/.exec(before)?.[0] || "";
  const upper = word.toUpperCase();
  const found = word && !/^\w*[\d]+$/.test(word) ? [
    ...FUNCTIONS.filter((item) => item.name.startsWith(upper)),
    ...Object.keys(names).filter((name) => name.toUpperCase().startsWith(upper)).map((name) => ({ name, usage: names[name], hint: "A named range in this workbook.", isName: true })),
  ].slice(0, 8) : [];
  const open = [];
  let quoted = false;
  for (let i = 1; i < before.length; i += 1) {
    const ch = before[i];
    if (ch === '"') quoted = !quoted;
    if (quoted) continue;
    if (ch === "(") open.push({ name: /([A-Za-z_][\w.]*)$/.exec(before.slice(0, i))?.[1]?.toUpperCase(), arg: 0 });
    else if (ch === ")") open.pop();
    else if (ch === "," && open.length) open[open.length - 1].arg += 1;
  }
  const inner = open.reverse().find((item) => REGISTRY[item.name]);
  return { options: found, word, start: caret - word.length, call: inner ? { ...REGISTRY[inner.name], arg: inner.arg } : null };
}

// A click on a cell adds its address only where a formula can take one.
export const canPoint = (text, caret) => text[0] === "=" && !openQuote(text.slice(0, caret)) && /[=(,+\-*/^&<>:;{]\s*$/.test(text.slice(0, caret));

// Closes brackets left open and writes names the usual way: "=sum(a1" → "=SUM(A1)".
export function finishFormula(text) {
  if (text[0] !== "=" || text.length < 2) return text;
  let body = text;
  if (openQuote(body)) body += '"';
  const plain = body.replace(/"[^"]*"/g, "");
  const missing = (plain.match(/\(/g) || []).length - (plain.match(/\)/g) || []).length;
  if (missing > 0) body += ")".repeat(missing);
  const tokens = tokenize(body.slice(1));
  if (!tokens) return body;
  let out = body;
  tokens.filter((token, i) => token.t === "word" && tokens[i + 1]?.v === "(" && REGISTRY[token.v.toUpperCase()]).forEach((token) => { out = out.slice(0, token.s + 1) + token.v.toUpperCase() + out.slice(token.e + 1); });
  return mapRefs(out, (ref) => ({ ...ref }));
}

// F4: A1 → $A$1 → A$1 → $A1 → A1.
export function cycleDollar(text, caret) {
  const tokens = text[0] === "=" ? tokenize(text.slice(1)) : null;
  const token = tokens?.find((item) => item.t === "ref" && caret - 1 >= item.s && caret - 1 <= item.e);
  if (!token) return null;
  const { ar, ac } = token.ref.a;
  const next = ar && ac ? { ar: true, ac: false } : ar ? { ar: false, ac: true } : ac ? { ar: false, ac: false } : { ar: true, ac: true };
  const word = refText({ ...token.ref, a: { ...token.ref.a, ...next }, b: { ...token.ref.b, ...next } });
  return { text: text.slice(0, token.s + 1) + word + text.slice(token.e + 1), caret: token.s + 1 + word.length };
}
export function refsIn(text) {
  const tokens = text?.[0] === "=" ? tokenize(text.slice(1)) : null;
  const seen = new Map();
  return (tokens || []).filter((token) => token.t === "ref").map(({ ref }) => { const key = refText(ref).replace(/\$/g, ""); if (!seen.has(key)) seen.set(key, REF_COLOURS[seen.size % REF_COLOURS.length]); return { ref, color: seen.get(key) }; });
}
