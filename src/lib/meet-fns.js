import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { transcribeAudio } from "@/lib/ai.server";
import { saveMeetingNotes } from "@/lib/meet-notes.server";

// The meeting's AI transcriber. Audio is read slice by slice while the call runs,
// and the finished notes are written into the workspace's own storage so they are
// still there after everyone has left the room.

const ChunkInput = z.object({
  audio: z.string().min(1).max(3_000_000),
  language: z.string().max(10).default(""),
});

// One slice of speech, read back as words. The caller is signed in, and the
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
    return transcribeAudio({ bytes, language: data.language });
  });

const SaveInput = z.object({
  roomId: z.string().min(1).max(60),
  title: z.string().max(160).default(""),
  language: z.string().max(10).default(""),
  startedAt: z.string().max(40),
  endedAt: z.string().max(40),
  lines: z
    .array(z.object({ at: z.string().max(40), text: z.string().max(2000), author: z.string().max(80).default("") }))
    .min(1)
    .max(600),
});

export const saveMeetingTranscript = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(SaveInput)
  .handler(async ({ data, context }) =>
    saveMeetingNotes({ user: context.user, backend: await context.getBackend(), data })
  );
