import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { profileContext } from "@/lib/ai-context.server";

// The studio's AI helpers. Both spend AI credits, so they need a signed-in
// caller and bounded input. When the model can't answer, a plain fallback keeps
// the studio working instead of failing the whole action.

const SCENES_SCHEMA = {
  type: "object",
  properties: {
    scenes: {
      type: "array",
      items: {
        type: "object",
        properties: {
          caption: { type: "string" },
          keywords: { type: "string" },
        },
        required: ["caption", "keywords"],
      },
    },
  },
  required: ["scenes"],
};

const ASSIST_SCHEMA = {
  type: "object",
  properties: {
    reply: { type: "string" },
    lines: { type: "array", items: { type: "string" } },
  },
  required: ["reply", "lines"],
};

function fallbackScenes(prompt, count) {
  const sentences = String(prompt)
    .split(/(?<=[.!?])\s+|\n+|,\s+|\s+and\s+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 6);
  const pool = sentences.length ? sentences : [String(prompt).trim()];
  return Array.from({ length: count }, (_, index) => {
    const caption = pool[index % pool.length].replace(/\s+/g, " ").slice(0, 70);
    return { caption, keywords: caption };
  });
}

export const planStoryboard = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      prompt: z.string().min(8).max(1500),
      scenes: z.number().int().min(2).max(8),
    })
  )
  .handler(async ({ data, context }) => {
    try {
      const result = await (await context.getBackend()).asServiceRole.integrations.Core.InvokeLLM({
        system:
          "You are a video editor planning a short social video. Reply with a storyboard only: each scene has a short on-screen caption (at most 9 words, no hashtags) and a few plain keywords describing the footage to show (for example: ocean waves beach sunset).",
        prompt: `Write exactly ${data.scenes} scenes for this video idea:\n\n${data.prompt}`,
        response_json_schema: SCENES_SCHEMA,
      });
      const scenes = Array.isArray(result?.scenes)
        ? result.scenes
            .slice(0, data.scenes)
            .map((scene) => ({
              caption: String(scene?.caption || "").slice(0, 120),
              keywords: String(scene?.keywords || scene?.caption || "").slice(0, 120),
            }))
            .filter((scene) => scene.caption)
        : [];
      if (scenes.length) return { scenes, ai: true };
    } catch {
      // The plain storyboard below keeps the studio moving.
    }
    return { scenes: fallbackScenes(data.prompt, data.scenes), ai: false };
  });

export const studioAssist = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      prompt: z.string().min(2).max(1200),
      context: z.string().max(2500).default(""),
      brand: z
        .object({
          colors: z.array(z.string().max(9)).max(6).default([]),
          heading: z.string().max(24).default(""),
          body: z.string().max(24).default(""),
        })
        .optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const profile = await profileContext(context.user.id, { brand: data.brand });
    const result = await (await context.getBackend()).asServiceRole.integrations.Core.InvokeLLM({
      system:
        `You are the assistant inside a video and image design studio. Help with scripts, captions, headlines, hooks and creative direction. Be concise and practical. In \`reply\` write a short helpful answer. In \`lines\` put the exact on-screen text lines the person could add to their design (each under 12 words), or an empty array when the request isn't about text for the design.${
          profile ? `\n\nWho you are working for — use these facts and never invent others:\n${profile}` : ""
        }`,
      prompt: `Current design: ${data.context || "empty"}\n\nRequest: ${data.prompt}`,
      response_json_schema: ASSIST_SCHEMA,
    });
    if (typeof result === "string") return { reply: result, lines: [] };
    return {
      reply: String(result?.reply || "").slice(0, 2000),
      lines: Array.isArray(result?.lines) ? result.lines.slice(0, 8).map((line) => String(line).slice(0, 140)) : [],
    };
  });
