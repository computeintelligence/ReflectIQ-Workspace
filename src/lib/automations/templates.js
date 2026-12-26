import { buildFlow } from "@/lib/automations/build";

// Ready-made automations. Each opens as a draft with its wording filled in, so
// only the person's own form, sheet or account is left to choose.
export const TEMPLATE_CATEGORIES = ["Sales", "Support", "Operations", "Reporting", "Documents", "Monitoring"];

export const TEMPLATES = [
  {
    id: "form-to-sheet",
    category: "Operations",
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
    category: "Support",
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
    category: "Reporting",
    name: "Weekly form report",
    description: "Every Monday, turns the week's form answers into a written report.",
    kinds: ["trigger.schedule", "workspace.responses", "logic.if", "ai.ask", "workspace.document", "workspace.notify"],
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
    category: "Sales",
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
    category: "Monitoring",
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
    category: "Operations",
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
  {
    id: "lead-score",
    category: "Sales",
    name: "Spot your best leads",
    description: "Reads each enquiry from a form, judges how promising it is and tells you about the strong ones.",
    kinds: ["trigger.form", "ai.ask", "logic.if", "workspace.notify"],
    build: () =>
      buildFlow(
        {
          form: ["trigger.form"],
          judge: [
            "ai.ask",
            {
              label: "Judge the enquiry",
              config: {
                prompt: "Judge how promising this enquiry is as a sale. Look for a clear need, a budget and a date.\n\n{{trigger.summary}}",
                format: "details",
                details: [
                  { name: "interest", value: "hot, warm or cold" },
                  { name: "reason", value: "One sentence on why" },
                ],
              },
            },
          ],
          check: ["logic.if", { label: "Is it a hot lead?", config: { rules: [{ left: "{{ask_1.interest}}", op: "equals", right: "hot" }] } }],
          alert: ["workspace.notify", { label: "Tell me", config: { message: "Hot lead: {{ask_1.reason}}\n\n{{trigger.summary}}" } }],
        },
        ["form > judge", "judge > check", "check.true > alert"]
      ),
  },
  {
    id: "book-call",
    category: "Sales",
    name: "Book a call from a form",
    description: "Puts the time someone picked in your calendar and emails them to confirm. The form needs an Email and a Preferred time question.",
    kinds: ["trigger.form", "app.event", "app.email"],
    build: () =>
      buildFlow(
        {
          form: ["trigger.form"],
          event: ["app.event", { label: "Add the call", config: { title: "Call with {{trigger.answers.email}}", start: "{{trigger.answers.preferred_time}}", attendees: "{{trigger.answers.email}}", description: "{{trigger.summary}}" } }],
          email: ["app.email", { label: "Confirm the call", config: { to: "{{trigger.answers.email}}", subject: "Your call is booked", body: "Hello,\n\nYour call is booked for {{event_1.start}}. If that no longer suits you, just reply to this message." } }],
        },
        ["form > event", "event > email"]
      ),
  },
  {
    id: "draft-replies",
    category: "Support",
    name: "Draft replies to support email",
    description: "Writes a suggested reply to each new message and saves it as a document for you to check. Nothing is sent.",
    kinds: ["trigger.email", "ai.ask", "workspace.document", "workspace.notify"],
    build: () =>
      buildFlow(
        {
          mail: ["trigger.email"],
          write: ["ai.ask", { label: "Write a reply", config: { prompt: "Write a short, friendly reply to this email. Where you don't know something, leave a gap in [square brackets] instead of guessing.\n\nFrom: {{trigger.from}}\nSubject: {{trigger.subject}}\n\n{{trigger.snippet}}" } }],
          save: ["workspace.document", { label: "Save the draft", config: { title: "Reply: {{trigger.subject}}", content: "{{ask_1.text}}" } }],
          tell: ["workspace.notify", { label: "Tell me", config: { message: "A reply to {{trigger.from}} is ready to check: {{document_1.title}}" } }],
        },
        ["mail > write", "write > save", "save > tell"]
      ),
  },
  {
    id: "order-items",
    category: "Operations",
    name: "Log every item in an order",
    description: "Receives an order from your shop and adds one spreadsheet row for each item in it.",
    kinds: ["trigger.webhook", "logic.loop", "workspace.sheet", "workspace.notify"],
    build: () =>
      buildFlow(
        {
          order: ["trigger.webhook", { label: "Order received", config: { sample: '{\n  "order": "1042",\n  "items": [\n    { "name": "Notebook", "quantity": 2 },\n    { "name": "Pen", "quantity": 5 }\n  ]\n}' } }],
          each: ["logic.loop", { label: "For each item", config: { list: "{{trigger.body.items}}" } }],
          row: ["workspace.sheet", { label: "Add the item" }],
          tell: ["workspace.notify", { label: "Tell me", config: { message: "Order {{trigger.body.order}} is logged: {{loop_1.count}} items." } }],
        },
        ["order > each", "each.item > row", "each.done > tell"]
      ),
  },
  {
    id: "daily-numbers",
    category: "Reporting",
    name: "Morning numbers",
    description: "Fetches figures from an API every weekday and sends you a short summary.",
    kinds: ["trigger.schedule", "http.request", "ai.ask", "workspace.notify"],
    build: () =>
      buildFlow(
        {
          morning: ["trigger.schedule", { label: "Weekday mornings", config: { every: "week", time: "08:30" } }],
          fetch: ["http.request", { label: "Get the figures", config: { url: "https://api.example.com/figures" } }],
          write: ["ai.ask", { label: "Sum them up", config: { prompt: "Sum up these figures in three short sentences. Mention anything unusual and don't invent numbers.\n\n{{request_1.data}}" } }],
          tell: ["workspace.notify", { label: "Send the summary", config: { message: "Numbers for {{trigger.date}}\n\n{{ask_1.text}}" } }],
        },
        ["morning > fetch", "fetch > write", "write > tell"]
      ),
  },
  {
    id: "file-register",
    category: "Documents",
    name: "Keep a register of new files",
    description: "Adds each file that lands in your Storage to a spreadsheet and lets you know.",
    kinds: ["trigger.file", "workspace.sheet", "workspace.notify"],
    build: () =>
      buildFlow(
        {
          file: ["trigger.file", { config: { fileKind: "upload" } }],
          row: ["workspace.sheet", { label: "Add to the register" }],
          tell: ["workspace.notify", { label: "Tell me", config: { message: "{{trigger.title}} was added to your file register." } }],
        },
        ["file > row", "row > tell"]
      ),
  },
  {
    id: "brief-to-proposal",
    category: "Documents",
    name: "Turn a brief into a proposal",
    description: "Writes a first proposal from the answers to your briefing form and saves it as a document.",
    kinds: ["trigger.form", "ai.ask", "workspace.document", "workspace.notify"],
    build: () =>
      buildFlow(
        {
          form: ["trigger.form", { label: "Brief received" }],
          write: ["ai.ask", { label: "Write the proposal", config: { prompt: "Write a proposal in Markdown based on this brief. Use the headings Goal, Approach, Timeline and Next steps. Leave prices as [to be agreed].\n\n{{trigger.summary}}" } }],
          save: ["workspace.document", { label: "Save the proposal", config: { title: "Proposal, {{today}}", content: "{{ask_1.text}}" } }],
          tell: ["workspace.notify", { label: "Tell me", config: { message: "A new proposal is ready to edit: {{document_1.title}}" } }],
        },
        ["form > write", "write > save", "save > tell"]
      ),
  },
  {
    id: "error-alerts",
    category: "Monitoring",
    name: "Pass on serious errors only",
    description: "Receives alerts from your monitoring tool, explains the critical ones and leaves the rest alone.",
    kinds: ["trigger.webhook", "logic.if", "ai.ask", "workspace.notify"],
    build: () =>
      buildFlow(
        {
          hook: ["trigger.webhook", { label: "Alert received", config: { sample: '{\n  "severity": "critical",\n  "service": "Checkout",\n  "message": "Payment timed out"\n}' } }],
          check: ["logic.if", { label: "Is it critical?", config: { rules: [{ left: "{{trigger.body.severity}}", op: "equals", right: "critical" }] } }],
          explain: ["ai.ask", { label: "Explain it", config: { prompt: "Explain this alert in two plain sentences and suggest what to check first.\n\n{{trigger.body}}" } }],
          alert: ["workspace.notify", { label: "Alert me", config: { message: "Critical: {{trigger.body.service}}\n\n{{ask_1.text}}" } }],
        },
        ["hook > check", "check.true > explain", "explain > alert"]
      ),
  },
];
