import { blankQuestion } from "@/components/forms/form-schema";

const field = (type, key, label, extra = {}) => ({ type, key, label, input: true, ...extra });

const values = (...pairs) => ({
  dataSrc: "values",
  data: { values: pairs.map(([label, value]) => ({ label, value })) },
});

const need = { validate: { required: true } };
const q = (type, key, label, extra = {}) => field(type, key, label, { ...blankQuestion(type), label, key, ...extra });
const choice = (type, key, label, labels, extra = {}) => q(type, key, label, { ...values(...labels.map((text, index) => [text, `option${index + 1}`])), ...extra });
const grid = (rows, columns) => ({
  rows: rows.map((label, index) => ({ label, value: `row${index + 1}` })),
  columns: columns.map((label, index) => ({ label, value: `col${index + 1}` })),
});

export const TEMPLATE_CATEGORIES = [
  { id: "all", label: "All" },
  { id: "leads", label: "Contact & leads" },
  { id: "feedback", label: "Feedback" },
  { id: "event", label: "Events" },
  { id: "hiring", label: "Hiring & HR" },
  { id: "sales", label: "Orders & sales" },
  { id: "learning", label: "Quizzes" },
];

// Ready-made forms: picking one fills the builder with real fields, which you
// then edit like any other form.
export const FORM_TEMPLATES = [
  {
    id: "contact",
    category: "leads",
    name: "Contact us",
    description: "Name, email and a message.",
    schema: {
      display: "form",
      components: [
        field("textfield", "name", "Your name", { validate: { required: true } }),
        field("email", "email", "Email address", { validate: { required: true } }),
        field("textfield", "subject", "Subject"),
        field("textarea", "message", "How can we help?", { rows: 4, validate: { required: true } }),
      ],
    },
  },
  {
    id: "feedback",
    category: "feedback",
    name: "Feedback",
    description: "A rating and a place to say more.",
    schema: {
      display: "form",
      components: [
        field("textfield", "name", "Name"),
        field("radio", "rating", "How would you rate us?", {
          inline: true,
          ...values(["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"]),
        }),
        field("textarea", "comments", "What could be better?", { rows: 4 }),
        field("checkbox", "followUp", "You may contact me about this feedback"),
      ],
    },
  },
  {
    id: "rsvp",
    category: "event",
    name: "Event RSVP",
    description: "Who's coming, and how many.",
    schema: {
      display: "form",
      components: [
        field("textfield", "name", "Full name", { validate: { required: true } }),
        field("email", "email", "Email address", { validate: { required: true } }),
        field("select", "attending", "Will you attend?", {
          ...values(["Yes, count me in", "yes"], ["No, sorry", "no"]),
          validate: { required: true },
        }),
        field("number", "guests", "Guests joining you", { defaultValue: 1 }),
        field("select", "meal", "Meal preference", {
          ...values(["Standard", "standard"], ["Vegetarian", "vegetarian"], ["Vegan", "vegan"]),
        }),
        field("textarea", "notes", "Anything we should know?", { rows: 3 }),
      ],
    },
  },
  {
    id: "application",
    category: "hiring",
    name: "Job application",
    description: "Role, experience and a portfolio link.",
    schema: {
      display: "form",
      components: [
        field("textfield", "name", "Full name", { validate: { required: true } }),
        field("email", "email", "Email address", { validate: { required: true } }),
        field("select", "role", "Role you're applying for", {
          ...values(["Designer", "designer"], ["Writer", "writer"], ["Editor", "editor"], ["Other", "other"]),
          validate: { required: true },
        }),
        field("number", "years", "Years of experience"),
        field("textarea", "experience", "Tell us about your work", { rows: 4 }),
        field("textfield", "portfolio", "Portfolio or website"),
      ],
    },
  },
  {
    id: "quote",
    category: "sales",
    name: "Quote request",
    description: "What they need and how much.",
    schema: {
      display: "form",
      components: [
        field("textfield", "name", "Your name", { validate: { required: true } }),
        field("email", "email", "Email address", { validate: { required: true } }),
        field("select", "service", "Service", {
          ...values(["Editing", "editing"], ["Cover design", "cover"], ["Formatting", "formatting"]),
          validate: { required: true },
        }),
        field("number", "quantity", "How many?"),
        field("textarea", "brief", "Project brief", { rows: 4 }),
      ],
    },
  },
  {
    id: "signup",
    category: "leads",
    name: "Sign-up",
    description: "A short list to grow.",
    schema: {
      display: "form",
      components: [
        field("textfield", "name", "First name", { validate: { required: true } }),
        field("email", "email", "Email address", { validate: { required: true } }),
        field("checkbox", "consent", "I'd like to receive updates", { validate: { required: true } }),
      ],
    },
  },
  {
    id: "nps",
    category: "feedback",
    name: "Customer satisfaction",
    description: "Would they recommend you, and why.",
    schema: {
      display: "form",
      settings: { accent: "ocean", backdrop: "sea" },
      components: [
        q("nps", "recommend", "How likely are you to recommend us to a friend or colleague?", need),
        q("textarea", "wrong", "Sorry to hear that. What went wrong?", { logic: { action: "show", match: "all", rules: [{ key: "recommend", op: "lt", value: "7" }] } }),
        q("textarea", "loved", "What did you like most?", { logic: { action: "show", match: "all", rules: [{ key: "recommend", op: "gt", value: "8" }] } }),
        q("matrix", "areas", "How did we do on each of these?", grid(["Quality", "Speed", "Support", "Value"], ["Poor", "Fair", "Good", "Great"])),
        q("yesno", "contact", "May we contact you about your answers?"),
        q("email", "email", "Email address", { ...need, logic: { action: "show", match: "all", rules: [{ key: "contact", op: "is", value: "yes" }] } }),
      ],
    },
  },
  {
    id: "order",
    category: "sales",
    name: "Order form",
    description: "Quantity, delivery and a running total.",
    schema: {
      display: "form",
      settings: { accent: "emerald", submitLabel: "Place order", thankTitle: "Thanks, {name}. Your order is in." },
      components: [
        q("fullname", "name", "Your name", need),
        q("email", "email", "Email address", { ...need, width: "half" }),
        q("phoneNumber", "phone", "Phone number", { width: "half" }),
        q("number", "standard", "Standard item, 25 each", { defaultValue: 1, validate: { min: 0 }, width: "half" }),
        q("number", "premium", "Premium item, 60 each", { defaultValue: 0, validate: { min: 0 }, width: "half" }),
        choice("radio", "delivery", "Delivery", ["Collect in person", "Deliver to me"], need),
        q("address", "address", "Delivery address", { ...need, logic: { action: "show", match: "all", rules: [{ key: "delivery", op: "is", value: "option2" }] } }),
        q("calculated", "total", "Order total", { formula: "{standard} * 25 + {premium} * 60", prefix: "$" }),
        q("textarea", "notes", "Anything we should know?"),
      ],
    },
  },
  {
    id: "event-registration",
    category: "event",
    name: "Event registration",
    description: "Sessions, access needs and a waiver.",
    schema: {
      display: "form",
      settings: { accent: "rose", backdrop: "dawn" },
      components: [
        q("fullname", "name", "Full name", need),
        q("email", "email", "Email address", { ...need, width: "half" }),
        q("phoneNumber", "phone", "Phone number", { width: "half" }),
        choice("selectboxes", "sessions", "Which sessions will you attend?", ["Opening keynote", "Morning workshop", "Afternoon workshop", "Evening social"], { validate: { required: true, minSelected: 1 } }),
        q("pagebreak", "page2", "Your visit"),
        choice("select", "diet", "Dietary needs", ["None", "Vegetarian", "Vegan", "Halal", "Gluten free"]),
        q("textarea", "access", "Do you have any access needs?"),
        q("signature", "signature", "Sign to accept the event rules", need),
      ],
    },
  },
  {
    id: "booking",
    category: "event",
    name: "Appointment request",
    description: "A day, a time and a reason.",
    schema: {
      display: "form",
      settings: { accent: "ocean" },
      components: [
        q("fullname", "name", "Your name", need),
        q("phoneNumber", "phone", "Phone number", { ...need, width: "half" }),
        q("email", "email", "Email address", { width: "half" }),
        q("day", "date", "Preferred date", { ...need, width: "half" }),
        q("time", "time", "Preferred time", { ...need, width: "half" }),
        choice("radio", "place", "How should we meet?", ["In person", "Phone call", "Video call"], need),
        q("textarea", "reason", "What is it about?"),
      ],
    },
  },
  {
    id: "job-full",
    category: "hiring",
    name: "Job application with CV",
    description: "Three short pages and file uploads.",
    schema: {
      display: "form",
      settings: { accent: "slate" },
      components: [
        q("fullname", "name", "Full name", need),
        q("email", "email", "Email address", { ...need, width: "half" }),
        q("phoneNumber", "phone", "Phone number", { ...need, width: "half" }),
        q("url", "profile", "LinkedIn or portfolio"),
        q("pagebreak", "page2", "Experience"),
        choice("select", "role", "Role", ["Design", "Engineering", "Marketing", "Operations", "Other"], need),
        q("slider", "years", "Years of experience", { min: 0, max: 30 }),
        q("file", "cv", "Upload your CV", { ...need, accept: "documents" }),
        q("textarea", "why", "Why this role?", { validate: { required: true, maxLength: 1200 } }),
        q("pagebreak", "page3", "Before you send"),
        q("day", "start", "Earliest start date"),
        q("checkbox", "truth", "Everything I have written is true", need),
      ],
    },
  },
  {
    id: "leave",
    category: "hiring",
    name: "Leave request",
    description: "Dates, type of leave and cover.",
    schema: {
      display: "form",
      components: [
        q("fullname", "name", "Your name", need),
        choice("radio", "kind", "Type of leave", ["Annual", "Sick", "Family", "Unpaid"], { ...need, columnsWide: true }),
        q("day", "from", "First day away", { ...need, width: "half" }),
        q("day", "to", "Last day away", { ...need, width: "half" }),
        q("file", "note", "Doctor's note", { logic: { action: "show", match: "all", rules: [{ key: "kind", op: "is", value: "option2" }] } }),
        q("textfield", "cover", "Who will cover for you?"),
      ],
    },
  },
  {
    id: "quiz",
    category: "learning",
    name: "Knowledge quiz",
    description: "Scored, one question at a time.",
    schema: {
      display: "form",
      settings: { accent: "violet", backdrop: "dawn", layout: "steps", quiz: { on: true, showScore: true }, allowAnother: true },
      components: [
        q("textfield", "name", "What is your name?", need),
        choice("radio", "planet", "Which planet is known as the red planet?", ["Venus", "Mars", "Jupiter", "Saturn"], { ...need, quiz: { points: 1, answer: "option2" } }),
        choice("selectboxes", "prime", "Which of these are prime numbers?", ["2", "9", "11", "15"], { ...need, quiz: { points: 2, answer: ["option1", "option3"] } }),
        q("yesno", "water", "Does water boil at a lower temperature on a mountain?", { ...need, quiz: { points: 1, answer: "yes" } }),
      ],
    },
  },
  {
    id: "consent",
    category: "leads",
    name: "Consent form",
    description: "Read, agree and sign.",
    schema: {
      display: "form",
      settings: { accent: "slate", submitLabel: "Agree and send" },
      components: [
        q("content", "terms", "Replace this with what people are agreeing to: what happens, any risks, and how they can change their mind."),
        q("fullname", "name", "Full name", need),
        q("day", "born", "Date of birth", need),
        q("checkbox", "agree", "I have read this and I agree", need),
        q("signature", "signature", "Signature", need),
      ],
    },
  },
];
