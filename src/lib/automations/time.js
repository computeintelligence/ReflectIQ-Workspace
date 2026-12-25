// Moments as people say them. Only rendered in the browser (ssr is off there).
export function ago(iso) {
  if (!iso) return "";
  const seconds = Math.round((Date.now() - new Date(iso)) / 1000);
  if (Math.abs(seconds) < 45) return seconds < 0 ? "in a moment" : "just now";
  const format = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const steps = [["day", 86400], ["hour", 3600], ["minute", 60]];
  const [unit, size] = steps.find(([, length]) => Math.abs(seconds) >= length) || ["minute", 60];
  return format.format(-Math.round(seconds / size), unit);
}

export const moment = (iso, timeZone) =>
  new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone });

export function lasted(ms) {
  if (ms === null || ms === undefined) return "";
  if (ms < 1000) return `${ms} ms`;
  return ms < 60000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.floor(ms / 60000)} min ${Math.round((ms % 60000) / 1000)} s`;
}
