import { useState } from "react";
import { Check, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { buyCredits, changePlan } from "@/lib/account-fns";
import { CREDIT_PACKS, PLAN_ORDER, PLANS, formatStorage, percentUsed, periodEnd, planPrice } from "@/lib/billing";
import { useAccount } from "@/hooks/useAccount";
import { cn } from "@/lib/utils";

// Plans, the current plan's allowance and the credit packs — shared by the billing
// page and the profile's billing tab. Payments are not connected yet, so a change
// here records the plan without charging a card.

function Meter({ label, value, total, note }) {
  const percent = percentUsed(value, total);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[12px] font-medium text-ink">{label}</p>
        <p className="text-[11.5px] tabular-nums text-ink-muted">{note}</p>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={Math.round(percent)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn("h-full rounded-full transition-[width]", percent >= 90 && "bg-destructive")}
          style={{
            width: `${percent}%`,
            backgroundImage:
              percent >= 90 ? undefined : "linear-gradient(90deg, hsl(var(--brand-violet)) 0%, hsl(var(--brand-button-end)) 100%)",
          }}
        />
      </div>
    </div>
  );
}

function PlanButton({ state, busy, onClick }) {
  if (state === "current") {
    return (
      <span className="flex h-10 items-center justify-center rounded-full bg-muted text-[12.5px] font-medium text-ink-muted">
        Your plan
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className={cn(
        "flex h-10 items-center justify-center gap-2 rounded-full text-[12.5px] font-medium transition-colors disabled:opacity-60",
        state === "upgrade" ? "btn-brand" : "border border-line text-ink hover:border-ink/25",
      )}
    >
      {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
      {state === "upgrade" ? "Upgrade" : "Switch to this plan"}
    </button>
  );
}

export default function BillingPanel() {
  const { plan, subscription, storageBytes, storageLimit, creditsUsed, creditsTotal, requestsToday, refresh } = useAccount();
  const [busy, setBusy] = useState("");

  const renews = subscription?.period_start
    ? periodEnd(subscription.period_start).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      })
    : null;

  const choose = async (id) => {
    setBusy(id);
    try {
      await changePlan({ data: { plan: id } });
      await refresh();
      toast.success(`You're on the ${PLANS[id].name} plan`);
    } catch (error) {
      toast.error(error?.message || "We couldn't change your plan.");
    } finally {
      setBusy("");
    }
  };

  const addCredits = async (pack) => {
    setBusy(pack.id);
    try {
      await buyCredits({ data: { pack: pack.id } });
      await refresh();
      toast.success(`${pack.credits} AI credits added`);
    } catch (error) {
      toast.error(error?.message || "We couldn't add those credits.");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="space-y-4">
      <section className="rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">Current plan</p>
            <p className="mt-1 flex items-baseline gap-2 font-display text-[26px] font-medium tracking-[-0.02em] text-ink">
              {plan.name}
              <span className="text-[13px] font-normal text-ink-muted">{plan.price ? `$${plan.price} / 30 days` : "Free forever"}</span>
            </p>
            <p className="mt-1 text-[12.5px] text-ink-muted">{plan.tagline}</p>
          </div>
          <span className="rounded-full bg-canvas px-3 py-1 text-[11.5px] font-medium text-ink ring-1 ring-line/60">
            {renews ? `Credits renew ${renews}` : "Credits renew every 30 days"}
          </span>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <Meter
            label="Storage"
            value={storageBytes}
            total={storageLimit}
            note={`${formatStorage(storageBytes)} of ${plan.storageGb} GB`}
          />
          <Meter label="AI credits" value={creditsUsed} total={creditsTotal} note={`${creditsUsed} of ${creditsTotal} used`} />
          <Meter
            label="Today's AI requests"
            value={requestsToday}
            total={plan.dailyRequests}
            note={`${requestsToday} of ${plan.dailyRequests}`}
          />
        </div>
      </section>

      <div className="grid gap-3 lg:grid-cols-3">
        {PLAN_ORDER.map((id) => {
          const item = PLANS[id];
          const current = item.id === plan.id;
          const upgrade = PLAN_ORDER.indexOf(id) > PLAN_ORDER.indexOf(plan.id);
          return (
            <section
              key={id}
              className={cn(
                "flex flex-col rounded-3xl bg-surface p-5 shadow-soft ring-1",
                current ? "ring-2 ring-ink/70" : "ring-line/60",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[15px] font-medium text-ink">{item.name}</h3>
                {current && <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-white">Current</span>}
              </div>
              <p className="mt-2 font-display text-[28px] font-medium tracking-[-0.02em] text-ink">
                {planPrice(item)}
                {item.price > 0 && <span className="text-[12.5px] font-normal text-ink-muted"> / 30 days</span>}
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-ink-muted">{item.tagline}</p>
              <ul className="mt-4 flex-1 space-y-1.5">
                {item.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-[12.5px] leading-relaxed text-ink">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" strokeWidth={2} aria-hidden="true" />
                    {feature}
                  </li>
                ))}
              </ul>
              <div className="mt-5">
                <PlanButton state={current ? "current" : upgrade ? "upgrade" : "switch"} busy={busy === id} onClick={() => choose(id)} />
              </div>
            </section>
          );
        })}
      </div>

      {plan.id !== "free" && (
        <section className="rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60 sm:p-6">
          <div className="flex items-start gap-2">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.7} aria-hidden="true" />
            <div>
              <h2 className="text-[15px] font-medium text-ink">Add more AI credits</h2>
              <p className="mt-1 text-[12.5px] leading-relaxed text-ink-muted">
                Your plan's credits refresh every 30 days. Credits you buy stay on the account until they're used.
              </p>
            </div>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {CREDIT_PACKS.map((pack) => (
              <div key={pack.id} className="rounded-2xl bg-canvas/60 p-4 ring-1 ring-line/60">
                <p className="text-[18px] font-medium tabular-nums text-ink">{pack.credits}</p>
                <p className="text-[11.5px] text-ink-muted">extra credits</p>
                <button
                  type="button"
                  onClick={() => addCredits(pack)}
                  disabled={Boolean(busy)}
                  className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-full border border-line text-[12.5px] font-medium text-ink transition-colors hover:border-ink/25 disabled:opacity-60"
                >
                  {busy === pack.id && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  Buy for ${pack.price}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <p className="px-1 text-[11.5px] leading-relaxed text-ink-muted">
        Card payments are being connected. Until then a plan change or a credit pack applies to your account straight away and no
        card is charged.
      </p>
    </div>
  );
}
