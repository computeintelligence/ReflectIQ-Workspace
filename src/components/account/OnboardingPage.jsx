import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Building2, Check, Loader2, Sparkles, UserRound } from "lucide-react";
import { toast } from "sonner";
import AccountForm from "@/components/account/AccountForm";
import BrandLogo from "@/components/BrandLogo";
import { useAccount, useAccountRefresh } from "@/hooks/useAccount";
import { changePlan } from "@/lib/account-fns";
import { useAuth } from "@/lib/AuthContext";
import { PLANS, PLAN_ORDER, planById, planPrice } from "@/lib/billing";
import { cn } from "@/lib/utils";

// First run: choose whether this is a personal account or an organization's, fill
// in the details that belong to that choice, then pick the plan to start on. The
// same record is what the profile edits later, so nothing is asked twice.

const TYPES = [
  {
    id: "individual",
    label: "Individual",
    icon: UserRound,
    blurb: "For your own work — documents, decks, designs and the assistant, under your name.",
    points: ["Personal details only", "Every app on one plan", "Upgrade whenever you need more"],
  },
  {
    id: "organization",
    label: "Organization",
    icon: Building2,
    blurb: "For a company or a team, with the company's details and a place for teammates.",
    points: ["Company details and billing contact", "Team seats with roles", "One workspace for everyone"],
  },
];

const PLAN_POINTS = {
  free: "Everything ReflectIQ does, for one person, free forever.",
  premium: "More storage, more AI and a team to work with.",
  ultra: "The biggest allowance, for a whole organization.",
};

function Step({ number, label, active, done }) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={cn(
          "grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11.5px] font-semibold",
          done && "bg-ink text-white",
          active && !done && "bg-white text-ink ring-1 ring-line",
          !active && !done && "bg-muted text-ink-muted",
        )}
      >
        {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : number}
      </span>
      <span className={cn("hidden text-[12.5px] sm:inline", active || done ? "font-medium text-ink" : "text-ink-muted")}>{label}</span>
    </div>
  );
}

function PlanChoice({ id, chosen, onChoose }) {
  const plan = PLANS[id];
  const on = chosen === id;
  return (
    <button
      type="button"
      onClick={() => onChoose(id)}
      aria-pressed={on}
      className={cn(
        "flex flex-col rounded-3xl bg-surface p-4 text-left shadow-soft ring-1 transition-all hover:-translate-y-0.5 sm:p-5",
        on ? "ring-2 ring-ink/70" : "ring-line/60 hover:ring-ink/25",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[15px] font-medium text-ink">{plan.name}</p>
        <span
          className={cn(
            "grid h-5 w-5 place-items-center rounded-full border",
            on ? "border-ink bg-ink text-white" : "border-line text-transparent",
          )}
        >
          <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-1.5 font-display text-[24px] font-medium tracking-[-0.02em] text-ink">
        {planPrice(plan)}
        {plan.price > 0 && <span className="text-[12px] font-normal text-ink-muted"> / 30 days</span>}
      </p>
      <p className="mt-1 text-[12.5px] leading-relaxed text-ink-muted">{PLAN_POINTS[plan.id]}</p>
      <ul className="mt-3 space-y-1.5">
        {[`${plan.storageGb} GB of storage`, `${plan.credits} AI credits every 30 days`, `${plan.dailyRequests} AI requests a day`, plan.teams ? "Teams with roles" : "Your own account details"].map((line) => (
          <li key={line} className="flex items-start gap-2 text-[12.5px] leading-relaxed text-ink-muted">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" strokeWidth={2} aria-hidden="true" />
            {line}
          </li>
        ))}
      </ul>
    </button>
  );
}

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { account, loading } = useAccount();
  const [type, setType] = useState(null);
  const [draft, setDraft] = useState(null);
  const [plan, setPlan] = useState("free");
  const [saved, setSaved] = useState(null);
  const [saving, setSaving] = useState(false);
  const refreshAccount = useAccountRefresh();
  const decided = useRef(false);

  // Already set up: the onboarding is not a second profile page. This is decided
  // once, on the first answer, so saving the details mid-flow never bounces out.
  useEffect(() => {
    if (loading || decided.current) return;
    decided.current = true;
    if (account) navigate({ to: "/home", replace: true });
  }, [account, loading, navigate]);

  const finish = async () => {
    setSaving(true);
    try {
      if (plan !== "free") await changePlan({ data: { plan } });
      // The workspace reads this same query: refresh it before handing over, or
      // the shell sends the new account straight back to onboarding.
      await refreshAccount();
      setSaved({ ...draft, plan });
    } catch (error) {
      toast.error(error?.message || "We couldn't set that plan up.");
    } finally {
      setSaving(false);
    }
  };

  const step = saved ? 3 : draft ? 2 : type ? 1 : 0;
  const chosenPlan = planById(saved?.plan || plan);

  return (
    <main className="min-h-[100svh] bg-canvas">
      <div aria-hidden="true" className="shell-backdrop pointer-events-none fixed inset-0" />
      <div className="relative mx-auto flex min-h-[100svh] w-full max-w-[1040px] flex-col px-3 py-3 sm:px-6 sm:py-8">
        <div className="shell-window flex min-h-0 flex-1 flex-col rounded-[28px] p-2 sm:rounded-[32px] sm:p-4">
          <header className="flex flex-wrap items-center justify-between gap-3 px-2 pb-3 pt-1 sm:px-3">
            <div className="flex flex-col gap-0.5">
              <BrandLogo size={26} showMark={false} />
              <span className="pl-px text-[9.5px] font-medium uppercase leading-none tracking-[0.22em] text-ink-muted">Workspace</span>
            </div>
            <div className="flex items-center gap-3">
              <Step number={1} label="Account type" active={step === 0} done={step > 0} />
              <span aria-hidden="true" className="h-px w-4 bg-line" />
              <Step number={2} label="Your details" active={step === 1} done={step > 1} />
              <span aria-hidden="true" className="h-px w-4 bg-line" />
              <Step number={3} label="Your plan" active={step === 2} done={step > 2} />
            </div>
          </header>

          <div className="shell-page flex min-h-0 flex-1 flex-col overflow-hidden rounded-[22px] px-4 py-6 sm:rounded-[26px] sm:px-8 sm:py-9">
            {saved ? (
              <div className="mx-auto flex w-full max-w-[560px] flex-1 flex-col justify-center text-center">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-ink text-white">
                  <Check className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
                </span>
                <h1 className="mt-5 font-display text-[26px] font-medium tracking-[-0.02em] text-ink">
                  {saved.full_name ? `You're set up, ${saved.full_name.split(" ")[0]}` : "You're set up"}
                </h1>
                <p className="mt-2 text-[13.5px] leading-relaxed text-ink-muted">
                  Your {saved.type === "organization" ? "organization" : "account"} is on the {chosenPlan.name} plan:{" "}
                  {chosenPlan.storageGb} GB of storage, {chosenPlan.credits} AI credits every 30 days and{" "}
                  {chosenPlan.dailyRequests} AI requests a day.
                </p>
                <div className="mt-5 rounded-2xl bg-surface px-4 py-3 text-left text-[12.5px] text-ink-muted ring-1 ring-line/60">
                  <p className="flex items-center gap-2 font-medium text-ink">
                    <Sparkles className="h-4 w-4 text-ink-muted" strokeWidth={1.7} aria-hidden="true" />
                    What to do next
                  </p>
                  <p className="mt-1.5 leading-relaxed">
                    Start a document, ask the assistant something, or look at the plans when you need more room.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate({ to: "/home" })}
                  className="btn-brand mx-auto mt-6 inline-flex h-11 items-center gap-2 rounded-full px-6 text-[13.5px] font-medium"
                >
                  Enter your workspace
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : draft ? (
              <div className="mx-auto w-full max-w-[900px]">
                <button
                  type="button"
                  onClick={() => setDraft(null)}
                  className="mb-4 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-muted hover:text-ink"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Back to your details
                </button>
                <h1 className="font-display text-[24px] font-medium tracking-[-0.02em] text-ink sm:text-[30px]">Choose your plan</h1>
                <p className="mt-2 max-w-[560px] text-[13.5px] leading-relaxed text-ink-muted">
                  Start free, or take a bigger allowance now. You can move between plans at any time from Billing.
                </p>

                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                  {PLAN_ORDER.map((id) => (
                    <PlanChoice key={id} id={id} chosen={plan} onChoose={setPlan} />
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <p className="max-w-[440px] text-[11.5px] leading-relaxed text-ink-muted">
                    Card payments are being connected. Until then the plan you pick applies straight away and no card is charged.
                  </p>
                  <button
                    type="button"
                    onClick={finish}
                    disabled={saving}
                    className="btn-brand inline-flex h-11 items-center gap-2 rounded-full px-6 text-[13.5px] font-medium disabled:opacity-60"
                  >
                    {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    Continue with {chosenPlan.name}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : !type ? (
              <div className="mx-auto w-full max-w-[900px]">
                <h1 className="max-w-[620px] font-display text-[28px] font-medium leading-[1.1] tracking-[-0.02em] text-ink sm:text-[38px]">
                  How will you use ReflectIQ?
                </h1>
                <p className="mt-3 max-w-[540px] text-[14px] leading-relaxed text-ink-muted">
                  This decides what we ask next — your own details, or your organization's. You can change it later from your
                  profile.
                </p>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {TYPES.map(({ id, label, icon: Icon, blurb, points }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setType(id)}
                      className="group rounded-3xl bg-surface p-5 text-left shadow-soft ring-1 ring-line/60 transition-all hover:-translate-y-0.5 hover:ring-ink/25 sm:p-6"
                    >
                      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-canvas text-ink ring-1 ring-line/60">
                        <Icon className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
                      </span>
                      <p className="mt-4 flex items-center gap-1.5 text-[16px] font-medium text-ink">
                        {label}
                        <ArrowRight className="h-4 w-4 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" aria-hidden="true" />
                      </p>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-ink-muted">{blurb}</p>
                      <ul className="mt-4 space-y-1.5">
                        {points.map((point) => (
                          <li key={point} className="flex items-start gap-2 text-[12.5px] text-ink-muted">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" strokeWidth={2} aria-hidden="true" />
                            {point}
                          </li>
                        ))}
                      </ul>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mx-auto w-full max-w-[820px]">
                <button
                  type="button"
                  onClick={() => setType(null)}
                  className="mb-4 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-muted hover:text-ink"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Choose a different account type
                </button>
                <h1 className="font-display text-[24px] font-medium tracking-[-0.02em] text-ink sm:text-[30px]">
                  {type === "organization" ? "Tell us about your organization" : "Tell us about you"}
                </h1>
                <p className="mt-2 max-w-[560px] text-[13.5px] leading-relaxed text-ink-muted">
                  {type === "organization"
                    ? "These details appear on your workspace and on invoices. Only what you fill in is stored."
                    : "Only personal details — no company information. You can change any of it later."}
                </p>
                <div className="mt-6">
                  <AccountForm type={type} email={user?.email} onSaved={(created) => setDraft(created)} submitLabel="Continue to plans" />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
