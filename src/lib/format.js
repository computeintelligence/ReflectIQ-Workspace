// Small display helpers shared across the workspace.
export function relativeTime(iso) {
  if (!iso) return "Not opened yet";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "Not opened yet";
  const minutes = Math.round((Date.now() - then) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatBytes(bytes) {
  if (!bytes) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value < 10 && unit > 0 ? 1 : 0)} ${units[unit]}`;
}

export function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

// The one word a greeting uses from a workspace or a person's name.
export function firstWord(name) {
  const clean = String(name || "").trim();
  if (!clean) return "there";
  return clean.split(/\s+/)[0];
}

export function firstName(user) {
  const name = user?.full_name?.trim();
  if (name) return name.split(/\s+/)[0];
  return user?.email?.split("@")[0] || "there";
}
