// How a value looks in its cell, and how typed text becomes a value. Formats are
// the same codes Excel uses ("#,##0.00", "yyyy-mm-dd"), so they survive a trip
// to a spreadsheet file and back.

export const REGIONS = [
  { id: "en-US", name: "United States", order: "mdy", currency: "$" },
  { id: "en-GB", name: "United Kingdom", order: "dmy", currency: "£" },
  { id: "en-NG", name: "Nigeria", order: "dmy", currency: "₦" },
  { id: "en-ZA", name: "South Africa", order: "dmy", currency: "R" },
  { id: "en-KE", name: "Kenya", order: "dmy", currency: "KSh" },
  { id: "en-GH", name: "Ghana", order: "dmy", currency: "GH₵" },
  { id: "en-IE", name: "Eurozone", order: "dmy", currency: "€" },
  { id: "en-IN", name: "India", order: "dmy", currency: "₹" },
  { id: "en-CA", name: "Canada", order: "ymd", currency: "$" },
  { id: "en-AU", name: "Australia", order: "dmy", currency: "$" },
  { id: "en-JP", name: "Japan", order: "ymd", currency: "¥" },
];
export const regionOf = (id) => REGIONS.find((item) => item.id === id) || REGIONS[0];

const symbol = (currency) => (currency === "$" ? "$" : `[$${currency}]`);
export const currencyCode = (region) => `${symbol(regionOf(region).currency)}#,##0.00`;
export const accountingCode = (region) => { const s = symbol(regionOf(region).currency); return `${s}#,##0.00_);(${s}#,##0.00);"-"_)`; };
export const dateCode = (region) => ({ mdy: "m/d/yyyy", dmy: "dd/mm/yyyy", ymd: "yyyy-mm-dd" })[regionOf(region).order];

// The formats offered by name. Older files store the name itself in a cell.
export const FORMATS = [
  { id: "general", label: "General", code: () => "General" },
  { id: "number", label: "Number", code: () => "#,##0.00" },
  { id: "currency", label: "Currency", code: currencyCode },
  { id: "accounting", label: "Accounting", code: accountingCode },
  { id: "percent", label: "Percent", code: () => "0.00%" },
  { id: "date", label: "Short date", code: dateCode },
  { id: "longdate", label: "Long date", code: () => "dddd, d mmmm yyyy" },
  { id: "time", label: "Time", code: () => "h:mm AM/PM" },
  { id: "datetime", label: "Date and time", code: (region) => `${dateCode(region)} h:mm AM/PM` },
  { id: "duration", label: "Duration", code: () => "[h]:mm:ss" },
  { id: "scientific", label: "Scientific", code: () => "0.00E+00" },
  { id: "fraction", label: "Fraction", code: () => "# ?/?" },
  { id: "text", label: "Plain text", code: () => "@" },
];
export function codeOf(format, region) {
  if (!format) return "General";
  return FORMATS.find((item) => item.id === format)?.code(region) || format;
}
export function formatName(format, region) {
  const code = codeOf(format, region);
  return FORMATS.find((item) => item.code(region) === code)?.id || "custom";
}

/* ---------- dates: days since 30 December 1899, the time of day as the fraction ---------- */

const DAY = 86400000;
const EPOCH = 25569;
export const serialOf = (year, month, day) => { const date = new Date(0); date.setUTCFullYear(year, month - 1, day); return Math.round(date.getTime() / DAY) + EPOCH; };
export function partsOf(serial) {
  const total = Math.round(serial * 86400);
  const date = new Date((total - EPOCH * 86400) * 1000);
  return { y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate(), wd: date.getUTCDay(), h: date.getUTCHours(), min: date.getUTCMinutes(), s: date.getUTCSeconds() };
}
export function nowSerial() {
  const now = new Date();
  return serialOf(now.getFullYear(), now.getMonth() + 1, now.getDate()) + (now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()) / 86400;
}
export const isoDate = (serial) => { const p = partsOf(serial); return `${String(p.y).padStart(4, "0")}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`; };

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const realDate = (y, m, d) => {
  const year = y < 100 ? y + (y < 30 ? 2000 : 1900) : y;
  if (m < 1 || m > 12 || d < 1 || d > new Date(Date.UTC(year, m, 0)).getUTCDate() || year < 1900 || year > 9999) return null;
  return serialOf(year, m, d);
};
const monthOf = (word) => (word.length < 3 ? 0 : MONTHS.findIndex((name) => name.toLowerCase().startsWith(word.toLowerCase())) + 1);

function readDate(text, order) {
  let m = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (m) return realDate(+m[1], +m[2], +m[3]);
  m = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})$/);
  if (m) return order === "mdy" ? realDate(+m[3], +m[1], +m[2]) : realDate(+m[3], +m[2], +m[1]);
  m = text.match(/^(\d{1,2})[-\s]([A-Za-z]{3,9})[-\s,]+(\d{4}|\d{2})$/);
  if (m) return realDate(+m[3], monthOf(m[2]), +m[1]);
  m = text.match(/^([A-Za-z]{3,9})\s+(\d{1,2})(?:,\s*|\s+)(\d{4})$/);
  if (m) return realDate(+m[3], monthOf(m[1]), +m[2]);
  return null;
}
function readTime(text) {
  const m = text.match(/^(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?\s*([AaPp][Mm])?$/);
  if (!m || +m[2] > 59 || +(m[3] || 0) > 59) return null;
  let hour = +m[1];
  if (m[4]) { if (hour < 1 || hour > 12) return null; hour = (hour % 12) + (/p/i.test(m[4]) ? 12 : 0); }
  if (hour > 23) return null;
  return (hour * 3600 + +m[2] * 60 + +(m[3] || 0)) / 86400;
}

const PLAIN = /^[-+]?(?:\d+|\d{1,3}(?:,\d{3})+)?(?:\.\d*)?(?:[eE][-+]?\d+)?$/;
const CURRENCIES = ["GH₵", "KSh", "$", "£", "€", "₦", "₹", "¥", "R"];

// What a person typed, as a value and the format it implies. Anything that is
// not clearly a number, a date or TRUE/FALSE stays exactly the text it was.
export function parseInput(input, region) {
  if (typeof input !== "string") return { v: input };
  const text = input.trim();
  if (!text || text[0] === "=" || text[0] === "'") return { v: input };
  if (/^(true|false)$/i.test(text)) return { v: text.toLowerCase() === "true" };
  let body = text;
  let sign = 1;
  if (/^\(.+\)$/.test(body)) { body = body.slice(1, -1).trim(); sign = -1; }
  const percent = body.endsWith("%");
  if (percent) body = body.slice(0, -1).trim();
  if (/^-/.test(body) && sign > 0) { body = body.slice(1).trim(); sign = -1; }
  const money = CURRENCIES.find((mark) => body.startsWith(mark) && /^\s*[\d.]/.test(body.slice(mark.length)));
  if (money) body = body.slice(money.length).trim();
  if (/\d/.test(body) && PLAIN.test(body) && !(sign < 0 && /^[-+]/.test(body))) {
    const value = Number(body.replace(/,/g, "")) * sign;
    if (Number.isFinite(value)) {
      if (percent) return { v: Number((value / 100).toPrecision(15)), format: /\./.test(body) ? "0.00%" : "0%" };
      if (money) return { v: value, format: `${symbol(money)}#,##0${/\./.test(body) ? ".00" : ""}` };
      if (body.includes(",")) return { v: value, format: /\./.test(body) ? "#,##0.00" : "#,##0" };
      return { v: value };
    }
  }
  const { order } = regionOf(region);
  const date = readDate(text, order);
  if (date !== null) return { v: date, format: /^\d{4}-/.test(text) ? "yyyy-mm-dd" : /[A-Za-z]/.test(text) ? "d mmm yyyy" : "date" };
  const time = readTime(text);
  if (time !== null) return { v: time, format: /[ap]m/i.test(text) ? "h:mm AM/PM" : text.split(":").length > 2 ? "h:mm:ss" : "h:mm" };
  const both = text.match(/^(.+?)[\sT]+(\d{1,2}:\d{2}.*)$/);
  if (both) {
    const day = readDate(both[1], order);
    const clock = readTime(both[2]);
    if (day !== null && clock !== null) return { v: day + clock, format: "datetime" };
  }
  return { v: input };
}

// Text used as a number inside a formula: "5", "$1,200" and "2026-01-06" count.
export function numberFrom(text, region) {
  const { v } = parseInput(String(text), region);
  return typeof v === "number" ? v : null;
}

/* ---------- drawing a value with a code ---------- */

const cache = new Map();
const COLOURS = { black: "#000000", blue: "#0000ff", cyan: "#0891b2", green: "#15803d", magenta: "#c026d3", red: "#dc2626", white: "#ffffff", yellow: "#ca8a04" };

function readSection(source) {
  const tokens = [];
  const section = { tokens, colour: null, date: false, elapsed: false, percent: 0, text: false, ampm: false };
  let i = 0;
  const lit = (v) => tokens.push({ t: "lit", v });
  while (i < source.length) {
    const ch = source[i];
    const rest = source.slice(i);
    let m;
    if (ch === '"') { const end = source.indexOf('"', i + 1); lit(source.slice(i + 1, end < 0 ? source.length : end)); i = end < 0 ? source.length : end + 1; }
    else if (ch === "\\") { lit(source[i + 1] || ""); i += 2; }
    else if (ch === "_") { lit("\u2009"); i += 2; }
    else if (ch === "*") { i += 2; }
    else if (ch === "[") {
      const end = source.indexOf("]", i);
      const inner = source.slice(i + 1, end < 0 ? source.length : end);
      if (inner[0] === "$") lit(inner.slice(1).split("-")[0]);
      else if (/^(h+|m+|s+)$/i.test(inner)) { tokens.push({ t: "elapsed", v: inner[0].toLowerCase(), n: inner.length }); section.date = true; }
      else if (COLOURS[inner.toLowerCase()]) section.colour = COLOURS[inner.toLowerCase()];
      else if ((m = inner.match(/^(<=|>=|<>|<|>|=)(-?[\d.]+)$/))) section.when = [m[1], Number(m[2])];
      i = end < 0 ? source.length : end + 1;
    } else if ((m = rest.match(/^(AM\/PM|A\/P)/i))) { tokens.push({ t: "ampm", short: m[0].length < 4 }); section.ampm = true; section.date = true; i += m[0].length; }
    else if ((m = rest.match(/^General/i))) { tokens.push({ t: "general" }); i += 7; }
    else if ((m = rest.match(/^E[+-]0+/i))) { tokens.push({ t: "exp", n: m[0].length - 2 }); section.exp = true; i += m[0].length; }
    else if ((m = rest.match(/^(y+|m+|d+|h+|s+(\.0+)?)/i))) { tokens.push({ t: "date", v: m[0][0].toLowerCase(), n: m[0].replace(/\..*/, "").length }); section.date = true; i += m[0].length; }
    else if (/[0#?]/.test(ch)) { tokens.push({ t: "digit", v: ch }); i += 1; }
    else if (ch === ".") { tokens.push({ t: "dot" }); i += 1; }
    else if (ch === ",") { tokens.push({ t: "comma" }); i += 1; }
    else if (ch === "%") { section.percent += 1; lit("%"); i += 1; }
    else if (ch === "@") { tokens.push({ t: "text" }); section.text = true; i += 1; }
    else if (ch === "/" && tokens.some((token) => token.t === "digit")) { tokens.push({ t: "slash" }); section.fraction = true; i += 1; }
    else { lit(ch); i += 1; }
  }
  // "m" beside hours or seconds means minutes.
  const dates = tokens.filter((token) => token.t === "date" || token.t === "elapsed");
  dates.forEach((token, index) => {
    if (token.t === "date" && token.v === "m" && token.n < 3 && (dates[index - 1]?.v === "h" || dates[index + 1]?.v === "s")) token.v = "min";
  });
  return section;
}

function compile(code) {
  let found = cache.get(code);
  if (!found) {
    const parts = [];
    let part = "";
    let quoted = false;
    for (let i = 0; i < code.length; i += 1) {
      const ch = code[i];
      if (ch === "\\" && !quoted) { part += ch + (code[i + 1] || ""); i += 1; continue; }
      if (ch === '"') quoted = !quoted;
      if (ch === ";" && !quoted) { parts.push(part); part = ""; } else part += ch;
    }
    parts.push(part);
    found = parts.map(readSection);
    if (cache.size > 500) cache.clear();
    cache.set(code, found);
  }
  return found;
}

export const isDateCode = (code) => compile(code)[0].date;

export function general(value) {
  if (!Number.isFinite(value)) return String(value);
  const size = Math.abs(value);
  if (size && (size >= 1e15 || size < 1e-9)) return value.toExponential(5).replace(/\.?0+e/, "e").replace("e", "E");
  if (Number.isInteger(value)) return String(value);
  return String(Number(value.toPrecision(size >= 1e10 ? 15 : 10)));
}

const pad = (value, n) => String(value).padStart(n, "0");
function drawDate(section, value) {
  if (value < 0) return "########";
  const p = partsOf(value);
  const total = Math.round(value * 86400);
  return section.tokens.map((token) => {
    if (token.t === "lit") return token.v;
    if (token.t === "comma") return ",";
    if (token.t === "dot") return ".";
    if (token.t === "slash") return "/";
    if (token.t === "ampm") return token.short ? (p.h < 12 ? "A" : "P") : p.h < 12 ? "AM" : "PM";
    if (token.t === "elapsed") return pad(Math.floor(total / { h: 3600, m: 60, s: 1 }[token.v]), token.n);
    if (token.t !== "date") return "";
    const { v, n } = token;
    if (v === "y") return n > 2 ? pad(p.y, 4) : pad(p.y % 100, 2);
    if (v === "m") return n === 5 ? MONTHS[p.m - 1][0] : n === 4 ? MONTHS[p.m - 1] : n === 3 ? MONTHS[p.m - 1].slice(0, 3) : pad(p.m, n);
    if (v === "d") return n >= 4 ? DAYS[p.wd] : n === 3 ? DAYS[p.wd].slice(0, 3) : pad(p.d, n);
    if (v === "h") return pad(section.ampm ? p.h % 12 || 12 : p.h, n);
    if (v === "min") return pad(p.min, n);
    return pad(p.s, n);
  }).join("");
}

// Rounds half away from zero, and never lets binary fractions leak into view.
export function roundTo(value, digits) {
  if (!Number.isFinite(value) || Math.abs(value) >= 1e21) return value;
  const size = Math.abs(value);
  const [base, exp = "0"] = String(size).split("e");
  const shifted = Math.round(Number(`${base}e${Number(exp) + digits}`));
  const [b2, e2 = "0"] = String(shifted).split("e");
  return Math.sign(value) * Number(`${b2}e${Number(e2) - digits}`);
}

function fraction(value, most) {
  let best = [0, 1];
  let gap = Infinity;
  for (let d = 1; d <= most; d += 1) {
    const n = Math.round(value * d);
    const off = Math.abs(value - n / d);
    if (off < gap - 1e-12) { gap = off; best = [n, d]; }
  }
  return best;
}

function drawNumber(section, input) {
  const { tokens } = section;
  if (tokens.some((token) => token.t === "general")) return tokens.map((token) => (token.t === "general" ? general(input) : token.v || "")).join("");
  let value = input * 100 ** section.percent;
  if (section.fraction) {
    const slash = tokens.findIndex((token) => token.t === "slash");
    const digits = tokens.slice(slash + 1).filter((token) => token.t === "digit").length;
    const whole = Math.floor(value + 1e-12);
    const [n, d] = fraction(value - whole, 10 ** digits - 1);
    if (!n) return String(whole);
    return n === d ? String(whole + 1) : `${whole ? `${whole} ` : ""}${n}/${d}`;
  }
  const dot = tokens.findIndex((token) => token.t === "dot");
  const lastDigit = tokens.reduce((last, token, i) => (token.t === "digit" ? i : last), -1);
  if (lastDigit < 0) return tokens.map((token) => token.v || (token.t === "comma" ? "," : token.t === "dot" ? "." : "")).join("");
  const intEnd = dot >= 0 ? dot : lastDigit + 1;
  const decimals = dot < 0 ? 0 : tokens.slice(dot).filter((token) => token.t === "digit").length;
  const needed = dot < 0 ? 0 : tokens.slice(dot).filter((token) => token.t === "digit" && token.v === "0").length;
  const firstDigit = tokens.findIndex((token) => token.t === "digit");
  let commas = 0;
  let scale = 0;
  tokens.forEach((token, i) => {
    if (token.t !== "comma") return;
    if (i > firstDigit && tokens.slice(i + 1, intEnd).some((next) => next.t === "digit")) commas += 1;
    else if (i > lastDigit || (dot >= 0 && i === dot - 1)) scale += 1;
  });
  value /= 1000 ** scale;
  let exponent = "";
  if (section.exp) {
    const power = value ? Math.floor(Math.log10(value)) : 0;
    let mantissa = roundTo(value / 10 ** power, decimals);
    let shown = power;
    if (mantissa >= 10) { mantissa /= 10; shown += 1; }
    value = mantissa;
    exponent = `E${shown < 0 ? "-" : "+"}${pad(Math.abs(shown), tokens.find((token) => token.t === "exp").n)}`;
  }
  const fixed = roundTo(value, decimals).toFixed(Math.min(decimals, 30));
  let [whole, part = ""] = fixed.split(".");
  while (part.length > needed && part.endsWith("0")) part = part.slice(0, -1);
  if (whole === "0" && !tokens.slice(0, intEnd).some((token) => token.t === "digit" && token.v === "0")) whole = "";

  const intSlots = tokens.slice(0, intEnd).filter((token) => token.t === "digit");
  const least = intSlots.filter((token) => token.v === "0").length;
  whole = whole.padStart(least, "0");
  if (commas) whole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  // Digits are dealt from the right, so "000-0000" keeps its dash in place.
  const split = intSlots.length > 1 && !commas && tokens.slice(firstDigit, intEnd).some((token) => token.t === "lit");
  let out = "";
  let given = false;
  if (split) {
    let left = whole;
    const slots = tokens.slice(0, intEnd);
    let remaining = intSlots.length;
    for (let i = slots.length - 1; i >= 0; i -= 1) {
      const token = slots[i];
      if (token.t === "digit") { remaining -= 1; const take = remaining === 0 ? left : left.slice(-1); left = left.slice(0, left.length - take.length); out = take + out; }
      else if (token.t === "lit") out = token.v + out;
    }
  } else {
    tokens.slice(0, intEnd).forEach((token) => {
      if (token.t === "digit" && !given) { out += whole; given = true; } else if (token.t === "lit") out += token.v;
    });
  }
  let drewPart = false;
  tokens.slice(intEnd).forEach((token) => {
    if (token.t === "dot" && !drewPart) { out += part || needed ? `.${part}` : ""; drewPart = true; }
    else if (token.t === "exp") out += exponent;
    else if (token.t === "lit") out += token.v;
  });
  return out;
}

const passes = (value, [op, n]) => ({ "<": value < n, ">": value > n, "<=": value <= n, ">=": value >= n, "=": value === n, "<>": value !== n })[op];

export function formatValue(value, format, region) {
  if (value === null || value === undefined || value === "") return { text: "" };
  if (typeof value === "boolean") return { text: value ? "TRUE" : "FALSE" };
  if (typeof value === "object") return { text: value.code || String(value) };
  const code = codeOf(format, region);
  if (typeof value === "string") {
    if (!code.includes("@")) return { text: value };
    const sections = compile(code);
    const section = sections[3] || sections.find((item) => item.text);
    return { text: section ? section.tokens.map((token) => (token.t === "text" ? value : token.v || "")).join("") : value, colour: section?.colour };
  }
  if (code === "General" || code === "@") return { text: general(value) };
  const sections = compile(code);
  let section = sections[0];
  let shown = value;
  if (sections.some((item) => item.when)) {
    section = sections.find((item) => (item.when ? passes(value, item.when) : true)) || sections[0];
    if (value < 0 && !section.when) shown = value;
  } else if (value < 0 && sections.length > 1) { section = sections[1]; shown = -value; }
  else if (value === 0 && sections.length > 2) section = sections[2];
  if (section.date) return { text: drawDate(section, shown), colour: section.colour };
  const text = shown < 0 ? drawNumber(section, -shown) : drawNumber(section, shown);
  const minus = shown < 0 && /[1-9]/.test(text) ? "-" : "";
  return { text: minus + text, colour: section.colour };
}

// One more, or one fewer, decimal place on whatever format a cell already has.
export function changeDecimals(format, by, sample, region) {
  let code = codeOf(format, region);
  if (code === "General") {
    const places = typeof sample === "number" ? (general(sample).split(".")[1] || "").length : 0;
    code = places ? `0.${"0".repeat(places)}` : "0";
  }
  if (isDateCode(code)) return format;
  return code.split(";").map((section) => {
    const m = section.match(/([0#?])(\.([0#?]+))?(?=[^0#?.,]*$|[^0#?.]*$)/);
    if (!m) return section;
    const digits = (m[3] || "").length + by;
    if (digits < 0 || digits > 15) return section;
    const start = m.index + 1;
    const end = m.index + m[0].length;
    return section.slice(0, start) + (digits ? `.${"0".repeat(digits)}` : "") + section.slice(end);
  }).join(";");
}
