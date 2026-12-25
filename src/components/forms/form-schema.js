import {
  AlignLeft, ArrowDownUp, Calculator, CalendarClock, CalendarDays, CheckSquare, CircleDot, Clock, EyeOff, FileUp, Gauge,
  Grid3x3, Hash, Heading, Image, Images, Link, ListFilter, Mail, MapPin, Minus, Pilcrow, Phone, ShieldCheck, SlidersHorizontal,
  SplitSquareVertical, Star, ThumbsUp, Type, User, PenLine,
} from "lucide-react";
import { CHOICE_TYPES, isLayout, isRequired, optionValues } from "@/lib/forms/form-logic";

export { CHOICE_TYPES, isLayout, isRequired, optionValues };

// What a form is made of. The schema keeps the shape Form.io defined, one
// component per field with its choices under `data.values`, so every form
// already saved in the workspace opens in the builder unchanged.
export const QUESTION_GROUPS = [
  { id: "text", label: "Text", tone: "#6D4AFF" },
  { id: "contact", label: "Contact details", tone: "#2563EB" },
  { id: "choice", label: "Choices", tone: "#0F9D75" },
  { id: "rating", label: "Ratings & scales", tone: "#C2740A" },
  { id: "date", label: "Date & time", tone: "#0891B2" },
  { id: "advanced", label: "Files & advanced", tone: "#D6426B" },
  { id: "layout", label: "Layout", tone: "#3F4759" },
];

export const QUESTION_TYPES = [
  { id: "textfield", group: "text", label: "Short answer", icon: Type, hint: "One line of text" },
  { id: "textarea", group: "text", label: "Paragraph", icon: AlignLeft, hint: "A longer answer" },
  { id: "number", group: "text", label: "Number", icon: Hash, hint: "Digits only" },
  { id: "url", group: "text", label: "Website", icon: Link, hint: "A web address" },
  { id: "fullname", group: "contact", label: "Full name", icon: User, hint: "First and last name" },
  { id: "email", group: "contact", label: "Email", icon: Mail, hint: "Checked for a valid address" },
  { id: "phoneNumber", group: "contact", label: "Phone", icon: Phone, hint: "Checked for a valid number" },
  { id: "address", group: "contact", label: "Address", icon: MapPin, hint: "Street, city, country" },
  { id: "radio", group: "choice", label: "Multiple choice", icon: CircleDot, hint: "Pick one" },
  { id: "selectboxes", group: "choice", label: "Checkboxes", icon: CheckSquare, hint: "Pick any" },
  { id: "select", group: "choice", label: "Dropdown", icon: ListFilter, hint: "Pick from a list" },
  { id: "picture", group: "choice", label: "Picture choice", icon: Images, hint: "Pick an image" },
  { id: "yesno", group: "choice", label: "Yes / No", icon: ThumbsUp, hint: "A quick decision" },
  { id: "ranking", group: "choice", label: "Ranking", icon: ArrowDownUp, hint: "Put options in order" },
  { id: "matrix", group: "choice", label: "Grid", icon: Grid3x3, hint: "Rows rated on one scale" },
  { id: "rating", group: "rating", label: "Star rating", icon: Star, hint: "One to five stars" },
  { id: "scale", group: "rating", label: "Opinion scale", icon: SlidersHorizontal, hint: "A labelled number scale" },
  { id: "nps", group: "rating", label: "Net Promoter Score", icon: Gauge, hint: "0 to 10, would recommend" },
  { id: "slider", group: "rating", label: "Slider", icon: SlidersHorizontal, hint: "Drag to a value" },
  { id: "day", group: "date", label: "Date", icon: CalendarDays, hint: "A calendar day" },
  { id: "time", group: "date", label: "Time", icon: Clock, hint: "A time of day" },
  { id: "datetime", group: "date", label: "Date & time", icon: CalendarClock, hint: "Both together" },
  { id: "file", group: "advanced", label: "File upload", icon: FileUp, hint: "Files stored privately" },
  { id: "signature", group: "advanced", label: "Signature", icon: PenLine, hint: "Drawn on the page" },
  { id: "checkbox", group: "advanced", label: "Consent", icon: ShieldCheck, hint: "A single tick box" },
  { id: "calculated", group: "advanced", label: "Calculation", icon: Calculator, hint: "Worked out from answers" },
  { id: "hidden", group: "advanced", label: "Hidden field", icon: EyeOff, hint: "Filled from the link" },
  { id: "heading", group: "layout", label: "Heading", icon: Heading, hint: "Starts a section" },
  { id: "content", group: "layout", label: "Text block", icon: Pilcrow, hint: "Instructions or notes" },
  { id: "image", group: "layout", label: "Image", icon: Image, hint: "A picture in the form" },
  { id: "divider", group: "layout", label: "Divider", icon: Minus, hint: "A line between questions" },
  { id: "pagebreak", group: "layout", label: "Page break", icon: SplitSquareVertical, hint: "Starts a new page" },
];

// The accent a form wears when it is shared. Stored on the schema, so the public
// page and the builder always show the same colour.
export const ACCENTS = [
  { id: "violet", label: "Violet", value: "#6D4AFF", soft: "#F1ECFF" },
  { id: "ocean", label: "Ocean", value: "#2563EB", soft: "#E8F0FE" },
  { id: "emerald", label: "Emerald", value: "#0F7D5E", soft: "#E4F7F0" },
  { id: "amber", label: "Amber", value: "#A85F05", soft: "#FDF3E2" },
  { id: "rose", label: "Rose", value: "#C9315B", soft: "#FDEAF0" },
  { id: "slate", label: "Slate", value: "#3F4759", soft: "#EDEFF4" },
];

export const FONTS = [
  { id: "inter", label: "Inter", css: '"Inter", sans-serif' },
  { id: "outfit", label: "Outfit", css: '"Outfit", sans-serif' },
  { id: "poppins", label: "Poppins", css: '"Poppins", sans-serif' },
  { id: "nunito", label: "Nunito", css: '"Nunito", sans-serif' },
  { id: "lora", label: "Lora", css: '"Lora", serif' },
  { id: "playfair", label: "Playfair Display", css: '"Playfair Display", serif' },
  { id: "mono", label: "JetBrains Mono", css: '"JetBrains Mono", monospace' },
];

export const BACKDROPS = [
  { id: "plain", label: "Plain", css: "#F7F7FC" },
  { id: "white", label: "White", css: "#FFFFFF" },
  { id: "tint", label: "Tint", css: "" },
  { id: "dawn", label: "Dawn", css: "linear-gradient(160deg,#EEF2FF 0%,#FDF2F8 100%)" },
  { id: "sea", label: "Sea", css: "linear-gradient(160deg,#E0F2FE 0%,#ECFDF5 100%)" },
  { id: "sand", label: "Sand", css: "linear-gradient(160deg,#FEF9EF 0%,#FDEBDD 100%)" },
  { id: "night", label: "Night", css: "linear-gradient(160deg,#111936 0%,#2B1F5C 100%)", dark: true },
];

export function accentOf(schema) {
  const settings = schema?.settings || {};
  if (settings.accent === "custom" && /^#[0-9a-f]{6}$/i.test(settings.customAccent || "")) {
    return { id: "custom", label: "Custom", value: settings.customAccent, soft: `${settings.customAccent}1A` };
  }
  return ACCENTS.find((accent) => accent.id === settings.accent) || ACCENTS[0];
}

export function lookOf(schema) {
  const settings = schema?.settings || {};
  const accent = accentOf(schema);
  const backdrop = BACKDROPS.find((item) => item.id === settings.backdrop) || BACKDROPS[0];
  return {
    accent,
    dark: Boolean(backdrop.dark),
    backdrop: backdrop.css || `linear-gradient(180deg, ${accent.soft}, #ffffff)`,
    font: (FONTS.find((item) => item.id === settings.font) || FONTS[0]).css,
    radius: { square: 4, soft: 16, round: 26 }[settings.corners] ?? 16,
    cover: settings.cover || "",
    logo: settings.logo || "",
  };
}

export function typeOf(component) {
  return QUESTION_TYPES.find((type) => type.id === component?.type) || QUESTION_TYPES[0];
}

export function groupTone(type) {
  return QUESTION_GROUPS.find((group) => group.id === type.group)?.tone || "#6D4AFF";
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

const options = (...labels) => labels.map((label, index) => ({ label, value: `option${index + 1}` }));

const STARTERS = {
  fullname: { label: "Your name" },
  email: { label: "Email address" },
  phoneNumber: { label: "Phone number" },
  address: { label: "Address" },
  url: { label: "Website" },
  yesno: { label: "Yes or no?" },
  picture: { label: "Which do you prefer?", data: { values: options("Picture 1", "Picture 2") } },
  ranking: { label: "Put these in order", data: { values: options("Option 1", "Option 2", "Option 3") } },
  matrix: {
    label: "How do you feel about each of these?",
    rows: [{ label: "Quality", value: "row1" }, { label: "Service", value: "row2" }],
    columns: [{ label: "Poor", value: "col1" }, { label: "Fair", value: "col2" }, { label: "Good", value: "col3" }, { label: "Great", value: "col4" }],
  },
  rating: { label: "How would you rate us?", max: 5 },
  scale: { label: "How satisfied are you?", min: 1, max: 5, lowLabel: "Not at all", highLabel: "Very" },
  nps: { label: "How likely are you to recommend us to a friend?", min: 0, max: 10, lowLabel: "Not likely", highLabel: "Very likely" },
  slider: { label: "Choose a value", min: 0, max: 100, step: 1 },
  day: { label: "Date" },
  time: { label: "Time" },
  datetime: { label: "Date and time" },
  file: { label: "Upload a file", maxFiles: 1, maxMb: 10, accept: "any" },
  signature: { label: "Your signature" },
  checkbox: { label: "I agree to the terms" },
  calculated: { label: "Total", formula: "" },
  hidden: { label: "Source" },
  heading: { label: "Section title" },
  content: { label: "Write instructions or anything people should know." },
  image: { label: "", image: "" },
  divider: { label: "" },
  pagebreak: { label: "Next page" },
};

// A new field, with the choices a pick-one question needs to be answerable.
export function blankQuestion(type, components = []) {
  const key = nextKey(components);
  const component = {
    type,
    key,
    label: `Question ${key.replace("question", "")}`,
    input: !isLayout({ type }),
    ...structuredClone(STARTERS[type] || {}),
  };
  if (CHOICE_TYPES.includes(type)) {
    component.dataSrc = "values";
    component.data = component.data || { values: options("Option 1", "Option 2") };
  }
  return component;
}

// Switching a question's type keeps its words and rules, and gives the new type
// whatever it needs to be answerable.
export function convertQuestion(component, type) {
  const fresh = blankQuestion(type, []);
  const { label, key, ...needs } = fresh;
  const next = { ...needs, ...component, type, input: fresh.input };
  if (CHOICE_TYPES.includes(type) && !optionValues(component).length) next.data = fresh.data;
  delete next.quiz;
  return next;
}

export function insertQuestion(schema, component, index) {
  const base = schemaOf(schema);
  const components = [...base.components];
  components.splice(index ?? components.length, 0, component);
  return { ...base, components };
}

export function updateQuestion(schema, key, patch) {
  const base = schemaOf(schema);
  return {
    ...base,
    components: base.components.map((component) => (component.key === key ? { ...component, ...patch } : component)),
  };
}

export function removeQuestion(schema, key) {
  const base = schemaOf(schema);
  return {
    ...base,
    components: base.components
      .filter((component) => component.key !== key)
      // A condition on a question that is gone could never be met again.
      .map((component) =>
        component.logic?.rules?.some((rule) => rule.key === key)
          ? { ...component, logic: { ...component.logic, rules: component.logic.rules.filter((rule) => rule.key !== key) } }
          : component
      ),
  };
}

export function duplicateQuestion(schema, key) {
  const base = schemaOf(schema);
  const index = base.components.findIndex((component) => component.key === key);
  if (index < 0) return base;
  const copy = { ...structuredClone(base.components[index]), key: nextKey(base.components) };
  return insertQuestion(base, copy, index + 1);
}

export function moveQuestion(schema, from, to) {
  const base = schemaOf(schema);
  if (to < 0 || to >= base.components.length || from === to) return base;
  const components = [...base.components];
  const [moved] = components.splice(from, 1);
  components.splice(to, 0, moved);
  return { ...base, components };
}

// A new choice gets a value nothing else on the question holds: deleting an
// option leaves a gap, so counting from the list could reuse a value.
export function nextOption(list, prefix = "option", word = "Option") {
  const taken = new Set(list.map((option) => String(option.value)));
  let number = list.length + 1;
  while (taken.has(`${prefix}${number}`)) number += 1;
  return { label: `${word} ${number}`, value: `${prefix}${number}` };
}

// What a field asks for, in the words the answers page and the summary use.
export function fieldLabel(component, index) {
  return String(component?.label || "").trim() || `Question ${index + 1}`;
}
