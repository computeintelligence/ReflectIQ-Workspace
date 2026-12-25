// The rules of a form, shared by the public page, the builder's preview and the
// server that accepts an answer. Pure functions only: no React, no icons, so the
// server can check a submission exactly the way the page did.

export const LAYOUT_TYPES = ["heading", "content", "image", "divider", "pagebreak"];
export const CHOICE_TYPES = ["radio", "selectboxes", "select", "picture", "ranking"];
export const NUMBER_TYPES = ["number", "rating", "scale", "nps", "slider", "calculated"];
export const SCORED_TYPES = ["radio", "select", "picture", "selectboxes", "yesno", "number", "textfield"];
export const OTHER = "other:";

export const isLayout = (component) => LAYOUT_TYPES.includes(component?.type);
export const optionValues = (component) => component?.data?.values || [];
export const isRequired = (component) => Boolean(component?.validate?.required);

export function componentsOf(schema) {
  return Array.isArray(schema?.components) ? schema.components : [];
}

export function isEmpty(value) {
  if (value === undefined || value === null || value === false) return true;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object") return Object.values(value).every((part) => isEmpty(part));
  return String(value).trim() === "";
}

const optionLabel = (component, value) => {
  const text = String(value);
  if (text.startsWith(OTHER)) return text.slice(OTHER.length) || "Other";
  const option = optionValues(component).find((item) => String(item.value) === text);
  return option ? option.label : text;
};

// An answer in words, the way a person reads it: the choice's label rather than
// its value, a name on one line, a grid as "row: column".
export function formatAnswer(component, value) {
  if (component?.type === "checkbox") return value === true || value === "true" ? "Yes" : value === false ? "No" : "";
  if (isEmpty(value)) return "";
  switch (component?.type) {
    case "yesno":
      return value === "yes" ? "Yes" : "No";
    case "fullname":
      return [value.first, value.last].filter(Boolean).join(" ");
    case "address":
      return ["line1", "line2", "city", "region", "postal", "country"].map((part) => value[part]).filter(Boolean).join(", ");
    case "matrix": {
      const columns = component.columns || [];
      return (component.rows || [])
        .filter((row) => value[row.value])
        .map((row) => `${row.label}: ${columns.find((column) => column.value === value[row.value])?.label || value[row.value]}`)
        .join("; ");
    }
    case "file":
      return (Array.isArray(value) ? value : [value]).map((file) => file?.name || "File").join(", ");
    case "signature":
      return "Signed";
    case "datetime":
      return String(value).replace("T", " ");
    default:
      break;
  }
  // Tick boxes from older forms arrive as { choice: true }.
  if (typeof value === "object" && !Array.isArray(value)) {
    if (!optionValues(component).length) return JSON.stringify(value);
    return Object.keys(value).filter((key) => value[key]).map((key) => optionLabel(component, key)).join(", ");
  }
  if (Array.isArray(value)) return value.map((item) => optionLabel(component, item)).join(component?.type === "ranking" ? " > " : ", ");
  return optionLabel(component, value);
}

/* ---------------------------------------------------------------- Conditions */

export const OPERATORS = [
  { id: "is", label: "is" },
  { id: "isnot", label: "is not" },
  { id: "contains", label: "contains" },
  { id: "gt", label: "is more than" },
  { id: "lt", label: "is less than" },
  { id: "answered", label: "is answered", bare: true },
  { id: "empty", label: "is empty", bare: true },
];

function ruleHolds(rule, components, answers) {
  const source = components.find((component) => component.key === rule.key);
  if (!source) return false;
  const value = answers[rule.key];
  const wanted = String(rule.value ?? "").trim().toLowerCase();
  // Compared with both the stored value and the words shown for it.
  const parts = (Array.isArray(value) ? value : [value === true ? "yes" : value])
    .flatMap((item) => [String(item ?? "").toLowerCase(), String(formatAnswer(source, item) || "").toLowerCase()]);
  switch (rule.op) {
    case "answered":
      return !isEmpty(value);
    case "empty":
      return isEmpty(value);
    case "isnot":
      return !parts.includes(wanted);
    case "contains":
      return Boolean(wanted) && parts.some((part) => part.includes(wanted));
    case "gt":
      return !isEmpty(value) && Number(value) > Number(rule.value);
    case "lt":
      return !isEmpty(value) && Number(value) < Number(rule.value);
    default:
      return parts.includes(wanted);
  }
}

function conditionMet(component, components, answers) {
  const logic = component?.logic;
  const rules = (logic?.rules || []).filter((rule) => rule.key);
  if (!rules.length) return true;
  const held = logic.match === "any"
    ? rules.some((rule) => ruleHolds(rule, components, answers))
    : rules.every((rule) => ruleHolds(rule, components, answers));
  return logic.action === "hide" ? !held : held;
}

// What the visitor can see right now. A question hidden by a condition never
// counts as an answer, so a chain of conditions settles in order; a page break
// that is hidden takes its whole page with it.
export function visibleComponents(schema, answers = {}) {
  const components = componentsOf(schema);
  const live = { ...answers };
  const shown = [];
  let pageShown = true;
  for (const component of components) {
    const met = conditionMet(component, components, live);
    if (component.type === "pagebreak") pageShown = met;
    if (met && pageShown) shown.push(component);
    else delete live[component.key];
  }
  return shown;
}

export function pagesOf(components) {
  const pages = [{ title: "", description: "", items: [] }];
  for (const component of components) {
    if (component.type === "pagebreak") pages.push({ title: component.label || "", description: component.description || "", items: [] });
    else pages[pages.length - 1].items.push(component);
  }
  return pages.filter((page, index) => page.items.length || (index > 0 && page.title));
}

/* ---------------------------------------------------------------- Checking */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^[+()\d][\d\s().-]{5,24}$/;

function isUrl(value) {
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    return url.hostname.includes(".");
  } catch {
    return false;
  }
}

const limit = (value) => (value === "" || value === undefined || value === null || Number.isNaN(Number(value)) ? null : Number(value));

export function answerError(component, value) {
  if (isLayout(component) || component.type === "hidden" || component.type === "calculated") return "";
  const rules = component.validate || {};
  if (isEmpty(value)) {
    return rules.required ? (component.type === "checkbox" ? "Tick this box to continue." : "This question is required.") : "";
  }
  if (rules.required && component.type === "matrix" && (component.rows || []).some((row) => !value[row.value])) {
    return "Choose an answer for every row.";
  }
  if (rules.required && component.type === "fullname" && (isEmpty(value.first) || isEmpty(value.last))) return "Enter a first and last name.";
  if (rules.required && component.type === "address" && (isEmpty(value.line1) || isEmpty(value.city))) return "Enter at least a street address and a city.";

  const text = String(value);
  if (component.type === "email" && !EMAIL.test(text)) return "Enter an email address like name@example.com.";
  if (component.type === "url" && !isUrl(text)) return "Enter a web address like example.com.";
  if (component.type === "phoneNumber" && !PHONE.test(text)) return "Enter a phone number, digits only or with + and spaces.";

  const min = limit(rules.min);
  const max = limit(rules.max);
  if (component.type === "number") {
    if (Number.isNaN(Number(value))) return "Enter a number.";
    if (min !== null && Number(value) < min) return `Enter ${min} or more.`;
    if (max !== null && Number(value) > max) return `Enter ${max} or less.`;
  }
  if (component.type === "day" && ((rules.minDate && text < rules.minDate) || (rules.maxDate && text > rules.maxDate))) {
    return `Choose a date ${rules.minDate ? `from ${rules.minDate}` : ""}${rules.minDate && rules.maxDate ? " " : ""}${rules.maxDate ? `up to ${rules.maxDate}` : ""}.`;
  }
  if (component.type === "textfield" || component.type === "textarea") {
    const shortest = limit(rules.minLength);
    const longest = limit(rules.maxLength);
    if (shortest !== null && text.trim().length < shortest) return `Write at least ${shortest} characters.`;
    if (longest !== null && text.length > longest) return `Keep it to ${longest} characters or fewer.`;
  }
  if (Array.isArray(value) && component.type === "selectboxes") {
    const fewest = limit(rules.minSelected);
    const most = limit(rules.maxSelected);
    if (fewest !== null && value.length < fewest) return `Choose at least ${fewest}.`;
    if (most !== null && value.length > most) return `Choose ${most} at most.`;
  }
  return "";
}

export function answersErrors(components, answers) {
  const found = {};
  for (const component of components) {
    const error = answerError(component, answers[component.key]);
    if (error) found[component.key] = error;
  }
  return found;
}

/* ------------------------------------------------------------ Calculations */

// Arithmetic over other answers: {price} * {quantity} + 5. A tiny parser rather
// than anything that evaluates code, since the formula runs on a public page.
export function calculate(formula, answers) {
  const source = String(formula || "").replace(/\{([^}]+)\}/g, (_, key) => `(${Number(answers[key.trim()]) || 0})`);
  let at = 0;
  const peek = () => {
    while (source[at] === " ") at += 1;
    return source[at];
  };
  const factor = () => {
    const mark = peek();
    if (mark === "-") {
      at += 1;
      return -factor();
    }
    if (mark === "(") {
      at += 1;
      const inner = sum();
      if (peek() !== ")") throw new Error("bracket");
      at += 1;
      return inner;
    }
    const number = /^\d+(\.\d+)?(e[+-]?\d+)?/i.exec(source.slice(at));
    if (!number) throw new Error("number");
    at += number[0].length;
    return Number(number[0]);
  };
  const product = () => {
    let left = factor();
    while (peek() === "*" || peek() === "/") {
      const sign = source[at];
      at += 1;
      const right = factor();
      left = sign === "*" ? left * right : left / right;
    }
    return left;
  };
  function sum() {
    let left = product();
    while (peek() === "+" || peek() === "-") {
      const sign = source[at];
      at += 1;
      const right = product();
      left = sign === "+" ? left + right : left - right;
    }
    return left;
  }
  try {
    const result = sum();
    if (peek() !== undefined || !Number.isFinite(result)) return null;
    return Math.round(result * 100) / 100;
  } catch {
    return null;
  }
}

// Fills in every calculated field, in order, so one may build on another.
export function withCalculations(components, answers) {
  const next = { ...answers };
  for (const component of components) {
    if (component.type !== "calculated") continue;
    const result = calculate(component.formula, next);
    if (result === null) delete next[component.key];
    else next[component.key] = result;
  }
  return next;
}

// {name} in a question or the closing message becomes what was answered.
export function pipeText(text, components, answers) {
  return String(text || "").replace(/\{([\w-]+)\}/g, (whole, key) => {
    const component = components.find((item) => item.key === key);
    return component ? formatAnswer(component, answers[key]) || "…" : whole;
  });
}

/* ------------------------------------------------------------------- Quiz */

export function scoreAnswers(components, answers) {
  let score = 0;
  let max = 0;
  for (const component of components) {
    const points = Number(component.quiz?.points) || 0;
    const answer = component.quiz?.answer;
    if (!points || isEmpty(answer)) continue;
    max += points;
    const given = answers[component.key];
    if (Array.isArray(answer)) {
      const list = Array.isArray(given) ? given : [];
      if (list.length === answer.length && answer.every((item) => list.includes(item))) score += points;
    } else if (String(given ?? "").trim().toLowerCase() === String(answer).trim().toLowerCase()) {
      score += points;
    }
  }
  return { score, max };
}

/* ----------------------------------------------------------- Open or closed */

export function formStatus(settings = {}, count = 0, now = new Date()) {
  if (settings.closed) return "closed";
  if (settings.openAt && now < new Date(settings.openAt)) return "scheduled";
  if (settings.closeAt && now > new Date(settings.closeAt)) return "ended";
  if (Number(settings.limit) > 0 && count >= Number(settings.limit)) return "full";
  return "open";
}

// What the public page may see: the right answers and the owner's own settings
// stay on the server.
export function publicSchema(schema) {
  const { notify, limit: cap, ...settings } = schema?.settings || {};
  return {
    ...schema,
    settings,
    components: componentsOf(schema).map(({ quiz, ...component }) => component),
  };
}
