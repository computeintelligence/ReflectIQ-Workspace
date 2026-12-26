import { z } from "zod";

// How an automation behaves as a whole. Kept inside the graph, so a draft, its
// published copy and an exported file all carry them.
export const DEFAULT_SETTINGS = { labels: [], alert: "first", alertEmail: null, overlap: "allow", hourlyLimit: 120 };

export const SettingsSchema = z.object({
  labels: z.array(z.string().trim().min(1).max(24)).max(8),
  alert: z.enum(["first", "every", "off"]),
  alertEmail: z
    .object({ toolkit: z.string().min(1).max(120).regex(/^[a-zA-Z0-9_-]+$/), to: z.string().trim().max(254).email() })
    .nullable(),
  overlap: z.enum(["allow", "skip"]),
  hourlyLimit: z.number().int().min(1).max(120),
});

// Drafts are written by the browser, so a setting that doesn't hold up counts as
// not set instead of reaching the runner.
export function settingsOf(graph) {
  return Object.fromEntries(
    Object.entries(DEFAULT_SETTINGS).map(([name, fallback]) => {
      const { success, data } = SettingsSchema.shape[name].safeParse(graph?.settings?.[name]);
      return [name, success ? data : structuredClone(fallback)];
    })
  );
}
