import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

// Studio helpers: illustrations and a short trailer. Both spend AI credits, so
// they run behind a signed-in caller and accept only bounded input.

const STYLES = {
  watercolour: "Soft watercolour illustration, gentle washes, muted palette, visible paper grain.",
  vector: "Bold flat vector illustration, geometric shapes, confident limited palette.",
  engraving: "Fine vintage engraving, cross-hatching, monochrome ink on cream paper.",
  cinematic: "Cinematic digital painting, dramatic lighting, atmospheric depth.",
  papercut: "Layered paper-cut illustration, tactile depth and soft shadows.",
  lineart: "Minimal single-weight line art with one restrained accent colour.",
};

const ASPECTS = ["1:1", "2:3", "4:5", "9:16", "16:9"];

export const generateBookIllustration = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      prompt: z.string().min(8).max(800),
      style: z.string().max(40).default("watercolour"),
      aspect: z.string().max(8).default("2:3"),
    })
  )
  .handler(async ({ data, context }) => {
    const style = STYLES[data.style] || STYLES.watercolour;
    const aspect = ASPECTS.includes(data.aspect) ? data.aspect : "2:3";

    const result = await (await context.getBackend()).asServiceRole.integrations.Core.GenerateImage({
      prompt: `${data.prompt.trim()}. ${style} Editorial book illustration. No text, no lettering, no watermark.`,
      aspect_ratio: aspect,
    });

    return { url: result?.url || "" };
  });

export const generateBookTrailer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ prompt: z.string().min(8).max(800) }))
  .handler(async ({ data, context }) => {
    const result = await (await context.getBackend()).asServiceRole.integrations.Core.GenerateVideo({
      prompt: `${data.prompt.trim()}. Cinematic book-trailer shot, elegant slow camera move, shallow depth of field, moody lighting. No text, no captions, no lettering.`,
      duration: 6,
      aspect_ratio: "9:16",
      generate_audio: true,
    });

    return { url: result?.url || "" };
  });