// What the assistant already knows about the person it works for: the account
// they onboarded with, the workspace on screen, their brand kit and how they
// asked it to answer. Read on the server so no personal detail has to travel
// from the browser, and kept short so it sharpens an answer instead of burying it.

import { getServiceClient } from "@/lib/supabase-admin.server";

const HEX = /^#[0-9a-f]{6}$/i;
const clean = (value, max = 160) => String(value || "").replace(/\s+/g, " ").trim().slice(0, max);

const TONES = {
  balanced: "balanced — clear, warm and professional",
  concise: "concise — short and to the point",
  detailed: "detailed — thorough, with the reasoning spelled out",
  friendly: "friendly — relaxed and encouraging",
};

export function brandLine(brand) {
  if (!brand || typeof brand !== "object") return "";
  const colors = (Array.isArray(brand.colors) ? brand.colors : [])
    .map((color) => String(color))
    .filter((color) => HEX.test(color))
    .slice(0, 6);
  const heading = clean(brand.heading, 24);
  const body = clean(brand.body, 24);
  if (!colors.length && !heading && !body) return "";

  const parts = [];
  if (colors.length) parts.push(`brand colours ${colors.join(", ")}`);
  if (heading) parts.push(`a ${heading} heading typeface mood`);
  if (body) parts.push(`a ${body} body typeface mood`);
  return `Their brand kit: ${parts.join(", ")}.`;
}

// The person and the workspace, as facts the model can use by name.
export async function profileContext(userId, { workspaceId, brand } = {}) {
  const lines = [];

  try {
    const admin = await getServiceClient();
    const [accountResult, workspaceResult] = await Promise.all([
      admin
        .from("accounts")
        .select("type,full_name,job_title,company_name,company_size,industry,website,city,country,timezone,ai_settings")
        .eq("user_id", userId)
        .maybeSingle(),
      workspaceId
        ? admin.from("workspaces").select("name,type").eq("id", workspaceId).eq("user_id", userId).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    const account = accountResult?.data;
    const workspace = workspaceResult?.data;

    if (workspace?.name) {
      lines.push(
        `They are working in the workspace "${clean(workspace.name, 80)}" (${
          workspace.type === "organization" ? "an organization" : "a personal workspace"
        }).`,
      );
    }

    if (account?.type === "organization") {
      const company = clean(account.company_name, 120) || clean(workspace?.name, 120);
      lines.push(`Their account is an organization${company ? ` called ${company}` : ""}.`);
      if (account.industry) lines.push(`Industry: ${clean(account.industry, 80)}.`);
      if (account.company_size) lines.push(`Team size: ${clean(account.company_size, 40)}.`);
      if (account.website) lines.push(`Website: ${clean(account.website, 160)}.`);
      if (account.full_name) {
        lines.push(
          `The person signed in is ${clean(account.full_name, 80)}${
            account.job_title ? `, ${clean(account.job_title, 80)}` : ""
          }.`,
        );
      }
    } else if (account) {
      lines.push(`Their account is personal, for ${clean(account.full_name, 80) || "one person"}.`);
      if (account.job_title) lines.push(`They work as ${clean(account.job_title, 80)}.`);
      if (account.company_name) lines.push(`Their company is ${clean(account.company_name, 120)}.`);
      if (account.industry) lines.push(`Industry: ${clean(account.industry, 80)}.`);
      if (account.website) lines.push(`Website: ${clean(account.website, 160)}.`);
    }

    const place = [clean(account?.city, 60), clean(account?.country, 60)].filter(Boolean).join(", ");
    if (place) lines.push(`Based in ${place}${account?.timezone ? ` (${clean(account.timezone, 60)})` : ""}.`);

    const settings = account?.ai_settings || {};
    if (settings.tone && TONES[settings.tone]) lines.push(`Preferred tone: ${TONES[settings.tone]}.`);
    if (settings.language && settings.language !== "auto") lines.push(`Answer in ${clean(settings.language, 40)}.`);
    if (settings.assistant_name) lines.push(`They call the assistant ${clean(settings.assistant_name, 40)}.`);
    if (settings.cite_sources === false) lines.push("They do not want sources cited.");
  } catch {
    // A missing account simply means less context, never a failed answer.
  }

  const brandKit = brandLine(brand);
  if (brandKit) lines.push(brandKit);
  return lines.join("\n");
}
