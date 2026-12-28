import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAccountOverview } from "@/lib/account-fns";
import { creditAllowance, planById, storageLimitBytes } from "@/lib/billing";

// The account, plan and storage in use, shared by the sidebar card, the billing
// page, the profile and the assistant's upgrade prompt: one query, one fetch.
export const accountQuery = queryOptions({
  queryKey: ["account", "overview"],
  queryFn: () => getAccountOverview(),
  staleTime: 30_000,
});

export function useAccount() {
  const query = useQuery(accountQuery);
  const subscription = query.data?.subscription;
  const plan = planById(subscription?.plan);
  const storageBytes = query.data?.storageBytes || 0;
  const storageLimit = storageLimitBytes(plan);

  return {
    loading: query.isPending,
    error: query.error,
    account: query.data?.account || null,
    subscription: subscription || null,
    plan,
    storageBytes,
    storageLimit,
    storagePercent: storageLimit ? Math.min(100, (storageBytes / storageLimit) * 100) : 0,
    creditsUsed: subscription?.credits_used || 0,
    creditsTotal: creditAllowance(plan, subscription?.extra_credits),
    requestsToday: subscription?.requests_today || 0,
    needsOnboarding: !query.isPending && !query.error && !query.data?.account,
    refresh: () => query.refetch(),
  };
}

export function useAccountRefresh() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["account", "overview"] });
}
