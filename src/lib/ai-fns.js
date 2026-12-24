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
      prompt: `You are a meticulous line editor and developmental editor reviewing one chapter of a book.

Chapter title: ${data.title || "(untitled)"}

Read the chapter and respond with:
- summary: two or three encouraging but specific sentences on what works and what to fix first.
- score: a number from 0 to 100 for how ready this chapter is to publish.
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
      prompt: `You are a precise copy editor checking one chapter before it is published.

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

const KIT_INPUT = z.object({
  title: z.string().max(200).default(""),
  genre: z.string().max(40).default(""),
  blurb: z.string().max(2000).default(""),
  keywords: z.string().max(300).default(""),
  notes: z.string().max(1000).default(""),
});

const KIT_SCHEMA = {
  type: "object",
  properties: {
    tagline: { type: "string" },
    blurb: { type: "string" },
    captions: { type: "array", items: { type: "string" } },
    hashtags: { type: "string" },
    email_subject: { type: "string" },
    email_body: { type: "string" },
  },
  required: ["tagline", "blurb", "captions", "hashtags", "email_subject", "email_body"],
};

// A launch kit for one book: short copy an author can paste into a store, a
// social post or a newsletter. Drafts only — nothing is posted anywhere.
export const generateLaunchKit = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(KIT_INPUT)
  .handler(async ({ data, context }) => {
    const result = await (await context.getBackend()).asServiceRole.integrations.Core.InvokeLLM({
      prompt: `You are a book-marketing copywriter. Write launch copy for the book described below.

Book title: ${data.title || "(untitled)"}
Genre: ${data.genre || "unspecified"}
Existing description: ${data.blurb || "(none yet)"}
Keywords: ${data.keywords || "(none)"}
Author notes: ${data.notes || "(none)"}

Respond with:
- tagline: one line under 12 words that could sit under the title.
- blurb: a store description of 60 to 110 words in the author's genre voice.
- captions: exactly three social captions, each under 220 characters, each with a different angle (the hook, the reader's feeling, the author's note).
- hashtags: one line of 6 relevant hashtags separated by spaces.
- email_subject: a newsletter subject line under 60 characters.
- email_body: a 90-word newsletter note announcing the book.

Never invent reviews, awards, sales figures or quotes from real people. No emojis.`,
      response_json_schema: KIT_SCHEMA,
    });

    const text = (value) => (typeof value === "string" ? value.trim() : "");

    if (typeof result === "string") {
      return { tagline: "", blurb: result, captions: [], hashtags: "", email_subject: "", email_body: "" };
    }

    return {
      tagline: text(result?.tagline),
      blurb: text(result?.blurb),
      captions: Array.isArray(result?.captions) ? result.captions.slice(0, 3).map(text).filter(Boolean) : [],
      hashtags: text(result?.hashtags),
      email_subject: text(result?.email_subject),
      email_body: text(result?.email_body),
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

const IDEA_KINDS = ["concept", "character", "plot", "title", "theme"];

const BRAINSTORM_INPUT = z.object({
  title: z.string().max(200).default(""),
  genre: z.string().max(40).default(""),
  premise: z.string().max(2000).default(""),
  notes: z.string().max(1000).default(""),
});

const BRAINSTORM_SCHEMA = {
  type: "object",
  properties: {
    ideas: {
      type: "array",
      // Without a floor the model is free to answer with an empty list, which it does.
      minItems: 3,
      items: {
        type: "object",
        properties: {
          kind: { type: "string" },
          text: { type: "string" },
        },
        required: ["kind", "text"],
      },
    },
  },
  required: ["ideas"],
};

// Brainstorming for the planner. Ideas come back as suggestions only — the
// author keeps the ones they want, and nothing is written until they do.
export const brainstormBookIdeas = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(BRAINSTORM_INPUT)
  .handler(async ({ data, context }) => {
    const result = await (await context.getBackend()).asServiceRole.integrations.Core.InvokeLLM({
      prompt: `You are a book editor brainstorming with an author at the planning stage.

Book title: ${data.title || "(untitled)"}
Genre: ${data.genre || "unspecified"}
Premise: ${data.premise || "(none yet)"}
Author notes: ${data.notes || "(none)"}

Give eight distinct, concrete ideas for this book, covering every kind below at least once:
- "concept": a fresh angle or hook for the whole book
- "character": someone worth following, with one telling detail
- "plot": a turn, complication or scene that could carry a chapter
- "title": an alternative title with a one-line reason
- "theme": what the book is really about

Rules: each idea is one or two sentences, specific to this book (no generic writing advice), and never says it came from an AI.`,
      response_json_schema: BRAINSTORM_SCHEMA,
    });

    if (typeof result === "string" || !Array.isArray(result?.ideas)) return { ideas: [] };

    return {
      ideas: result.ideas
        .filter((idea) => idea?.text)
        .slice(0, 10)
        .map((idea) => ({
          kind: IDEA_KINDS.includes(String(idea.kind)) ? String(idea.kind) : "concept",
          text: String(idea.text).trim(),
        })),
    };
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