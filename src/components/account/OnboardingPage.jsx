import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Building2, Check, Sparkles, UserRound } from "lucide-react";
import AccountForm from "@/components/account/AccountForm";
import BrandLogo from "@/components/BrandLogo";
import { useAccount } from "@/hooks/useAccount";
import { useAuth } from "@/lib/AuthContext";
import { planById } from "@/lib/billing";
import { cn } from "@/lib/utils";

// First run: choose whether this is a personal account or an organization's, then
// fill in the details that belong to that choice. The same record is what the
// profile edits later, so nothing is asked twice.

const TYPES = [
  {
    id: "individual",
    label: "Individual",
    icon: UserRound,
    blurb: "For your own work — documents, decks, designs and the assistant, under your name.",
    points: ["Personal details only", "Everything on the Free plan to start", "Upgrade whenever you need more"],
  },
  {
    id: "organization",
    label: "Organization",
    icon: Building2,
    blurb: "For a company or a team, with the company's details and a place for teammates.",
    points: ["Company details and billing contact", "Team seats with roles", "One workspace for everyone"],
  },
];

function Step({ number, label, active, done }) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={cn(
          "grid h-6 w-6 place-items-center rounded-full text-[11.5px] font-semibold",
          done && "bg-ink text-white",
          active && !done && "bg-white text-ink ring-1 ring-line",
          !active && !done && "bg-muted text-ink-muted",
        )}
      >
        {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : number}
      </span>
      <span className={cn("text-[12.5px]", active || done ? "font-medium text-ink" : "text-ink-muted")}>{label}</span>
    </div>
  );
}

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { account, loading } = useAccount();
  const [type, setType] = useState(null);
  const [saved, setSaved] = useState(null);
  const free = planById("free");

  // Already set up: the onboarding is not a second profile page.
  useEffect(() => {
    if (!loading && account && !saved) navigate({ to: "/home", replace: true });
  }, [account, loading, navigate, saved]);

  if (saved) {
    const firstName = (saved.full_name || "").split(" ")[0] || (saved.company_name || "");
    return (
      <main className="grid min-h-[100svh] place-items-center bg-canvas px-4 py-10">
        <section className="w-full max-w-[520px] rounded-[28px] bg-surface p-6 text-center shadow-soft ring-1 ring-line/60 sm:p-9">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-ink text-white">
            <Check className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
          </span>
          <h1 className="mt-5 font-display text-[26px] font-medium tracking-[-0.02em] text-ink">
            {firstName ? `You're set up, ${firstName}` : "You're set up"}
          </h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-ink-muted">
            Your {saved.type === "organization" ? "organization" : "account"} is on the {free.name} plan: {free.storageGb} GB of
            storage, {free.credits} AI credits a month and {free.dailyRequests} AI requests a day.
          </p>
          <div className="mt-5 rounded-2xl bg-canvas/70 px-4 py-3 text-left text-[12.5px] text-ink-muted ring-1 ring-line/60">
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
            className="btn-brand mt-6 inline-flex h-11 items-center gap-2 rounded-full px-6 text-[13.5px] font-medium"
          >
            Enter your workspace
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-[100svh] bg-canvas">
      <div aria-hidden="true" className="shell-backdrop pointer-events-none fixed inset-0" />
      <div className="relative mx-auto flex min-h-[100svh] w-full max-w-[980px] flex-col px-4 py-6 sm:px-6 sm:py-10">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <BrandLogo size={28} showMark={false} />
            <span className="pl-px text-[9.5px] font-medium uppercase leading-none tracking-[0.22em] text-ink-muted">Workspace</span>
          </div>
          <div className="flex items-center gap-4">
            <Step number={1} label="Account type" active={!type} done={Boolean(type)} />
            <span aria-hidden="true" className="h-px w-5 bg-line" />
            <Step number={2} label="Your details" active={Boolean(type)} done={false} />
          </div>
        </header>

        <div className="flex flex-1 items-center py-8">
          {!type ? (
            <section className="w-full">
              <h1 className="max-w-[620px] font-display text-[30px] font-medium leading-[1.1] tracking-[-0.02em] text-ink sm:text-[40px]">
                How will you use ReflectIQ?
              </h1>
              <p className="mt-3 max-w-[540px] text-[14px] leading-relaxed text-ink-muted">
                This decides what we ask next — your own details, or your organization's. You can change it later from your
                profile.
              </p>

              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                {TYPES.map(({ id, label, icon: Icon, blurb, points }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setType(id)}
                    className="group rounded-[24px] bg-surface p-5 text-left shadow-soft ring-1 ring-line/60 transition-all hover:-translate-y-0.5 hover:ring-ink/25 sm:p-6"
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
            </section>
          ) : (
            <section className="w-full rounded-[26px] bg-surface p-5 shadow-soft ring-1 ring-line/60 sm:p-7">
              <button
                type="button"
                onClick={() => setType(null)}
                className="mb-4 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-muted hover:text-ink"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Choose a different account type
              </button>
              <h1 className="font-display text-[24px] font-medium tracking-[-0.02em] text-ink sm:text-[28px]">
                {type === "organization" ? "Tell us about your organization" : "Tell us about you"}
              </h1>
              <p className="mt-2 max-w-[560px] text-[13.5px] leading-relaxed text-ink-muted">
                {type === "organization"
                  ? "These details appear on your workspace and on invoices. Only what you fill in is stored."
                  : "Only personal details — no company information. You can change any of it later."}
              </p>
              <div className="mt-6">
                <AccountForm type={type} email={user?.email} onSaved={(account) => setSaved(account)} submitLabel="Finish setup" />
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
