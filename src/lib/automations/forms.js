// A form's answers under readable names: {{trigger.answers.full_name}} rather
// than the builder's internal field keys. Used by the editor and the engine.
const slug = (text) =>
  String(text || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);

export function formFields(snapshot) {
  const used = new Set();
  return (snapshot?.components || [])
    .filter((component) => component?.key)
    .map((component, index) => {
      const label = String(component.label || "").trim() || `Question ${index + 1}`;
      const base = slug(label) || `question_${index + 1}`;
      let key = base;
      for (let copy = 2; used.has(key); copy += 1) key = `${base}_${copy}`;
      used.add(key);
      return { key, label, source: component.key, options: component.data?.values || component.values || [] };
    });
}

export function readAnswers(snapshot, data) {
  const answers = {};
  const text = [];
  for (const field of formFields(snapshot)) {
    const label = (value) => field.options.find((option) => option.value === value)?.label ?? value;
    let value = data?.[field.source];
    // Tick boxes arrive as { choice: true }; the ticked ones are the answer.
    if (field.options.length && value && typeof value === "object" && !Array.isArray(value)) {
      value = Object.keys(value).filter((key) => value[key]);
    }
    value = Array.isArray(value) ? value.map(label) : label(value ?? "");
    answers[field.key] = value;
    const shown = Array.isArray(value) ? value.join(", ") : typeof value === "object" ? JSON.stringify(value) : String(value);
    text.push(`${field.label}: ${shown || "-"}`);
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
