import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const TextInput = z.object({
  title: z.string().max(200).default(""),
  text: z.string().min(40).max(20000),
});

const REVIEW_SCHEMA = {
  type: "object",
  properties: {
    summary: { type: "string" },
    score: { type: "number" },
    issues: {
      type: "array",
      items: {
        type: "object",
        properties: {
          type: { type: "string" },
          quote: { type: "string" },
          note: { type: "string" },
        },
        required: ["type", "quote", "note"],
      },
    },
  },
  required: ["summary", "score", "issues"],
};

export const reviewChapterText = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(TextInput)
  .handler(async ({ data, context }) => {
    const result = await (await context.getBackend()).asServiceRole.integrations.Core.InvokeLLM({
      prompt: `You are a meticulous line editor and developmental editor reviewing one chapter of a document.

Chapter title: ${data.title || "(untitled)"}

Read the chapter and respond with:
- summary: two or three encouraging but specific sentences on what works and what to fix first.
- score: a number from 0 to 100 for how ready this chapter is to share.
- issues: between 3 and 8 concrete issues. Each has a type ("clarity", "grammar", "pacing", "repetition" or "structure"), a quote copied verbatim from the chapter (maximum 20 words), and a note of one sentence explaining the fix. Never invent a quote — only quote text that appears in the chapter. If the chapter is too short to find many issues, return fewer.

Chapter:
${data.text}`,
      response_json_schema: REVIEW_SCHEMA,
    });

    if (typeof result === "string") {
      return { summary: result, score: 0, issues: [] };
    }

    return {
      summary: String(result?.summary || ""),
      score: Number.isFinite(Number(result?.score)) ? Math.max(0, Math.min(100, Math.round(Number(result.score)))) : 0,
      issues: Array.isArray(result?.issues)
        ? result.issues.slice(0, 12).map((issue) => ({
            type: String(issue?.type || "clarity"),
            quote: String(issue?.quote || ""),
            note: String(issue?.note || ""),
          }))
        : [],
    };
  });

const CheckInput = z.object({
  title: z.string().max(200).default(""),
  text: z.string().min(20).max(20000),
});

const CHECK_SCHEMA = {
  type: "object",
  properties: {
    issues: {
      type: "array",
      items: {
        type: "object",
        properties: {
          type: { type: "string" },
          original: { type: "string" },
          suggestion: { type: "string" },
          note: { type: "string" },
        },
        required: ["type", "original", "suggestion", "note"],
      },
    },
  },
  required: ["issues"],
};

// A copy-edit pass in the style of a grammar checker: every issue carries the
// exact span to replace and its correction, so a fix can be applied in one tap.
export const checkChapterText = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(CheckInput)
  .handler(async ({ data, context }) => {
    const result = await (await context.getBackend()).asServiceRole.integrations.Core.InvokeLLM({
      prompt: `You are a precise copy editor checking one chapter before it is shared.

Chapter title: ${data.title || "(untitled)"}

Find only real, fixable problems:
- spelling mistakes and typos
- grammar errors (agreement, tense, wrong word)
- punctuation and capitalisation
- repeated words and phrasing a reader would stumble on

Rules:
- "original" must be copied exactly, character for character, from the chapter, and must be short: the smallest span that contains the problem (usually one to six words).
- "suggestion" must be the corrected replacement for exactly that span, keeping the author's meaning and voice.
- "note" is one short sentence explaining the fix.
- "type" is one of "spelling", "grammar", "punctuation", "style" or "repetition".
- Return at most 12 issues, most important first. If the chapter is clean, return an empty list.
- Never quote text that does not appear in the chapter.

Chapter:
${data.text}`,
      response_json_schema: CHECK_SCHEMA,
    });

    if (typeof result === "string" || !Array.isArray(result?.issues)) return { issues: [] };

    return {
      issues: result.issues
        .filter((issue) => issue?.original && typeof issue.suggestion === "string")
        .slice(0, 12)
        .map((issue) => ({
          type: String(issue.type || "style"),
          original: String(issue.original),
          suggestion: String(issue.suggestion),
          note: String(issue.note || ""),
        })),
    };
  });

export const polishChapterText = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(TextInput)
  .handler(async ({ data, context }) => {
    const text = await (await context.getBackend()).asServiceRole.integrations.Core.InvokeLLM({
      prompt: `Rewrite the following chapter to make it clearer and better paced, fixing grammar and repetition while keeping the author's voice, meaning and structure exactly as they are. Keep any Markdown formatting (headings, lists, emphasis). Do not add new scenes, characters or facts. Return only the rewritten chapter text, with no commentary, no title and no preamble.

Chapter title: ${data.title || "(untitled)"}

Chapter:
${data.text}`,
    });

    return { text: typeof text === "string" ? text.trim() : "" };
  });

const PDF_INPUT = z.object({
  file_uri: z.string().min(10).max(2000),
  filename: z.string().max(200).default(""),
});

// A PDF carries no readable text without a document parser, so the model reads
// the file and hands its words back as Markdown for the composer.
export const convertPdfToMarkdown = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(PDF_INPUT)
  .handler(async ({ data, context }) => {
    const text = await (await context.getBackend()).asServiceRole.integrations.Core.InvokeLLM({
      prompt: `Transcribe the attached PDF document into Markdown, verbatim.

Rules:
- Keep every word of the document in its original order. Never summarise, shorten, rewrite or add anything.
- Use "# " for the document or chapter title, "## " for subheadings, "- " for bullet lists and "> " for quotes.
- Leave out page numbers, running headers, footers and watermarks.
- Return only the transcribed document: no commentary, no preamble, no closing note.`,
      file_urls: [data.file_uri],
    });

    return { text: typeof text === "string" ? text.trim() : "" };
  });