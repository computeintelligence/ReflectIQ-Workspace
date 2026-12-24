import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const field = (type, key, label, extra = {}) => ({ type, key, label, input: true, ...extra });

const values = (...pairs) => ({
  dataSrc: "values",
  data: { values: pairs.map(([label, value]) => ({ label, value })) },
});

// Ready-made forms: picking one fills the builder with real fields, which you
// then edit like any other form.
export const FORM_TEMPLATES = [
  {
    id: "contact",
    name: "Contact us",
    emoji: "✉️",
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
    name: "Feedback",
    emoji: "⭐",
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
    name: "Event RSVP",
    emoji: "🎟️",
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
    name: "Job application",
    emoji: "💼",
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
    name: "Quote request",
    emoji: "🧾",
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
    name: "Sign-up",
    emoji: "🌱",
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
];

export default function FormTemplates({ open, onOpenChange, onPick }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Start from a template</DialogTitle>
          <DialogDescription>
            Pick one and its fields appear in the builder, ready to edit, reorder or delete.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {FORM_TEMPLATES.map((template) => (
            <button
              key={template.id}
              type="button"
              onClick={() => onPick(template.schema)}
              className={cn(
                "group flex flex-col items-start gap-1.5 rounded-2xl border border-line bg-surface p-3 text-left",
                "transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-violet/40 hover:shadow-lg"
              )}
            >
              <span className="text-xl transition-transform duration-300 group-hover:scale-110" aria-hidden="true">
                {template.emoji}
              </span>
              <span className="text-sm font-semibold text-ink">{template.name}</span>
              <span className="text-[11px] leading-snug text-ink-muted">{template.description}</span>
              <span className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-brand-violet">
                {template.schema.components.length} fields
              </span>
            </button>
          ))}

          <button
            type="button"
            onClick={() => onPick({ display: "form", components: [] })}
            className="flex flex-col items-start gap-1.5 rounded-2xl border border-dashed border-line bg-canvas p-3 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-violet/40"
          >
            <span className="text-xl" aria-hidden="true">
              ✨
            </span>
            <span className="text-sm font-semibold text-ink">Blank form</span>
            <span className="text-[11px] leading-snug text-ink-muted">Start from nothing and drag in fields.</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}