// Server-side environment values. On Cloudflare Workers the values come from the
// Worker's bindings (vars and secrets); anywhere else they come from process.env.
// Only server modules may import this file.
export async function serverEnv(name) {
  try {
    const mod = await import("cloudflare:workers");
    const value = mod?.env?.[name];
    if (value !== undefined && value !== null && value !== "") return value;
  } catch {
    // Not running inside workerd: fall through to process.env.
  }
  return typeof process !== "undefined" ? process.env?.[name] : undefined;
}

export async function requireServerEnv(name) {
  const value = await serverEnv(name);
  if (!value) throw new Error(`${name} is not configured.`);
  return value;
}
