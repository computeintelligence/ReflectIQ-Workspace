// A form's answers under readable names: {{trigger.answers.full_name}} rather
// than the builder's internal field keys. Used by the editor and the engine.
import { formatAnswer, isEmpty, isLayout } from "@/lib/forms/form-logic";

const slug = (text) =>
  String(text || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);

export function formFields(snapshot) {
  const used = new Set();
  return (snapshot?.components || [])
    .filter((component) => component?.key && !isLayout(component))
    .map((component, index) => {
      const label = String(component.label || "").trim() || `Question ${index + 1}`;
      const base = slug(label) || `question_${index + 1}`;
      let key = base;
      for (let copy = 2; used.has(key); copy += 1) key = `${base}_${copy}`;
      used.add(key);
      return { key, label, source: component.key, component, options: component.data?.values || component.values || [] };
    });
}

export function readAnswers(snapshot, data) {
  const answers = {};
  const text = [];
  for (const field of formFields(snapshot)) {
    const raw = data?.[field.source];
    const words = formatAnswer(field.component, raw);
    // Several choices stay a list, so a later step can loop over them; plain
    // values keep their type; names, addresses, grids and files read as text.
    if (Array.isArray(raw) && field.options.length) answers[field.key] = raw.map((item) => formatAnswer(field.component, item));
    else if (typeof raw === "number" || typeof raw === "boolean") answers[field.key] = raw;
    else answers[field.key] = isEmpty(raw) ? "" : words;
    text.push(`${field.label}: ${words || "-"}`);
  }
  return { answers, summary: text.join("\n") };
}

export function sheetColumns(snapshot) {
  const sheet = snapshot?.sheets?.[snapshot.active || 0] || snapshot?.sheets?.[0];
  return Object.entries(sheet?.cells || {})
    .map(([ref, cell]) => ({ match: /^([A-Z]+)1$/.exec(ref), name: String(cell?.v ?? "").trim() }))
    .filter((entry) => entry.match && entry.name)
    .map((entry) => ({ column: entry.match[1], name: entry.name }))
    .sort((a, b) => a.column.length - b.column.length || a.column.localeCompare(b.column));
}
