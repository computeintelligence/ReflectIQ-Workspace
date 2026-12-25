import {
  AlignLeft,
  CalendarDays,
  CheckSquare,
  CircleDot,
  Hash,
  ListFilter,
  Mail,
  Type,
} from "lucide-react";

// What a form is made of. The schema keeps the shape Form.io defined — one
// component per field, its choices under `data.values` — so every form already
// saved in the workspace opens in the new builder unchanged.
export const QUESTION_TYPES = [
  { id: "textfield", label: "Short answer", icon: Type, hint: "One line of text" },
  { id: "textarea", label: "Paragraph", icon: AlignLeft, hint: "A longer answer" },
  { id: "radio", label: "Multiple choice", icon: CircleDot, hint: "Pick one" },
  { id: "selectboxes", label: "Checkboxes", icon: CheckSquare, hint: "Pick any" },
  { id: "select", label: "Dropdown", icon: ListFilter, hint: "Pick from a list" },
  { id: "day", label: "Date", icon: CalendarDays, hint: "A calendar day" },
  { id: "number", label: "Number", icon: Hash, hint: "Digits only" },
  { id: "email", label: "Email", icon: Mail, hint: "Checked for a valid address" },
];

export const CHOICE_TYPES = ["radio", "selectboxes", "select"];

// The accent a form wears when it is shared. Stored on the schema, so the public
// page and the builder always show the same colour.
export const ACCENTS = [
  { id: "violet", label: "Violet", value: "#6D4AFF", soft: "#F1ECFF" },
  { id: "ocean", label: "Ocean", value: "#2563EB", soft: "#E8F0FE" },
  { id: "emerald", label: "Emerald", value: "#0F9D75", soft: "#E4F7F0" },
  { id: "amber", label: "Amber", value: "#C2740A", soft: "#FDF3E2" },
  { id: "rose", label: "Rose", value: "#D6426B", soft: "#FDEAF0" },
  { id: "slate", label: "Slate", value: "#3F4759", soft: "#EDEFF4" },
];

export function accentOf(schema) {
  const id = schema?.settings?.accent;
  return ACCENTS.find((accent) => accent.id === id) || ACCENTS[0];
}

export function typeOf(component) {
  return QUESTION_TYPES.find((type) => type.id === component?.type) || QUESTION_TYPES[0];
}

export function optionValues(component) {
  return component?.data?.values || [];
}

export function isRequired(component) {
  return Boolean(component?.validate?.required);
}

// The saved schema, always with a component list to work on.
export function schemaOf(snapshot) {
  const components = Array.isArray(snapshot?.components) ? snapshot.components : [];
  return { display: "form", ...(snapshot || {}), components };
}

function nextKey(components) {
  const taken = new Set(components.map((component) => component.key));
  let index = components.length + 1;
  while (taken.has(`question${index}`)) index += 1;
  return `question${index}`;
}

// A new field, with the choices a pick-one question needs to be answerable.
export function blankQuestion(type, components = []) {
  const key = nextKey(components);
  const number = key.replace("question", "");
  const component = {
    type,
    key,
    label: `Question ${number}`,
    input: true,
  };
  if (CHOICE_TYPES.includes(type)) {
    component.dataSrc = "values";
    component.data = {
      values: [
        { label: "Option 1", value: "option1" },
        { label: "Option 2", value: "option2" },
      ],
    };
  }
  return component;
}

export function addQuestion(schema, type) {
  const base = schemaOf(schema);
  return { ...base, components: [...base.components, blankQuestion(type, base.components)] };
}

export function updateQuestion(schema, index, patch) {
  const base = schemaOf(schema);
  return {
    ...base,
    components: base.components.map((component, at) => (at === index ? { ...component, ...patch } : component)),
  };
}

export function removeQuestion(schema, index) {
  const base = schemaOf(schema);
  return { ...base, components: base.components.filter((_, at) => at !== index) };
}

export function duplicateQuestion(schema, index) {
  const base = schemaOf(schema);
  const source = base.components[index];
  if (!source) return base;
  const key = nextKey(base.components);
  const copy = {
    ...source,
    key,
    label: `${source.label || "Question"} (copy)`,
    data: source.data ? { ...source.data, values: [...(source.data.values || [])] } : source.data,
  };
  const components = [...base.components];
  components.splice(index + 1, 0, copy);
  return { ...base, components };
}

export function moveQuestion(schema, from, to) {
  const base = schemaOf(schema);
  if (to < 0 || to >= base.components.length || from === to) return base;
  const components = [...base.components];
  const [moved] = components.splice(from, 1);
  components.splice(to, 0, moved);
  return { ...base, components };
}

export function setOptions(component, values) {
  return {
    ...component,
    dataSrc: "values",
    data: { ...(component.data || {}), values },
  };
}

// What a field asks for, in the words the answers page and the summary use.
export function fieldLabel(component, index) {
  return String(component?.label || "").trim() || `Question ${index + 1}`;
}
