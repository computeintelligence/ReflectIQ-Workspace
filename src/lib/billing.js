// The plans a workspace can be on, and the credit packs it can buy. Shared by the
// browser and the server, so the numbers a person sees and the numbers the AI gate
// enforces are the same ones.

export const PLANS = {
  free: {
    id: "free",
    name: "Free",
    price: 0,
    tagline: "Everything ReflectIQ does, on your own.",
    storageGb: 5,
    credits: 25,
    dailyRequests: 5,
    teams: false,
    features: [
      "5 GB of storage",
      "25 AI credits every 30 days",
      "5 AI requests a day",
      "Every app: documents, sheets, slides, forms, design and PDFs",
      "Your own account details",
    ],
  },
  premium: {
    id: "premium",
    name: "Premium",
    price: 20,
    tagline: "For people who work in ReflectIQ every day.",
    storageGb: 25,
    credits: 100,
    dailyRequests: 36,
    teams: true,
    features: [
      "25 GB of storage",
      "100 AI credits every 30 days",
      "36 AI requests a day",
      "Every app and feature",
      "Teams: invite people and choose their role",
      "Buy more AI credits whenever you need them",
    ],
  },
  ultra: {
    id: "ultra",
    name: "Ultra",
    price: 40,
    tagline: "For organizations running their whole workday here.",
    storageGb: 50,
    credits: 250,
    dailyRequests: 65,
    teams: true,
    features: [
      "50 GB of storage",
      "250 AI credits every 30 days",
      "65 AI requests a day",
      "Every app and feature",
      "Teams: invite people and choose their role",
      "Buy more AI credits whenever you need them",
    ],
  },
};

export const PLAN_ORDER = ["free", "premium", "ultra"];

// Every plan runs in 30-day periods. Upgrading or downgrading starts a fresh
// one; otherwise the allowance rolls over when the period ends.
export const PLAN_PERIOD_DAYS = 30;
export const periodEnd = (start) =>
  new Date(new Date(start || Date.now()).getTime() + PLAN_PERIOD_DAYS * 24 * 60 * 60 * 1000);

export const CREDIT_PACKS = [
  { id: "credits-100", credits: 100, price: 6 },
  { id: "credits-250", credits: 250, price: 12 },
  { id: "credits-500", credits: 500, price: 20 },
];

export const TEAM_ROLES = [
  { id: "admin", label: "Admin", note: "Manages the team, billing and everything in the workspace." },
  { id: "member", label: "Member", note: "Creates and edits their own documents and files." },
  { id: "viewer", label: "Viewer", note: "Reads what the team shares, without changing it." },
];

export const planById = (id) => PLANS[id] || PLANS.free;

export const packById = (id) => CREDIT_PACKS.find((pack) => pack.id === id) || null;

export const storageLimitBytes = (plan) => plan.storageGb * 1024 ** 3;

export const creditAllowance = (plan, extra = 0) => plan.credits + Math.max(0, Number(extra) || 0);

export function formatStorage(bytes) {
  const value = Math.max(0, Number(bytes) || 0);
  if (value >= 1024 ** 3) {
    const gb = value / 1024 ** 3;
    return `${gb.toFixed(gb >= 10 ? 0 : 1)} GB`;
  }
  if (value >= 1024 ** 2) return `${(value / 1024 ** 2).toFixed(1)} MB`;
  if (value >= 1024) return `${Math.round(value / 1024)} KB`;
  return `${Math.round(value)} B`;
}

export const percentUsed = (used, total) => {
  if (!total) return 0;
  return Math.min(100, Math.max(0, Math.round((Number(used) || 0) / total * 100)));
};

export const planPrice = (plan) => (plan.price ? `$${plan.price}` : "Free");
