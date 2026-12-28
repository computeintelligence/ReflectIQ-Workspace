import { createFileRoute } from "@tanstack/react-router";
import BillingPanel from "@/components/billing/BillingPanel";
import PageHero from "@/components/PageHero";

export const Route = createFileRoute("/_authed/billing")({
  ssr: false,
  head: () => ({ meta: [{ title: "Billing — ReflectIQ Workspace" }] }),
  component: BillingPage,
});

function BillingPage() {
  return (
    <div className="w-full space-y-6">
      <PageHero
        lead="Plans and"
        title="billing"
        subtitle="Your storage, AI credits and the plan behind them. Change plan whenever your work grows."
      />
      <BillingPanel />
    </div>
  );
}
