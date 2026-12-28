import { getServiceClient } from "@/lib/supabase-admin.server";
import { creditAllowance, planById } from "@/lib/billing";

// The AI allowance, enforced where every signed-in AI call passes: the backend's
// service-role Core (see src/lib/auth-middleware.js). A request counts against the
// plan's daily limit; the credits it spends count against the monthly allowance
// plus anything bought on top. Background jobs with no visitor behind them skip
// both, because they belong to no person's allowance.

export const AI_COST = { text: 1, image: 5, video: 20 };

const utcDay = () => new Date().toISOString().slice(0, 10);
const monthStart = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
};

const allowanceError = (message, status) => Object.assign(new Error(message), { status });

// The account's subscription row, created on first use, with the monthly credit
// balance and the daily request counter rolled over when their period has passed.
export async function ensureSubscription(userId) {
  const admin = await getServiceClient();
  const { data: found } = await admin.from("subscriptions").select("*").eq("user_id", userId).maybeSingle();
  let subscription = found;
  if (!subscription) {
    const { data: created, error } = await admin.from("subscriptions").insert({ user_id: userId }).select().single();
    if (error) throw error;
    subscription = created;
  }

  const patch = {};
  if (new Date(subscription.period_start).getTime() < new Date(monthStart()).getTime()) {
    patch.period_start = new Date().toISOString();
    patch.credits_used = 0;
  }
  if (subscription.usage_day !== utcDay()) {
    patch.usage_day = utcDay();
    patch.requests_today = 0;
  }
  if (!Object.keys(patch).length) return subscription;

  const { data: updated, error } = await admin.from("subscriptions").update(patch).eq("id", subscription.id).select().single();
  if (error) throw error;
  return updated;
}

export async function assertAiAllowed(userId) {
  const subscription = await ensureSubscription(userId);
  const plan = planById(subscription.plan);
  const allowance = creditAllowance(plan, subscription.extra_credits);

  if (subscription.requests_today >= plan.dailyRequests) {
    throw allowanceError(
      `You've used today's ${plan.dailyRequests} AI requests on the ${plan.name} plan. Upgrade for a higher daily limit.`,
      429,
    );
  }
  if (subscription.credits_used >= allowance) {
    throw allowanceError(
      `You've used all ${allowance} AI credits on the ${plan.name} plan. Upgrade or buy more credits to keep going.`,
      402,
    );
  }
  return subscription;
}

export async function recordAiUse(userId, credits = AI_COST.text) {
  const admin = await getServiceClient();
  const subscription = await ensureSubscription(userId);
  const { error } = await admin
    .from("subscriptions")
    .update({
      credits_used: subscription.credits_used + credits,
      requests_today: subscription.requests_today + 1,
    })
    .eq("id", subscription.id);
  if (error) throw error;
}
