import { requireServerEnv } from "@/lib/env.server";
import { getServiceClient } from "@/lib/supabase-admin.server";
import { languageLabel } from "@/lib/meet";

// Cloudflare Workers AI is the app's AI provider. Everything here runs on the
// server: the account id and token never reach the browser, and each call is
// made only after the caller has been authenticated.
const CHAT_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
// A structured reply needs a model that actually fills a JSON schema: the fast
// chat model answers an empty object under one, which left proofreading with
// nothing to highlight.
const JSON_MODEL = "@cf/openai/gpt-oss-120b";
const IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";
// Speech to text for the meeting transcriber. Whisper reads 99 languages, so a
// call in any of them is transcribed, and a language hint keeps the notes in the
// language the meeting is being written in.
const TRANSCRIBE_MODEL = "@cf/openai/whisper-large-v3-turbo";
const TRANSCRIBE_MAX_BYTES = 8 * 1024 * 1024;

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

  // Cloudflare's default output cap is small enough to cut a long answer mid-sentence,
  // which also breaks a structured reply's JSON, so the room for an answer is asked for explicitly.
  const body = { model: response_json_schema ? JSON_MODEL : CHAT_MODEL, messages, max_tokens: 4096 };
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

/**
 * One turn of a tool-using conversation. The model either answers in words or
 * asks for tools to be run; the caller executes them and calls this again with
 * the results, which is how the assistant reaches a person's connected apps.
 */
export async function chatWithTools({ messages, tools }) {
  const payload = await aiFetch("v1/chat/completions", {
    model: CHAT_MODEL,
    messages,
    tools,
    max_tokens: 2048,
  });
  return payload?.choices?.[0]?.message || null;
}

// A PDF or Word file carries no readable words without a parser, so an uploaded
// document is turned into Markdown by Workers AI before any model reads it. The
// conversion runs here, on the stored bytes: the file itself stays private.
const DOCUMENT_BUCKETS = ["media", "files"];
const DOCUMENT_MAX_BYTES = 20 * 1024 * 1024;

// The converter lists a PDF's internals before its words; that block is noise in
// a document, and so is a leading heading that only repeats the file's name.
function cleanMarkdown(markdown, name) {
  let text = String(markdown || "");
  const metadata = text.search(/^#{1,6}\s*Metadata\s*$/m);
  if (metadata !== -1) {
    const rest = text.slice(metadata).replace(/^[^\n]*\n/, "");
    const nextHeading = rest.search(/^#{1,6}\s/m);
    text = text.slice(0, metadata) + (nextHeading === -1 ? "" : rest.slice(nextHeading));
  }

  const base = String(name || "").replace(/\.[^.]+$/, "").trim();
  const firstHeading = /^#{1,6}\s*(.+?)\s*$/m.exec(text.trim());
  // The converter titles a file with its own name, extension included.
  const headingText = firstHeading ? firstHeading[1].replace(/\.[^.]+$/, "").trim() : "";
  if (base && headingText.toLowerCase() === base.toLowerCase()) {
    text = text.trim().slice(firstHeading[0].length);
  }

  return text.replace(/^\s*\n/, "").trim();
}

export async function documentToMarkdown({ bytes, name = "document", mime = "" }) {
  if (!bytes?.byteLength) throw new Error("That file is empty.");
  if (bytes.byteLength > DOCUMENT_MAX_BYTES) throw new Error("That file is too large to read. Try one under 20 MB.");

  const account = await requireServerEnv("CLOUDFLARE_ACCOUNT_ID");
  const token = await requireServerEnv("CLOUDFLARE_AI_TOKEN");

  const form = new FormData();
  form.append("files", new Blob([bytes], { type: mime || "application/octet-stream" }), name);

  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/tomarkdown`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success === false) {
    const message = payload?.errors?.[0]?.message || `We couldn't read that document (${response.status}).`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return cleanMarkdown(payload?.result?.[0]?.data, name);
}

// Reads one of this workspace's stored files back as Markdown. The caller has
// already established that the visitor owns the file.
export async function readStoredDocument(fileUri) {
  const [bucket, ...rest] = String(fileUri || "").split("/");
  const path = rest.join("/");
  if (!DOCUMENT_BUCKETS.includes(bucket) || !path) throw new Error("That file isn't in this workspace.");

  const admin = await getServiceClient();
  const { data, error } = await admin.storage.from(bucket).download(path);
  if (error || !data) throw new Error("We couldn't read that file.");

  const bytes = new Uint8Array(await data.arrayBuffer());
  return documentToMarkdown({ bytes, name: path.split("/").pop(), mime: data.type || "" });
}

// One slice of a meeting's audio, read back as words. The caller has already
// established who is signed in; the audio itself is never stored.
//
// The spoken language is detected from the audio rather than assumed, so a call
// held in several languages is understood whatever the notes language is. When
// what was said isn't in the language the notes are kept in, it is translated
// into it — English when English is chosen, and the same for every language.
export async function transcribeAudio({ bytes, language }) {
  const target = String(language || "").toLowerCase();
  if (!bytes?.byteLength) return { text: "", language: target, translated: false };
  if (bytes.byteLength > TRANSCRIBE_MAX_BYTES) throw new Error("That piece of audio is too long to transcribe.");

  let binary = "";
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }

  const payload = await aiFetch(`run/${TRANSCRIBE_MODEL}`, {
    audio: btoa(binary),
    task: "transcribe",
    // Silence between sentences otherwise comes back as invented words.
    vad_filter: true,
  });

  const result = payload?.result || {};
  const text = String(result.text || "").trim();
  const spoken = String(result.transcription_info?.language || "").toLowerCase();
  const sameLanguage = !target || !spoken || spoken.split("-")[0] === target.split("-")[0];
  if (!text || sameLanguage) return { text, language: spoken || target, translated: false };

  const translated = await invokeLLM({
    system:
      "You translate meeting speech into the language you are asked for. Reply with the translation only: no notes, no quotation marks, no language names.",
    prompt: `Translate this meeting transcript into ${languageLabel(target)}. Keep names, numbers and meaning exactly as they are.\n\n${text}`,
  });

  return {
    text: String(translated || text).trim(),
    language: spoken,
    translated: true,
  };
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
