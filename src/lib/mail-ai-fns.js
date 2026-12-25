import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

// The writing assistant on the Email page: one proofreading pass that names the
// exact span to replace, and a handful of rewrites. Both work on the message the
// person has typed and nothing else — no mailbox content ever leaves the server.

const ACTIONS = ["improve", "shorten", "expand", "formal", "friendly"];

const BRIEF = {
  improve:
    "Rewrite the message so it reads clearly and naturally: fix grammar and clumsy phrasing, keep every fact, name and figure exactly as it is, and keep the writer's voice.",
  shorten:
    "Shorten the message to its essentials. Keep every fact, name, figure and question, drop padding and repetition, and keep it polite.",
  expand:
    "Expand the message with one or two short sentences of useful, plausible detail that fit what the writer already said. Never invent facts, names, figures, dates or promises — if nothing can be added honestly, tighten the wording instead.",
  formal:
    "Rewrite the message in a professional, formal register suitable for a work email: no slang, no contractions, still warm and plain rather than stiff.",
  friendly:
    "Rewrite the message in a warm, friendly, conversational register suitable for a colleague you know well, without losing any information.",
};

const TextInput = z.object({
  text: z.string().min(2).max(8000),
  action: z.enum(ACTIONS),
});

// A quota or a rate limit is the one failure the writer can actually act on, so
// it is said in words rather than passed through as the provider's own error.
function friendly(problem) {
  const message = String(problem?.message || "");
  if (/allocation|quota|429|rate limit|neurons/i.test(message)) {
    return Object.assign(new Error("The writing assistant is out of AI credits for today. Try again later."), { status: 429 });
  }
  return problem;
}

export const rewriteMailText = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(TextInput)
  .handler(async ({ data, context }) => {
    try {
      const answer = await (await context.getBackend()).asServiceRole.integrations.Core.InvokeLLM({
        prompt: `${BRIEF[data.action]}

Return only the rewritten message, ready to send: no preamble, no commentary, no quotation marks around it, and no subject line. Keep the writer's paragraph breaks and any line breaks that separate a greeting or a sign-off.

Message:
${data.text}`,
      });
      const text = typeof answer === "string" ? answer.trim() : "";
      if (!text) throw new Error("The writing assistant came back empty. Try again.");
      return { text };
    } catch (problem) {
      throw friendly(problem);
    }
  });

const ISSUE_SCHEMA = {
  type: "object",
  properties: {
    corrected: { type: "string" },
    issues: {
      type: "array",
      items: {
        type: "object",
        properties: {
          original: { type: "string" },
          suggestion: { type: "string" },
          note: { type: "string" },
          type: { type: "string" },
        },
        required: ["original", "suggestion", "note", "type"],
      },
    },
  },
  required: ["corrected", "issues"],
};

export const proofreadMailText = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ text: z.string().min(2).max(8000) }))
  .handler(async ({ data, context }) => {
    let result;
    try {
      result = await (await context.getBackend()).asServiceRole.integrations.Core.InvokeLLM({
        prompt: `You are a meticulous proofreader for an email message someone is about to send.

Find only real, fixable problems:
- spelling mistakes and typos
- grammar: agreement, tense, wrong or missing word
- punctuation and capitalisation
- doubled words and awkward repetition
- wording that is unclear enough to change the meaning

Rules:
- "original" is the smallest span that contains the problem (usually one to six words), copied exactly, character for character, from the message.
- "suggestion" is the corrected replacement for exactly that span.
- "note" is one short sentence a non-technical person understands.
- "type" is one of "spelling", "grammar", "punctuation", "clarity".
- At most 8 issues, most important first. If the message is clean, return an empty list.
- "corrected" is the whole message with every fix applied and nothing else changed: same meaning, same facts, same line breaks, no added greeting or sign-off. If the message is clean, "corrected" is the message exactly as written.

Message:
${data.text}`,
        response_json_schema: ISSUE_SCHEMA,
      });
    } catch (problem) {
      throw friendly(problem);
    }

    if (typeof result === "string" || !Array.isArray(result?.issues)) {
      return { corrected: "", issues: [] };
    }

    const haystack = data.text.toLowerCase();
    const issues = result.issues
      .filter((issue) => issue?.original && String(issue.original).trim().length > 1)
      // A quote the model invented cannot be shown against the right words.
      .filter((issue) => haystack.includes(String(issue.original).trim().toLowerCase()))
      .slice(0, 8)
      .map((issue) => ({
        type: String(issue.type || "grammar").slice(0, 20),
        original: String(issue.original).slice(0, 200),
        suggestion: String(issue.suggestion ?? "").slice(0, 300),
        note: String(issue.note || "").slice(0, 240),
      }));

    return { corrected: String(result.corrected || "").slice(0, 12000), issues };
  });
