import { OPERATORS, stepOf } from "@/lib/automations/catalog";

// Settings written by the AI or read from a file, reduced to what the catalogue
// knows and in the shape the editor's fields expect. Anything else is left out.
const LISTS = { rules: ["left", "op", "right"], pairs: ["name", "value"], cases: ["id", "value"] };
const MAX_ROWS = 20;

const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);

function text(value) {
  if (typeof value === "string") return value;
  return ["number", "boolean"].includes(typeof value) ? String(value) : undefined;
}

const textValues = (value) =>
  isObject(value) ? Object.fromEntries(Object.entries(value).map(([name, item]) => [name, text(item)]).filter(([, item]) => item !== undefined)) : undefined;

function cleanValue(field, value) {
  if (field.type === "webhook") return undefined;
  if (field.type === "columns") return textValues(value);
  if (field.type === "days") return Array.isArray(value) ? [...new Set(value.map(String))].filter((day) => /^[0-6]$/.test(day)).sort() : undefined;
  if (LISTS[field.type]) {
    if (!Array.isArray(value)) return undefined;
    const rows = value.filter(isObject).slice(0, MAX_ROWS).map((row) => Object.fromEntries(LISTS[field.type].map((name) => [name, text(row[name]) ?? ""])));
    if (field.type === "rules") return rows.filter((rule) => OPERATORS.some((operator) => operator.value === rule.op));
    return field.type === "cases" ? rows.map((item, index) => ({ ...item, id: item.id || `case_${index + 1}` })) : rows;
  }
  const words = text(value);
  if (field.type === "select" && !field.options.some((option) => option.value === words)) return undefined;
  return words;
}

export function cleanConfig(kind, config) {
  const clean = {};
  for (const field of stepOf(kind).fields) {
    clean[field.name] = cleanValue(field, config?.[field.name]);
    if (field.titleField) clean[field.titleField] = text(config?.[field.titleField]);
  }
  if (kind === "app.action") {
    clean.toolName = text(config?.toolName);
    clean.args = textValues(config?.args);
    if (Array.isArray(config?.required)) clean.required = config.required.filter((name) => typeof name === "string" && name);
  }
  return Object.fromEntries(Object.entries(clean).filter(([, value]) => value !== undefined));
}
