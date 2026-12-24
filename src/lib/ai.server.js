import { requireServerEnv } from "@/lib/env.server";
import { getServiceClient } from "@/lib/supabase-admin.server";

// Cloudflare Workers AI is the app's AI provider. Everything here runs on the
// server: the account id and token never reach the browser, and each call is
// made only after the caller has been authenticated.
const CHAT_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";

const SIZES = {
  "1:1": { width: 1024, height: 1024 },
  "2:3": { width: 768, height: 1152 },
  "3:4": { width: 864, height: 1152 },
  "4:5": { width: 896, height: 1120 },
  "9:16": { width: 720, height: 1280 },
  "16:9": { width: 1280, height: 720 },
};

async function aiUrl(path) {
  const account = await requireServerEnv("CLOUDFLARE_ACCOUNT_ID");
  return `https://api.cloudflare.com/client/v4/accounts/${account}/ai/${path}`;
}

async function aiHeaders() {
  const token = await requireServerEnv("CLOUDFLARE_AI_TOKEN");
  return { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
}

async function aiFetch(path, body) {
  const response = await fetch(await aiUrl(path), {
    method: "POST",
    headers: await aiHeaders(),
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success === false) {
    const message = payload?.errors?.[0]?.message || payload?.error?.message || `AI request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return payload;
}

/**
 * One prompt, one answer. Pass `response_json_schema` for a structured reply:
 * the model is constrained to the schema and the parsed object is returned,
 * otherwise the plain text comes back as a string.
 */
export async function invokeLLM({ prompt, response_json_schema, system }) {
  const messages = [];
  if (system) messages.push({ role: "system", content: String(system) });
  messages.push({ role: "user", content: String(prompt ?? "") });

  // Cloudflare's default output cap is small enough to cut a chapter or an idea list mid-sentence,
  // which also breaks a structured reply's JSON, so the room for an answer is asked for explicitly.
  const body = { model: CHAT_MODEL, messages, max_tokens: 4096 };
  if (response_json_schema) {
    body.response_format = { type: "json_schema", json_schema: response_json_schema };
  }

  const payload = await aiFetch("v1/chat/completions", body);
  const content = payload?.choices?.[0]?.message?.content;
  const text = typeof content === "string" ? content : "";
  if (!response_json_schema) return text;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

// Flux returns the PNG as base64; it is stored in the public media bucket and
// the page gets a stable URL it can render and save.
export async function generateImage({ prompt, aspect_ratio = "1:1" }) {
  const size = SIZES[aspect_ratio] || SIZES["1:1"];
  const payload = await aiFetch(`run/${IMAGE_MODEL}`, {
    prompt: String(prompt ?? ""),
    steps: 4,
    ...size,
  });

  const base64 = payload?.result?.image;
  if (!base64) throw new Error("The image service returned nothing.");

  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  const admin = await getServiceClient();
  const path = `generated/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.png`;
  const { error } = await admin.storage.from("media").upload(path, bytes, {
    contentType: "image/png",
    upsert: false,
  });
  if (error) throw new Error(`We couldn't store the image: ${error.message}`);

  const { data } = admin.storage.from("media").getPublicUrl(path);
  return { url: data.publicUrl };
}

// Workers AI has no text-to-video model, so the trailer asks for one and says so
// plainly instead of pretending to render it.
export async function generateVideo() {
  const error = new Error("Video generation isn't available yet. The rest of the studio still works.");
  error.status = 501;
  throw error;
}
