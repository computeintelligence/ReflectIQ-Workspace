// Every step an automation can be built from: what it is called, the settings it
// asks for, what it hands to later steps and which ways out it has. The editor
// draws its forms from this file and the server checks workflows against it, so
// the two can never disagree about what a step needs.

export const GROUPS = [
  { id: "trigger", label: "Triggers", hint: "What starts the automation", tone: "#6d4aff" },
  { id: "logic", label: "Flow", hint: "Decide, repeat and wait", tone: "#0d9d94" },
  { id: "ai", label: "AI", hint: "Write, summarise and sort", tone: "#d6409f" },
  { id: "workspace", label: "Workspace", hint: "Documents, sheets and alerts", tone: "#2f6bea" },
  { id: "apps", label: "Connected apps", hint: "Email, calendar and every integration", tone: "#e8622c" },
];

const OPERATORS = [
  { value: "equals", label: "is" },
  { value: "not_equals", label: "is not" },
  { value: "contains", label: "contains" },
  { value: "not_contains", label: "doesn't contain" },
  { value: "starts_with", label: "starts with" },
  { value: "ends_with", label: "ends with" },
  { value: "gt", label: "is greater than" },
  { value: "lt", label: "is less than" },
  { value: "empty", label: "is empty", unary: true },
  { value: "not_empty", label: "is not empty", unary: true },
];
export { OPERATORS };

export const FILE_KINDS = [
  { value: "any", label: "Any file" },
  { value: "upload", label: "Uploads" },
  { value: "pdf", label: "PDFs" },
  { value: "sheet", label: "Spreadsheets" },
  { value: "slides", label: "Presentations" },
  { value: "form", label: "Forms" },
];

const lines = (count, one, many) => `${count} ${count === 1 ? one : many}`;

export const STEPS = {
  "trigger.manual": {
    group: "trigger",
    label: "Run by hand",
    description: "Starts when you press Run. Good for jobs you do on demand.",
    defaults: { sample: "" },
    fields: [
      { name: "sample", type: "json", label: "Starting data (optional)", placeholder: '{ "name": "Ada" }', hint: "Later steps can use these values." },
    ],
    outputs: (config) => [{ path: "started_at", label: "Started at" }, ...jsonOutputs(config.sample)],
    summary: () => "Starts when you press Run",
  },
  "trigger.schedule": {
    group: "trigger",
    label: "On a schedule",
    description: "Runs every few minutes, hourly, daily, weekly or monthly.",
    defaults: { every: "day", minutes: "15", time: "09:00", days: ["1", "2", "3", "4", "5"], monthday: "1", cron: "0 9 * * 1-5", timezone: "UTC" },
    fields: [
      {
        name: "every",
        type: "select",
        label: "Repeat",
        options: [
          { value: "minutes", label: "Every few minutes" },
          { value: "hour", label: "Every hour" },
          { value: "day", label: "Every day" },
          { value: "week", label: "On chosen weekdays" },
          { value: "month", label: "Every month" },
          { value: "cron", label: "Custom (cron)" },
        ],
      },
      {
        name: "minutes",
        type: "select",
        label: "How often",
        options: ["5", "10", "15", "20", "30"].map((value) => ({ value, label: `Every ${value} minutes` })),
        when: (config) => config.every === "minutes",
      },
      { name: "days", type: "days", label: "On", required: true, when: (config) => config.every === "week" },
      {
        name: "monthday",
        type: "select",
        label: "Day of the month",
        options: [
          ...Array.from({ length: 28 }, (_, index) => ({ value: String(index + 1), label: String(index + 1) })),
          { value: "L", label: "Last day" },
        ],
        when: (config) => config.every === "month",
      },
      { name: "time", type: "time", label: "At", required: true, when: (config) => ["day", "week", "month"].includes(config.every) },
      {
        name: "cron",
        type: "text",
        label: "Cron expression",
        required: true,
        placeholder: "0 9 * * 1-5",
        hint: "Minute, hour, day, month, weekday. At most every 5 minutes.",
        when: (config) => config.every === "cron",
      },
      { name: "timezone", type: "timezone", label: "Time zone" },
    ],
    outputs: () => [
      { path: "scheduled_for", label: "Scheduled for" },
      { path: "date", label: "Date" },
      { path: "weekday", label: "Weekday" },
    ],
  },
  "trigger.form": {
    group: "trigger",
    label: "Form answered",
    description: "Starts each time someone submits one of your forms.",
    defaults: { formId: "", formTitle: "" },
    fields: [{ name: "formId", type: "file", kind: "form", titleField: "formTitle", label: "Form", required: true }],
    outputs: (config, extra) => [
      { path: "summary", label: "All answers as text" },
      ...(extra?.formFields || []).map((field) => ({ path: `answers.${field.key}`, label: field.label })),
      { path: "form_title", label: "Form name" },
      { path: "submitted_at", label: "Submitted at" },
    ],
    summary: (config) => config.formTitle || "Choose a form",
  },
  "trigger.email": {
    group: "trigger",
    label: "Email received",
    description: "Checks a connected mailbox and starts for each new message.",
    defaults: { toolkit: "", query: "", minutes: "5" },
    fields: [
      { name: "toolkit", type: "account", kind: "mail", label: "Mailbox", required: true },
      { name: "query", type: "text", label: "Only messages matching", placeholder: "from:client@example.com", hint: "Uses your mailbox's own search. Leave empty for every message." },
      {
        name: "minutes",
        type: "select",
        label: "Check every",
        options: ["5", "10", "15", "30", "60"].map((value) => ({ value, label: `${value} minutes` })),
      },
    ],
    outputs: () => [
      { path: "from", label: "From" },
      { path: "subject", label: "Subject" },
      { path: "snippet", label: "Preview text" },
      { path: "date", label: "Received at" },
      { path: "to", label: "To" },
      { path: "id", label: "Message ID" },
      { path: "threadId", label: "Thread ID" },
    ],
    summary: (config) => (config.query ? `Matching ${config.query}` : `Checks every ${config.minutes} minutes`),
  },
  "trigger.file": {
    group: "trigger",
    label: "File added",
    description: "Starts when a new file lands in your Storage.",
    defaults: { fileKind: "any" },
    fields: [{ name: "fileKind", type: "select", label: "Kind of file", options: FILE_KINDS }],
    outputs: () => [
      { path: "title", label: "File name" },
      { path: "kind", label: "Kind" },
      { path: "description", label: "Description" },
      { path: "folder", label: "Folder" },
      { path: "link", label: "Link in the workspace" },
      { path: "id", label: "File ID" },
    ],
    summary: (config) => FILE_KINDS.find((kind) => kind.value === config.fileKind)?.label || "Any file",
  },
  "trigger.webhook": {
    group: "trigger",
    label: "Webhook",
    description: "Gives you a private address that other services can call.",
    defaults: { sample: '{\n  "event": "example"\n}' },
    fields: [
      { name: "url", type: "webhook", label: "Address" },
      { name: "sample", type: "json", label: "Example data", hint: "Used for test runs, and to suggest values to later steps." },
    ],
    outputs: (config) => [{ path: "body", label: "Everything received" }, ...jsonOutputs(config.sample, "body.")],
    summary: () => "Starts when its address is called",
  },

  "logic.if": {
    group: "logic",
    label: "If / else",
    description: "Continues one way when your conditions are met, another when not.",
    defaults: { match: "all", rules: [{ left: "", op: "equals", right: "" }] },
    fields: [
      {
        name: "match",
        type: "select",
        label: "Continue on Yes when",
        options: [
          { value: "all", label: "All conditions are met" },
          { value: "any", label: "Any condition is met" },
        ],
      },
      { name: "rules", type: "rules", label: "Conditions", required: true },
    ],
    exits: () => [
      { id: "true", label: "Yes" },
      { id: "false", label: "No" },
    ],
    outputs: () => [{ path: "result", label: "Was it met?" }],
    summary: (config) => lines((config.rules || []).length, "condition", "conditions"),
  },
  "logic.switch": {
    group: "logic",
    label: "Switch",
    description: "Sends the run down one of several paths, depending on a value.",
    defaults: { value: "", cases: [{ id: "case_1", value: "" }, { id: "case_2", value: "" }] },
    fields: [
      { name: "value", type: "template", label: "Look at", required: true },
      { name: "cases", type: "cases", label: "Paths", required: true },
    ],
    exits: (config) => [
      ...(config.cases || []).map((item, index) => ({ id: item.id, label: item.value || `Path ${index + 1}` })),
      { id: "else", label: "Anything else" },
    ],
    outputs: () => [{ path: "value", label: "Value" }],
    summary: (config) => lines((config.cases || []).length, "path", "paths"),
  },
  "logic.loop": {
    group: "logic",
    label: "For each",
    description: "Repeats the steps on its Each item path for every item in a list.",
    defaults: { list: "", limit: "50" },
    fields: [
      { name: "list", type: "template", label: "List", required: true, hint: "Pick a list from an earlier step. Text works too: one item per line." },
      {
        name: "limit",
        type: "select",
        label: "At most",
        options: ["10", "25", "50", "100"].map((value) => ({ value, label: `${value} items` })),
      },
    ],
    exits: () => [
      { id: "item", label: "Each item" },
      { id: "done", label: "When finished" },
    ],
    outputs: () => [
      { path: "item", label: "Current item" },
      { path: "number", label: "Item number" },
      { path: "count", label: "Number of items" },
      { path: "results", label: "Results from every item" },
    ],
    summary: (config) => `Up to ${config.limit} items`,
  },
  "logic.wait": {
    group: "logic",
    label: "Wait",
    description: "Pauses the run for a while, then carries on.",
    defaults: { amount: "10", unit: "minutes" },
    fields: [
      { name: "amount", type: "number", label: "Wait for", required: true, min: 1, max: 1000 },
      {
        name: "unit",
        type: "select",
        label: "Unit",
        options: ["minutes", "hours", "days"].map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) })),
      },
    ],
    outputs: () => [{ path: "resumed_at", label: "Resumed at" }],
    summary: (config) => `${config.amount || "?"} ${config.unit}`,
  },
  "logic.set": {
    group: "logic",
    label: "Set values",
    description: "Names and combines values so later steps can reuse them.",
    defaults: { values: [{ name: "", value: "" }] },
    fields: [{ name: "values", type: "pairs", label: "Values", required: true, nameLabel: "Name", namePlaceholder: "full_name" }],
    outputs: (config) =>
      (config.values || []).filter((pair) => pair.name).map((pair) => ({ path: pair.name, label: pair.name })),
    summary: (config) =>
      (config.values || []).map((pair) => pair.name).filter(Boolean).join(", ") || "No values yet",
  },

  "ai.ask": {
    group: "ai",
    label: "Ask AI",
    description: "Summarises, writes, sorts or pulls details out of text.",
    defaults: { prompt: "", format: "text", details: [{ name: "category", value: "" }] },
    retries: 2,
    fields: [
      { name: "prompt", type: "template", multiline: true, label: "Instructions", required: true, placeholder: "Summarise this message in two sentences:" },
      {
        name: "format",
        type: "select",
        label: "Answer as",
        options: [
          { value: "text", label: "Text" },
          { value: "details", label: "Separate values" },
        ],
      },
      {
        name: "details",
        type: "pairs",
        label: "Values to return",
        required: true,
        nameLabel: "Name",
        valueLabel: "What it should hold",
        namePlaceholder: "urgency",
        valuePlaceholder: "high, medium or low",
        when: (config) => config.format === "details",
      },
    ],
    outputs: (config) =>
      config.format === "details"
        ? (config.details || []).filter((pair) => pair.name).map((pair) => ({ path: pair.name, label: pair.name }))
        : [{ path: "text", label: "Answer" }],
    summary: (config) => config.prompt || "Write the instructions",
  },

  "workspace.document": {
    group: "workspace",
    label: "Create document",
    description: "Writes a new document in your workspace.",
    effect: "creates a document",
    defaults: { title: "", content: "" },
    fields: [
      { name: "title", type: "template", label: "Title", required: true },
      { name: "content", type: "template", multiline: true, label: "Content", required: true, hint: "Markdown headings and lists are kept." },
    ],
    outputs: () => [
      { path: "title", label: "Title" },
      { path: "link", label: "Link in the workspace" },
      { path: "id", label: "Document ID" },
    ],
    summary: (config) => config.title || "Give it a title",
  },
  "workspace.sheet": {
    group: "workspace",
    label: "Add spreadsheet row",
    description: "Appends a row to one of your spreadsheets.",
    effect: "adds a row to a spreadsheet",
    defaults: { fileId: "", fileTitle: "", values: {} },
    fields: [
      { name: "fileId", type: "file", kind: "sheet", titleField: "fileTitle", label: "Spreadsheet", required: true },
      { name: "values", type: "columns", label: "Row", required: true, when: (config) => Boolean(config.fileId) },
    ],
    outputs: () => [
      { path: "row", label: "Row number" },
      { path: "link", label: "Link in the workspace" },
    ],
    summary: (config) => config.fileTitle || "Choose a spreadsheet",
  },
  "workspace.responses": {
    group: "workspace",
    label: "Get form answers",
    description: "Reads the newest answers from one of your forms as a list.",
    retries: 2,
    defaults: { formId: "", formTitle: "", days: "7" },
    fields: [
      { name: "formId", type: "file", kind: "form", titleField: "formTitle", label: "Form", required: true },
      {
        name: "days",
        type: "select",
        label: "From the last",
        options: ["1", "7", "30", "90"].map((value) => ({ value, label: value === "1" ? "Day" : `${value} days` })),
      },
    ],
    outputs: () => [
      { path: "responses", label: "List of answers" },
      { path: "count", label: "Number of answers" },
      { path: "text", label: "All answers as text" },
    ],
    summary: (config) => config.formTitle || "Choose a form",
  },
  "workspace.notify": {
    group: "workspace",
    label: "Notify me",
    description: "Puts an alert in your workspace notifications.",
    effect: "sends you a notification",
    defaults: { message: "" },
    fields: [{ name: "message", type: "template", multiline: true, label: "Message", required: true }],
    outputs: () => [{ path: "message", label: "Message" }],
    summary: (config) => config.message || "Write the message",
  },

  "app.email": {
    group: "apps",
    label: "Send email",
    description: "Sends a message from your connected mailbox.",
    effect: "sends an email",
    defaults: { toolkit: "", to: "", cc: "", subject: "", body: "" },
    fields: [
      { name: "toolkit", type: "account", kind: "mail", label: "Send from", required: true },
      { name: "to", type: "template", label: "To", required: true, placeholder: "name@example.com" },
      { name: "cc", type: "template", label: "Cc" },
      { name: "subject", type: "template", label: "Subject", required: true },
      { name: "body", type: "template", multiline: true, label: "Message", required: true },
    ],
    outputs: () => [
      { path: "to", label: "Sent to" },
      { path: "subject", label: "Subject" },
    ],
    summary: (config) => (config.to ? `To ${config.to}` : "Add a recipient"),
  },
  "app.event": {
    group: "apps",
    label: "Add calendar event",
    description: "Puts an event in your connected calendar.",
    effect: "adds a calendar event",
    defaults: { toolkit: "", title: "", start: "", minutes: "30", description: "", attendees: "", timezone: "UTC" },
    fields: [
      { name: "toolkit", type: "account", kind: "calendar", label: "Calendar", required: true },
      { name: "title", type: "template", label: "Title", required: true },
      { name: "start", type: "template", label: "Starts", required: true, placeholder: "2027-01-15 14:00", hint: "A date and time in the time zone below." },
      {
        name: "minutes",
        type: "select",
        label: "Length",
        options: ["15", "30", "45", "60", "90", "120"].map((value) => ({ value, label: `${value} minutes` })),
      },
      { name: "timezone", type: "timezone", label: "Time zone" },
      { name: "attendees", type: "template", label: "Guests", placeholder: "one@example.com, two@example.com" },
      { name: "description", type: "template", multiline: true, label: "Notes" },
    ],
    outputs: () => [
      { path: "title", label: "Title" },
      { path: "start", label: "Starts" },
    ],
    summary: (config) => config.title || "Give it a title",
  },
  "app.action": {
    group: "apps",
    label: "App action",
    description: "Uses any action from the apps on your Integrations page.",
    effect: "acts in a connected app",
    defaults: { toolkit: "", tool: "", toolName: "", args: {} },
    fields: [
      { name: "toolkit", type: "account", kind: "any", label: "App", required: true },
      { name: "tool", type: "tool", label: "Action", required: true, when: (config) => Boolean(config.toolkit) },
    ],
    outputs: () => [{ path: "data", label: "Everything returned" }],
    summary: (config) => config.toolName || "Choose an app and an action",
  },
  "http.request": {
    group: "apps",
    label: "HTTP request",
    description: "Calls any web API and uses what it answers.",
    effect: "calls a web address",
    defaults: { method: "GET", url: "", headers: [], body: "" },
    fields: [
      { name: "method", type: "select", label: "Method", options: ["GET", "POST", "PUT", "PATCH", "DELETE"].map((value) => ({ value, label: value })) },
      { name: "url", type: "template", label: "Address", required: true, placeholder: "https://api.example.com/items" },
      { name: "headers", type: "pairs", label: "Headers", nameLabel: "Header", namePlaceholder: "Authorization" },
      { name: "body", type: "template", multiline: true, label: "Body (JSON)", placeholder: '{ "name": "{{trigger.name}}" }', when: (config) => config.method !== "GET" },
    ],
    outputs: () => [
      { path: "data", label: "Answer" },
      { path: "status", label: "Status code" },
    ],
    summary: (config) => (config.url ? `${config.method} ${config.url}` : "Add an address"),
  },
};

// The values inside an example the person typed, offered to later steps by name.
function jsonOutputs(text, prefix = "") {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    return [];
  }
  const found = [];
  const walk = (node, path, depth) => {
    if (!node || typeof node !== "object" || Array.isArray(node) || depth > 3) return;
    for (const [key, child] of Object.entries(node).slice(0, 40)) {
      if (!/^[\w-]+$/.test(key)) continue;
      found.push({ path: path + key, label: (path + key).replace(/^body\./, "") });
      walk(child, `${path}${key}.`, depth + 1);
    }
  };
  walk(value, prefix, 0);
  return found;
}

export const isTrigger = (kind) => String(kind).startsWith("trigger.");
export const stepOf = (kind) => STEPS[kind] || null;
export const groupOf = (kind) => GROUPS.find((group) => group.id === STEPS[kind]?.group);
export const exitsOf = (node) => stepOf(node?.data?.kind)?.exits?.(node.data.config || {}) || [{ id: "next", label: "" }];

export function summaryOf(data) {
  return String(stepOf(data?.kind)?.summary?.(data.config || {}) ?? "");
}

export const visibleFields = (kind, config) =>
  (stepOf(kind)?.fields || []).filter((field) => !field.when || field.when(config || {}));
