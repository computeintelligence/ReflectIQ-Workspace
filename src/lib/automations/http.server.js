import { StepError } from "@/lib/automations/step-error.server";

// Calls to addresses people type in. Only public https addresses are reachable,
// redirects are checked like the first address, and answers are size-limited.
const MAX_BYTES = 256 * 1024;
const TIMEOUT_MS = 20000;
const MAX_REDIRECTS = 3;
const PRIVATE_NAME = /(^|\.)(localhost|local|internal|intranet|lan|home|corp)$/i;

function checkedUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new StepError("That isn't a complete web address. Start it with https://");
  }
  if (url.protocol !== "https:") throw new StepError("Only https:// addresses can be called.");
  if (url.username || url.password) throw new StepError("Put credentials in a header, not in the address.");
  const host = url.hostname.replace(/\.$/, "");
  // Raw IP addresses are refused outright, which covers every private range.
  if (/^[\d.]+$/.test(host) || host.startsWith("[") || !host.includes(".") || PRIVATE_NAME.test(host)) {
    throw new StepError("That address isn't on the public web.");
  }
  return url;
}

async function readLimited(response) {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw new StepError("The answer was larger than 256 KB. Ask the API for less at a time.");
    }
    text += decoder.decode(value, { stream: true });
  }
}

export async function callHttp({ method, url: address, headers, body }) {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  let url = checkedUrl(address);
  let sent;
  try {
    sent = new Headers(headers);
  } catch {
    throw new StepError("One of the headers has characters that aren't allowed.");
  }
  if (body !== undefined && !sent.has("content-type")) sent.set("content-type", "application/json");

  for (let hop = 0; ; hop += 1) {
    const response = await fetch(url, { method, headers: sent, body, redirect: "manual", signal });
    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      if (method !== "GET") throw new StepError("That address redirects elsewhere. Use the final address.");
      if (hop >= MAX_REDIRECTS) throw new StepError("That address redirects too many times.");
      const next = checkedUrl(new URL(location, url).toString());
      // Keys meant for one site are never handed to another.
      if (next.host !== url.host) sent = new Headers();
      url = next;
      continue;
    }

    const text = await readLimited(response);
    let data = text;
    try {
      data = JSON.parse(text);
    } catch {
      // Not JSON: the text itself is the answer.
    }
    if (!response.ok) {
      const error = new Error(`The address answered ${response.status}. ${text.slice(0, 200)}`.trim());
      // 4xx means the request itself is wrong; only "slow down" is worth repeating.
      error.fatal = response.status < 500 && response.status !== 429;
      throw error;
    }
    return { status: response.status, data };
  }
}
