import { z } from "zod";
import { STEPS } from "@/lib/automations/catalog";
import { MAX_STEPS } from "@/lib/automations/graph";
import { SettingsSchema } from "@/lib/automations/settings";

// The shape a workflow must have when it comes from outside: from the browser to
// the server, or out of a file somebody imports.
const NodeId = z.string().min(1).max(60);

export const GraphSchema = z.object({
  nodes: z
    .array(
      z.object({
        id: NodeId,
        position: z.object({ x: z.number().finite(), y: z.number().finite() }),
        data: z.object({
          kind: z.enum(Object.keys(STEPS)),
          key: z.string().max(60).regex(/^[a-z][a-z0-9_]*$/),
          label: z.string().max(80),
          config: z.record(z.string(), z.any()),
          disabled: z.boolean().optional(),
          retries: z.number().int().min(0).max(3).optional(),
          onError: z.enum(["stop", "continue"]).optional(),
        }),
      })
    )
    .max(MAX_STEPS),
  edges: z.array(z.object({ id: z.string().max(200), source: NodeId, target: NodeId, sourceHandle: z.string().max(60).nullish() })).max(200),
  settings: SettingsSchema.optional(),
});
