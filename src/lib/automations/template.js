// {{step.value}} references: the way a step uses what earlier steps produced.
const TOKEN = /\{\{\s*([^{}]+?)\s*\}\}/g;
const ONLY_TOKEN = /^\s*\{\{\s*([^{}]+?)\s*\}\}\s*$/;

const segments = (path) => String(path).replace(/\[(\d+)\]/g, ".$1").split(".").map((part) => part.trim());

// Own properties only, so a reference can never reach into JavaScript itself.
export function readPath(scope, path) {
  let value = scope;
  for (const key of segments(path)) {
    if (value === null || typeof value !== "object" || !Object.hasOwn(value, key)) return undefined;
    value = value[key];
  }
  return value;
}

export function asText(value) {
  if (value === undefined || value === null) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value) && value.every((item) => item === null || typeof item !== "object")) return value.join(", ");
  return typeof value === "object" ? JSON.stringify(value, null, 2) : String(value);
}

export const renderText = (template, scope) =>
  String(template ?? "").replace(TOKEN, (_, path) => asText(readPath(scope, path)));

// A field holding one reference and nothing else keeps the value's own type, so
// a list stays a list and a number stays a number.
export function renderValue(template, scope) {
  if (typeof template !== "string") return template;
  const only = ONLY_TOKEN.exec(template);
  return only ? readPath(scope, only[1]) : renderText(template, scope);
}

// References inside a JSON document are written as JSON, so a quote or a line
// break in somebody's answer can't break it or add fields to it.
export function renderJson(template, scope) {
  const fill = (value) => {
    if (typeof value === "string") return renderValue(value, scope) ?? "";
    if (Array.isArray(value)) return value.map(fill);
    if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, fill(child)]));
    return value;
  };
  return fill(JSON.parse(quoteBareTokens(template)));
}

// { "total": {{sheet.total}} } is what people write; the bare reference is quoted
// so the document parses, and renderValue then restores the value's own type.
function quoteBareTokens(template) {
  let inString = false;
  let out = "";
  for (let index = 0; index < template.length; index += 1) {
    const char = template[index];
    if (char === "\\" && inString) {
      out += char + (template[index + 1] ?? "");
      index += 1;
      continue;
    }
    if (char === '"') inString = !inString;
    if (!inString && template.startsWith("{{", index)) {
      const end = template.indexOf("}}", index);
      if (end > 0) {
        out += `"${template.slice(index, end + 2)}"`;
        index = end + 1;
        continue;
      }
    }
    out += char;
  }
  return out;
}

// The step names a set of settings refers to.
export function referencedSteps(config) {
  const found = new Set();
  for (const match of JSON.stringify(config ?? {}).matchAll(TOKEN)) found.add(segments(match[1])[0]);
  return [...found];
}

export function renameReference(config, from, to) {
  const pattern = new RegExp(`(\\{\\{\\s*)${from}(?=[.\\[\\s}])`, "g");
  return JSON.parse(JSON.stringify(config ?? {}).replace(pattern, `$1${to}`));
}
