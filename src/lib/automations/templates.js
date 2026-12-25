import { buildFlow } from "@/lib/automations/build";

// Ready-made automations. Each opens as a draft with its wording filled in, so
// only the person's own form, sheet or account is left to choose.
export const TEMPLATES = [
  {
    id: "form-to-sheet",
    name: "Save form answers and say thanks",
    description: "Adds each answer to a spreadsheet, then emails the person who sent it.",
    kinds: ["trigger.form", "workspace.sheet", "app.email"],
    build: () =>
      buildFlow(
        {
          form: ["trigger.form"],
          sheet: ["workspace.sheet"],
          email: ["app.email", { label: "Say thanks", config: { to: "{{trigger.answers.email}}", subject: "Thanks for getting in touch", body: "Hello,\n\nWe've received your answers and will reply soon.\n\nHere is what you sent:\n{{trigger.summary}}" } }],
        },
        ["form > sheet", "sheet > email"]
      ),
  },
  {
    id: "email-triage",
    name: "Sort incoming email with AI",
    description: "Reads each new message, judges how urgent it is and alerts you to the ones that matter.",
    kinds: ["trigger.email", "ai.ask", "logic.if", "workspace.notify"],
    build: () =>
      buildFlow(
        {
          mail: ["trigger.email"],
          sort: [
            "ai.ask",
            {
              label: "Judge the message",
              config: {
                prompt: "Judge this email.\n\nFrom: {{trigger.from}}\nSubject: {{trigger.subject}}\n\n{{trigger.snippet}}",
                format: "details",
                details: [
                  { name: "urgency", value: "high, medium or low" },
                  { name: "summary", value: "One sentence on what the sender wants" },
                ],
              },
            },
          ],
          check: ["logic.if", { label: "Is it urgent?", config: { rules: [{ left: "{{ask_1.urgency}}", op: "equals", right: "high" }] } }],
          alert: ["workspace.notify", { label: "Alert me", config: { message: "Urgent email from {{trigger.from}}: {{ask_1.summary}}" } }],
        },
        ["mail > sort", "sort > check", "check.true > alert"]
      ),
  },
  {
    id: "weekly-report",
    name: "Weekly form report",
    description: "Every Monday, turns the week's form answers into a written report.",
    kinds: ["trigger.schedule", "workspace.responses", "logic.if", "ai.ask", "workspace.document"],
    build: () =>
      buildFlow(
        {
          monday: ["trigger.schedule", { label: "Monday morning", config: { every: "week", days: ["1"], time: "08:00" } }],
          answers: ["workspace.responses"],
          any: ["logic.if", { label: "Any new answers?", config: { rules: [{ left: "{{responses_1.count}}", op: "gt", right: "0" }] } }],
          write: ["ai.ask", { label: "Write the report", config: { prompt: "Write a short report in Markdown on these {{responses_1.count}} form answers. Start with the main themes, then list anything that needs a reply.\n\n{{responses_1.text}}" } }],
          save: ["workspace.document", { label: "Save the report", config: { title: "Form report, {{trigger.date}}", content: "{{ask_1.text}}" } }],
          tell: ["workspace.notify", { label: "Tell me", config: { message: "Your weekly form report is ready: {{document_1.title}}" } }],
        },
        ["monday > answers", "answers > any", "any.true > write", "write > save", "save > tell"]
      ),
  },
  {
    id: "follow-up",
    name: "Follow up after two days",
    description: "Waits two days after a form is answered, then sends a friendly follow-up.",
    kinds: ["trigger.form", "logic.wait", "app.email"],
    build: () =>
      buildFlow(
        {
          form: ["trigger.form"],
          wait: ["logic.wait", { label: "Wait two days", config: { amount: "2", unit: "days" } }],
          email: ["app.email", { label: "Follow up", config: { to: "{{trigger.answers.email}}", subject: "Following up", body: "Hello,\n\nI wanted to check whether you have any questions since you filled in {{trigger.form_title}}.\n\nJust reply to this message." } }],
        },
        ["form > wait", "wait > email"]
      ),
  },
  {
    id: "site-check",
    name: "Watch a website",
    description: "Checks an address every 15 minutes and alerts you when it stops answering.",
    kinds: ["trigger.schedule", "http.request", "logic.if", "workspace.notify"],
    build: () =>
      buildFlow(
        {
          often: ["trigger.schedule", { label: "Every 15 minutes", config: { every: "minutes", minutes: "15" } }],
          call: ["http.request", { label: "Open the site", onError: "continue", config: { url: "https://example.com" } }],
          down: ["logic.if", { label: "Did it fail?", config: { rules: [{ left: "{{request_1.error}}", op: "not_empty", right: "" }] } }],
          alert: ["workspace.notify", { label: "Alert me", config: { message: "Your website isn't answering: {{request_1.error}}" } }],
        },
        ["often > call", "call > down", "down.true > alert"]
      ),
  },
  {
    id: "webhook-router",
    name: "Route events from another service",
    description: "Receives a webhook and takes a different path for each kind of event.",
    kinds: ["trigger.webhook", "logic.switch", "workspace.notify"],
    build: () =>
      buildFlow(
        {
          hook: ["trigger.webhook", { config: { sample: '{\n  "event": "order",\n  "name": "Ada",\n  "total": 120\n}' } }],
          route: ["logic.switch", { label: "Which event?", config: { value: "{{trigger.body.event}}", cases: [{ id: "case_1", value: "order" }, { id: "case_2", value: "refund" }] } }],
          order: ["workspace.notify", { label: "New order", config: { message: "New order from {{trigger.body.name}}: {{trigger.body.total}}" } }],
          refund: ["workspace.notify", { label: "Refund", config: { message: "Refund requested by {{trigger.body.name}}" } }],
        },
        ["hook > route", "route.case_1 > order", "route.case_2 > refund"]
      ),
  },
];
