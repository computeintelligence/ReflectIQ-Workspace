import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getServiceClient } from "@/lib/supabase-admin.server";
import { TEAM_ROLES, packById, planById } from "@/lib/billing";
import { ensureSubscription } from "@/lib/billing.server";

// Everything the account, billing and team screens read or change. Each function
// runs as the signed-in caller and then writes with the service role, so a plan, a
// credit balance or a teammate can never be set from the browser directly.

const ROLE_IDS = TEAM_ROLES.map((role) => role.id);
const PLAN_IDS = ["free", "premium", "ultra"];

const DETAIL_FIELDS = [
  "full_name",
  "job_title",
  "phone",
  "country",
  "city",
  "timezone",
  "company_name",
  "company_size",
  "industry",
  "website",
  "registration_number",
  "billing_email",
  "address",
];

const Details = z.object(
  Object.fromEntries(DETAIL_FIELDS.map((field) => [field, z.string().max(field === "address" ? 400 : 200).default("")])),
);

async function accountFor(admin, userId) {
  const { data } = await admin.from("accounts").select("*").eq("user_id", userId).maybeSingle();
  return data || null;
}

// The plan, the storage in use and the account details — one call for the sidebar
// card, the billing page and the profile.
export const getAccountOverview = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const admin = await getServiceClient();
    const [account, subscription, storage] = await Promise.all([
      accountFor(admin, context.user.id),
      ensureSubscription(context.user.id),
      admin.from("account_storage").select("storage_bytes").eq("user_id", context.user.id).maybeSingle(),
    ]);

    return {
      account,
      subscription: {
        plan: subscription.plan,
        status: subscription.status,
        extra_credits: subscription.extra_credits,
        credits_used: subscription.credits_used,
        requests_today: subscription.requests_today,
        period_start: subscription.period_start,
      },
      storageBytes: Number(storage?.data?.storage_bytes) || 0,
    };
  });

// The onboarding form and the profile's details tab both save through here, so a
// later edit lands on the same record the onboarding created.
export const saveAccountDetails = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ type: z.enum(["individual", "organization"]), details: Details }))
  .handler(async ({ data, context }) => {
    const admin = await getServiceClient();
    const existing = await accountFor(admin, context.user.id);
    const values = { user_id: context.user.id, type: data.type };
    for (const field of DETAIL_FIELDS) values[field] = String(data.details[field] || "").trim();
    values.onboarded_at = existing?.onboarded_at || new Date().toISOString();

    const { data: account, error } = await admin
      .from("accounts")
      .upsert(values, { onConflict: "user_id" })
      .select()
      .single();
    if (error) throw error;

    const subscription = await ensureSubscription(context.user.id);
    if (subscription.account_id !== account.id) {
      await admin.from("subscriptions").update({ account_id: account.id }).eq("id", subscription.id);
    }
    return account;
  });

export const saveAiSettings = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      assistant_name: z.string().max(40).default("ReflectIQ"),
      tone: z.enum(["balanced", "concise", "detailed", "friendly"]).default("balanced"),
      language: z.string().max(40).default("auto"),
      remember_context: z.boolean().default(true),
      cite_sources: z.boolean().default(true),
    }),
  )
  .handler(async ({ data, context }) => {
    const admin = await getServiceClient();
    const account = await accountFor(admin, context.user.id);
    if (!account) throw Object.assign(new Error("Finish setting up your account first."), { status: 400 });
    const { data: updated, error } = await admin
      .from("accounts")
      .update({ ai_settings: data })
      .eq("id", account.id)
      .select()
      .single();
    if (error) throw error;
    return updated;
  });

// Moving plan. Payments are not connected yet, so this records the plan the person
// chose and starts a fresh credit period without charging a card.
export const changePlan = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ plan: z.enum(PLAN_IDS) }))
  .handler(async ({ data, context }) => {
    const admin = await getServiceClient();
    const subscription = await ensureSubscription(context.user.id);
    const { data: updated, error } = await admin
      .from("subscriptions")
      .update({
        plan: data.plan,
        status: "active",
        credits_used: 0,
        period_start: new Date().toISOString(),
      })
      .eq("id", subscription.id)
      .select()
      .single();
    if (error) throw error;
    return updated;
  });

// Credit packs exist on the paid plans; the credits stay with the account even if
// it moves between Premium and Ultra.
export const buyCredits = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ pack: z.string().max(40) }))
  .handler(async ({ data, context }) => {
    const pack = packById(data.pack);
    if (!pack) throw Object.assign(new Error("That credit pack doesn't exist."), { status: 400 });

    const admin = await getServiceClient();
    const subscription = await ensureSubscription(context.user.id);
    const plan = planById(subscription.plan);
    if (plan.id === "free") {
      throw Object.assign(new Error("Credit packs come with Premium and Ultra. Upgrade to buy more."), { status: 400 });
    }

    await admin.from("credit_purchases").insert({
      user_id: context.user.id,
      pack: pack.id,
      credits: pack.credits,
      amount_cents: pack.price * 100,
    });
    const { data: updated, error } = await admin
      .from("subscriptions")
      .update({ extra_credits: subscription.extra_credits + pack.credits })
      .eq("id", subscription.id)
      .select()
      .single();
    if (error) throw error;
    return updated;
  });

export const listTeam = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const admin = await getServiceClient();
    const { data, error } = await admin
      .from("team_members")
      .select("*")
      .eq("owner_id", context.user.id)
      .neq("status", "removed")
      .order("created_date", { ascending: true });
    if (error) throw error;
    return data ?? [];
  });

export const addTeamMember = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      email: z.string().max(160).regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email address."),
      name: z.string().max(120).default(""),
      role: z.enum(ROLE_IDS).default("member"),
    }),
  )
  .handler(async ({ data, context }) => {
    const admin = await getServiceClient();
    const subscription = await ensureSubscription(context.user.id);
    if (!planById(subscription.plan).teams) {
      throw Object.assign(new Error("Teams come with Premium and Ultra. Upgrade to invite people."), { status: 400 });
    }

    const { count } = await admin
      .from("team_members")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", context.user.id)
      .neq("status", "removed");
    if ((count ?? 0) >= 50) {
      throw Object.assign(new Error("A workspace can hold 50 team members."), { status: 400 });
    }

    const account = await accountFor(admin, context.user.id);
    const { data: member, error } = await admin
      .from("team_members")
      .insert({
        owner_id: context.user.id,
        account_id: account?.id || null,
        email: data.email.trim().toLowerCase(),
        name: data.name.trim(),
        role: data.role,
        status: "invited",
      })
      .select()
      .single();
    if (error) {
      if (error.code === "23505") {
        throw Object.assign(new Error("That person is already on the team."), { status: 400 });
      }
      throw error;
    }
    return member;
  });

export const updateTeamMember = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().uuid(), role: z.enum(ROLE_IDS) }))
  .handler(async ({ data, context }) => {
    const admin = await getServiceClient();
    const { data: member, error } = await admin
      .from("team_members")
      .update({ role: data.role })
      .eq("id", data.id)
      .eq("owner_id", context.user.id)
      .select()
      .single();
    if (error) throw error;
    return member;
  });

export const removeTeamMember = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const admin = await getServiceClient();
    const { error } = await admin.from("team_members").delete().eq("id", data.id).eq("owner_id", context.user.id);
    if (error) throw error;
    return true;
  });
