import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { saveAiSettings } from "@/lib/account-fns";
import { useAccount } from "@/hooks/useAccount";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

// How the assistant behaves for this account. Saved on the account record, so the
// same answers follow the person from one device to another.

const DEFAULTS = {
  assistant_name: "ReflectIQ",
  tone: "balanced",
  language: "auto",
  remember_context: true,
  cite_sources: true,
};

const TONES = [
  { id: "balanced", label: "Balanced", note: "Clear and thorough." },
  { id: "concise", label: "Concise", note: "Short answers, no preamble." },
  { id: "detailed", label: "Detailed", note: "Explains the reasoning." },
  { id: "friendly", label: "Friendly", note: "Warm and encouraging." },
];

const LANGUAGES = ["auto", "English", "French", "German", "Portuguese", "Spanish", "Arabic"];

export default function AiSettingsPanel() {
  const { account, plan, creditsUsed, creditsTotal, requestsToday, refresh } = useAccount();
  const [values, setValues] = useState(DEFAULTS);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (account?.ai_settings) setValues({ ...DEFAULTS, ...account.ai_settings });
  }, [account]);

  const save = async () => {
    setSaving(true);
    try {
      await saveAiSettings({ data: values });
      await refresh();
      toast.success("Assistant settings saved");
    } catch (error) {
      toast.error(error?.message || "We couldn't save those settings.");
    } finally {
      setSaving(false);
    }
  };

  const set = (field) => (value) => setValues((current) => ({ ...current, [field]: value }));

  return (
    <div className="space-y-4">
      <section className="rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-medium text-ink">AI agent</h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-ink-muted">
              How ReflectIQ introduces itself and answers while you work.
            </p>
          </div>
          <span className="rounded-full bg-canvas px-3 py-1 text-[11.5px] font-medium text-ink ring-1 ring-line/60">
            {creditsUsed} of {creditsTotal} credits used
          </span>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="assistant-name" className="mb-1.5 block text-[12.5px] font-medium text-ink">
              Assistant name
            </Label>
            <Input
              id="assistant-name"
              value={values.assistant_name}
              onChange={(event) => set("assistant_name")(event.target.value)}
              className="h-11 rounded-xl border-line bg-canvas/50 text-[13.5px]"
            />
          </div>
          <div>
            <Label className="mb-1.5 block text-[12.5px] font-medium text-ink">
              Answer style
            </Label>
            <Select value={values.tone} onValueChange={set("tone")}>
              <SelectTrigger className="h-11 rounded-xl border-line bg-canvas/50 text-[13.5px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TONES.map((tone) => (
                  <SelectItem key={tone.id} value={tone.id}>
                    {tone.label} — {tone.note}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="mb-1.5 block text-[12.5px] font-medium text-ink">
              Language
            </Label>
            <Select value={values.language} onValueChange={set("language")}>
              <SelectTrigger className="h-11 rounded-xl border-line bg-canvas/50 text-[13.5px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((language) => (
                  <SelectItem key={language} value={language}>
                    {language === "auto" ? "Match what I write in" : language}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-3 pt-1">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[12.5px] font-medium text-ink">Remember the conversation</p>
                <p className="text-[11.5px] text-ink-muted">Keep earlier turns in context.</p>
              </div>
              <Switch checked={values.remember_context} onCheckedChange={set("remember_context")} aria-label="Remember the conversation" />
            </div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[12.5px] font-medium text-ink">Cite your sources</p>
                <p className="text-[11.5px] text-ink-muted">Point at the file or chapter it used.</p>
              </div>
              <Switch checked={values.cite_sources} onCheckedChange={set("cite_sources")} aria-label="Cite sources" />
            </div>
          </div>
        </div>

        <Button onClick={save} disabled={saving} className="btn-brand mt-5 h-11 rounded-full px-5 text-[13px]">
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
          {saving ? "Saving…" : "Save assistant settings"}
        </Button>
      </section>

      <section className="rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-medium text-ink">Today's allowance</h2>
            <p className="mt-1 text-[12.5px] text-ink-muted">
              {requestsToday} of {plan.dailyRequests} AI requests used on the {plan.name} plan.
            </p>
          </div>
          <Link to="/billing" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line px-4 text-[12.5px] font-medium text-ink transition-colors hover:border-ink/25">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
            {plan.id === "ultra" ? "Manage plan" : "Upgrade"}
          </Link>
        </div>
      </section>
    </div>
  );
}
