import { Bell, CalendarClock, GraduationCap, PartyPopper } from "lucide-react";
import { Field, INPUT, NumberField, TextField, Toggle } from "@/components/forms/builder/controls";

function Card({ icon: Icon, title, text, children }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-soft">
      <div className="mb-4 flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-violet/10 text-brand-violet"><Icon className="h-[18px] w-[18px]" aria-hidden="true" /></span>
        <div>
          <h2 className="text-[15px] font-bold text-ink">{title}</h2>
          <p className="text-[12.5px] text-ink-muted">{text}</p>
        </div>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

// Stored as an exact moment, shown in the author's own time.
const toLocal = (iso) => {
  if (!iso) return "";
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const toIso = (value) => (value ? new Date(value).toISOString() : "");

export default function SettingsPanel({ settings, setSettings }) {
  const quiz = settings.quiz || {};
  const when = (key, label) => (
    <Field label={label}>
      <input type="datetime-local" value={toLocal(settings[key])} onChange={(event) => setSettings({ [key]: toIso(event.target.value) })} className={INPUT} />
    </Field>
  );
  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 px-4 py-6">
      <Card icon={CalendarClock} title="Taking answers" text="Choose when the form is open, and when it stops.">
        <Toggle label="Accept answers" hint="Turn off to close the form right away" checked={!settings.closed} onChange={(on) => setSettings({ closed: !on })} />
        <div className="grid gap-3 sm:grid-cols-2">
          {when("openAt", "Opens on (optional)")}
          {when("closeAt", "Closes on (optional)")}
        </div>
        <NumberField label="Stop after this many answers (optional)" min="1" value={settings.limit} onChange={(limit) => setSettings({ limit })} />
        <TextField label="Message when closed" value={settings.closedText} onChange={(closedText) => setSettings({ closedText })} placeholder="This form isn't taking answers any more." />
      </Card>
      <Card icon={PartyPopper} title="After they submit" text="What people see once their answers are in.">
        <TextField label="Submit button" value={settings.submitLabel} onChange={(submitLabel) => setSettings({ submitLabel })} placeholder="Submit" />
        <TextField label="Thank-you title" value={settings.thankTitle} onChange={(thankTitle) => setSettings({ thankTitle })} placeholder="Your response has been recorded" />
        <TextField label="Thank-you message" area value={settings.thankText} onChange={(thankText) => setSettings({ thankText })} hint="Use a field name such as {question1} to repeat an answer." />
        <TextField label="Send them to a web page instead (optional)" type="url" value={settings.redirectUrl} onChange={(redirectUrl) => setSettings({ redirectUrl })} placeholder="https://example.com/thanks" hint={settings.redirectUrl && !/^https?:\/\//i.test(settings.redirectUrl) ? "Start the address with https://" : undefined} />
        <Toggle label="Offer to send another response" checked={settings.allowAnother} onChange={(allowAnother) => setSettings({ allowAnother })} />
      </Card>
      <Card icon={GraduationCap} title="Quiz" text="Give questions points and a right answer.">
        <Toggle label="Score this form" hint="Set points on each question, in its settings" checked={quiz.on} onChange={(on) => setSettings({ quiz: { ...quiz, on } })} />
        {quiz.on && <Toggle label="Show people their score" checked={quiz.showScore !== false} onChange={(showScore) => setSettings({ quiz: { ...quiz, showScore } })} />}
      </Card>
      <Card icon={Bell} title="Notifications" text="Know when an answer arrives.">
        <Toggle label="Notify me of new answers" hint="Appears in your workspace notifications. For email or Slack, build an automation." checked={settings.notify} onChange={(notify) => setSettings({ notify })} />
      </Card>
    </div>
  );
}
