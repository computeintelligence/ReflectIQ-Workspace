import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { SelectPill } from "@/components/automations/controls";
import FormDialog, { FIELD } from "@/components/automations/dialogs/FormDialog";
import LabelsInput, { addLabel } from "@/components/automations/dialogs/LabelsInput";
import { AccountField } from "@/components/automations/editor/ConnectedFields";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/lib/AuthContext";
import { saveAutomationSettings } from "@/lib/automation-fns";
import { settingsOf } from "@/lib/automations/settings";

const ALERTS = [["first", "When it starts failing"], ["every", "Every time it fails"], ["off", "Never"]];
const OVERLAPS = [["allow", "Run both side by side"], ["skip", "Skip the new run"]];
const MAILBOX = { name: "toolkit", kind: "mail" };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Field({ label, hint, id, children }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-[13.5px] font-medium text-ink">{label}</label>
      {children}
      {hint && <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-muted">{hint}</p>}
    </div>
  );
}

export default function SettingsDialog({ automation, knownLabels, onClose, onSaved }) {
  const { user } = useAuth();
  const saveCall = useServerFn(saveAutomationSettings);
  const [start] = useState(() => settingsOf(automation.graph));
  const [labels, setLabels] = useState(start.labels);
  const [labelText, setLabelText] = useState("");
  const [alert, setAlert] = useState(start.alert);
  const [byEmail, setByEmail] = useState(Boolean(start.alertEmail));
  const [email, setEmail] = useState(start.alertEmail || { toolkit: "", to: user?.email || "" });
  const [overlap, setOverlap] = useState(start.overlap);
  const [limit, setLimit] = useState(String(start.hourlyLimit));

  const emailing = alert !== "off" && byEmail;
  const hourlyLimit = Number(limit);
  const limitWrong = !Number.isInteger(hourlyLimit) || hourlyLimit < 1 || hourlyLimit > 120;
  const emailWrong = emailing && (!email.toolkit || !EMAIL.test(email.to.trim()));
  const save = useMutation({
    mutationFn: () => {
      const settings = { labels: addLabel(labels, labelText), alert, alertEmail: emailing ? { toolkit: email.toolkit, to: email.to.trim() } : null, overlap, hourlyLimit };
      return saveCall({ data: { id: automation.id, settings } });
    },
    onSuccess: () => {
      toast.success("Settings saved.");
      onSaved();
      onClose();
    },
  });

  return (
    <FormDialog title="Settings" description={automation.name} save={save} disabled={limitWrong || emailWrong} onSubmit={() => save.mutate()} onClose={onClose}>
      <Field label="Labels" id="automation-labels">
        <LabelsInput id="automation-labels" labels={labels} text={labelText} known={knownLabels} onChange={setLabels} onText={setLabelText} />
      </Field>
      <Field label="Tell me when it fails" hint="Alerts appear in your notifications.">
        <SelectPill label="Tell me when it fails" value={alert} onChange={setAlert} options={ALERTS} className="h-10 w-full bg-canvas" />
      </Field>
      {alert !== "off" && (
        <div className="rounded-3xl bg-canvas p-4 ring-1 ring-line/60">
          <label htmlFor="alert-by-email" className="flex items-center justify-between gap-3 text-[13.5px] font-medium text-ink">
            Also send an email
            <Switch id="alert-by-email" checked={byEmail} onCheckedChange={setByEmail} />
          </label>
          {byEmail && (
            <div className="mt-4 space-y-4">
              <Field label="Send from" id="alert-from">
                <AccountField id="alert-from" field={MAILBOX} value={email.toolkit} onChange={(change) => setEmail((current) => ({ ...current, ...change }))} />
              </Field>
              <Field label="Send to" id="alert-to" hint={emailWrong ? "Choose a mailbox and enter a full email address." : ""}>
                <input id="alert-to" type="email" autoComplete="email" maxLength={254} value={email.to} onChange={(event) => setEmail((current) => ({ ...current, to: event.target.value }))} placeholder="you@example.com" className={FIELD} />
              </Field>
            </div>
          )}
        </div>
      )}
      <Field label="If it starts again while still running">
        <SelectPill label="If it starts again while still running" value={overlap} onChange={setOverlap} options={OVERLAPS} className="h-10 w-full bg-canvas" />
      </Field>
      <Field label="Most runs in one hour" id="hourly-limit" hint="Between 1 and 120. This stops a busy trigger from running away.">
        <input id="hourly-limit" type="number" inputMode="numeric" min={1} max={120} value={limit} aria-invalid={limitWrong} onChange={(event) => setLimit(event.target.value)} className={FIELD} />
      </Field>
    </FormDialog>
  );
}
