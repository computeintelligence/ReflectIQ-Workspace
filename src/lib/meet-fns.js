import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { transcribeAudio } from "@/lib/ai.server";
import { saveMeetingNotes } from "@/lib/meet-notes.server";

// The meeting's AI transcriber. Audio is read sentence by sentence while the call runs,
// and the finished notes are written into the workspace's own storage so they are
// still there after everyone has left the room.

const Language = z
  .string()
  .regex(/^[a-z]{0,3}$/)
  .default("");

const ChunkInput = z.object({
  audio: z.string().min(1).max(3_000_000),
  // What the notes are written in, what is being spoken, and what was last heard.
  language: Language,
  spoken: Language,
  hint: Language,
  voicedMs: z.number().min(0).max(120_000).default(0),
});

// One utterance, read back as words. The caller is signed in, and the
// audio exists only for the length of this call.
export const transcribeMeetingChunk = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(ChunkInput)
  .handler(async ({ data }) => {
    let bytes;
    try {
      bytes = Uint8Array.from(atob(data.audio), (char) => char.charCodeAt(0));
    } catch {
      throw new Error("That piece of audio couldn't be read.");
    }
    return transcribeAudio({ ...data, bytes });
  });

const MAX_LINES = 5000;
const MAX_NOTES_CHARS = 4_000_000;

const SaveInput = z.object({
  roomId: z.string().min(1).max(60),
  title: z.string().max(160).default(""),
  language: Language,
  startedAt: z.string().max(40),
  endedAt: z.string().max(40),
  timeZone: z.string().max(60).default("UTC"),
  lines: z
    .array(
      z.object({
        at: z.string().max(40),
        text: z.string().max(2000),
        original: z.string().max(2000).default(""),
        author: z.string().max(80).default(""),
      })
    )
    .min(1)
    .max(MAX_LINES)
    .refine(
      (lines) => lines.reduce((sum, line) => sum + line.text.length + line.original.length, 0) <= MAX_NOTES_CHARS,
      "These notes are too long to save."
    ),
});

export const saveMeetingTranscript = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(SaveInput)
  .handler(async ({ data, context }) =>
    saveMeetingNotes({ user: context.user, backend: await context.getBackend(), data })
  );
