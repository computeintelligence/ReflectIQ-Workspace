import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { saveAccountDetails } from "@/lib/account-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

// The same form serves onboarding and the profile's details tab: what an individual
// keeps about themselves, or what an organization keeps about the company.

const EMPTY = {
  full_name: "",
  job_title: "",
  phone: "",
  country: "",
  city: "",
  timezone: "",
  company_name: "",
  company_size: "",
  industry: "",
  website: "",
  registration_number: "",
  billing_email: "",
  address: "",
};

const SIZES = ["Just me", "2–10", "11–50", "51–200", "201–1,000", "1,000+"];

function Field({ label, hint, className, children }) {
  return (
    <div className={className}>
      <Label className="mb-1.5 block text-[12.5px] font-medium text-ink">{label}</Label>
      {children}
      {hint && <p className="mt-1 text-[11.5px] text-ink-muted">{hint}</p>}
    </div>
  );
}

const inputClass = "h-11 rounded-xl border-line bg-canvas/50 text-[13.5px]";

export default function AccountForm({ type, account, email, onSaved, submitLabel = "Save details" }) {
  const [values, setValues] = useState(() => {
    const next = { ...EMPTY };
    for (const field of Object.keys(EMPTY)) next[field] = account?.[field] || "";
    return next;
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const bind = (field) => ({
    value: values[field],
    onChange: (event) => setValues((current) => ({ ...current, [field]: event.target.value })),
  });

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (!values.full_name.trim()) {
      setError("Add your full name so people know who this account belongs to.");
      return;
    }
    if (type === "organization" && !values.company_name.trim()) {
      setError("Add your organization's name.");
      return;
    }
    setSaving(true);
    try {
      const saved = await saveAccountDetails({ data: { type, details: values } });
      toast.success(type === "organization" ? "Organization details saved" : "Your details are saved");
      onSaved?.(saved);
    } catch (err) {
      setError(err?.message || "We couldn't save those details. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {type === "organization" ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Organization name">
              <Input {...bind("company_name")} placeholder="Northwind Studio" className={inputClass} />
            </Field>
            <Field label="Company size">
              <Select
                value={values.company_size || undefined}
                onValueChange={(value) => setValues((current) => ({ ...current, company_size: value }))}
              >
                <SelectTrigger className={inputClass}>
                  <SelectValue placeholder="Choose a size" />
                </SelectTrigger>
                <SelectContent>
                  {SIZES.map((size) => (
                    <SelectItem key={size} value={size}>
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Industry">
              <Input {...bind("industry")} placeholder="Design, publishing, education…" className={inputClass} />
            </Field>
            <Field label="Website">
              <Input {...bind("website")} placeholder="northwind.studio" className={inputClass} />
            </Field>
            <Field label="Registration / VAT number" hint="Used on invoices once billing is connected.">
              <Input {...bind("registration_number")} placeholder="Optional" className={inputClass} />
            </Field>
            <Field label="Billing email">
              <Input {...bind("billing_email")} type="email" placeholder={email || "billing@company.com"} className={inputClass} />
            </Field>
            <Field label="Organization phone">
              <Input {...bind("phone")} placeholder="+27 21 000 0000" className={inputClass} />
            </Field>
            <Field label="Country">
              <Input {...bind("country")} placeholder="South Africa" className={inputClass} />
            </Field>
            <Field label="Billing address" className="sm:col-span-2">
              <Textarea {...bind("address")} rows={2} placeholder="Street, city, postal code" className="rounded-xl border-line bg-canvas/50 text-[13.5px]" />
            </Field>
          </div>

          <div className="border-t border-line/70 pt-4">
            <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Account owner</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Your full name">
                <Input {...bind("full_name")} placeholder="Amara Okoye" className={inputClass} />
              </Field>
              <Field label="Your role">
                <Input {...bind("job_title")} placeholder="Founder, operations lead…" className={inputClass} />
              </Field>
              <Field label="City">
                <Input {...bind("city")} placeholder="Lagos" className={inputClass} />
              </Field>
              <Field label="Time zone">
                <Input {...bind("timezone")} placeholder="Africa/Lagos" className={inputClass} />
              </Field>
            </div>
          </div>
        </>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Full name">
            <Input {...bind("full_name")} placeholder="Amara Okoye" className={inputClass} />
          </Field>
          <Field label="Job title" hint="How you introduce yourself on documents.">
            <Input {...bind("job_title")} placeholder="Writer, designer, student…" className={inputClass} />
          </Field>
          <Field label="Phone">
            <Input {...bind("phone")} placeholder="+234 800 000 0000" className={inputClass} />
          </Field>
          <Field label="Country">
            <Input {...bind("country")} placeholder="Nigeria" className={inputClass} />
          </Field>
          <Field label="City">
            <Input {...bind("city")} placeholder="Lagos" className={inputClass} />
          </Field>
          <Field label="Time zone" hint="Dates and reminders follow this.">
            <Input {...bind("timezone")} placeholder="Africa/Lagos" className={inputClass} />
          </Field>
        </div>
      )}

      <p className="text-[11.5px] text-ink-muted">
        {email ? (
          <>
            You sign in with <span className="font-medium text-ink">{email}</span>. That address can't be changed here.
          </>
        ) : (
          "Your sign-in address can't be changed here."
        )}
      </p>

      {error && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-[12.5px] text-destructive">
          {error}
        </p>
      )}

      <Button type="submit" disabled={saving} className="btn-brand h-11 w-full rounded-full text-[13.5px] sm:w-auto sm:px-6">
        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
        {saving ? "Saving…" : submitLabel}
      </Button>
    </form>
  );
}
