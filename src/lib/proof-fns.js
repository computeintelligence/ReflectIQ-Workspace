import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

// One proofreading pass, shaped by the studio it runs in: a document is read for
// spelling, grammar and punctuation; a spreadsheet for formulas, numbers and
// consistency; a deck and a form for the words that carry them. Every issue
// names the exact span to replace, so a fix is one tap and never a rewrite.

const MODES = ["docx", "sheet", "slides", "form"];

const TYPES = {
  docx: ["spelling", "grammar", "punctuation", "style", "clarity"],
  sheet: ["formula", "number", "consistency"],
  slides: ["spelling", "grammar", "punctuation", "style", "consistency"],
  form: ["spelling", "grammar", "clarity", "consistency"],
};

const COMMON = `Rules for every issue:
- "original" must be copied exactly, character for character, from the content below — never paraphrase it and never quote anything that is not there.
- "suggestion" is the corrected replacement for exactly that span, keeping the writer's meaning and voice.
- "note" is one short sentence a non-technical person understands.
- Return at most 10 issues, most important first. If the content is clean, return an empty list.`;

const BRIEF = {
  docx: `You are a meticulous proofreader working like the best grammar checker: you find the errors a reader would trip on, and you offer the smallest correction that fixes each one.

Look for:
- spelling mistakes and typos
- grammar errors: agreement, tense, wrong word, missing word
- punctuation and capitalisation
- doubled words and awkward repetition
- phrasing that is unclear enough to change the meaning

"where" is always an empty string.
"type" is one of "spelling", "grammar", "punctuation", "style", "clarity".
"original" is the smallest span that contains the problem — usually one to six words, never a whole paragraph.`,

  sheet: `You are a spreadsheet auditor checking a workbook for real, fixable errors. The sheet is given as one line per row: each cell's reference with the value or formula stored in it (formulas start with "=").

Look for:
- formulas that reference the wrong range, use the wrong operator, or cannot calculate
- totals and subtotals that do not match the rows above them
- numbers stored as text, or text sitting in a column of numbers
- inconsistent units, currencies or percentages inside one column
- values clearly out of range: a zero quantity where every other row has one, a negative price
- duplicated rows, misaligned columns, a header that does not describe its data

"where" is the cell reference the issue is about, exactly as it appears in the data (for example "B7").
"original" is that cell's content exactly as written after "=".
"suggestion" is the complete corrected content for that cell — a value, or a formula starting with "=". Never shorten the cell to part of its value.
"type" is one of "formula", "number", "consistency".`,

  slides: `You are a presentation editor checking the words on a deck. The deck is given one line per slide: the slide number, its title, then its lines separated by " / ".

Look for:
- spelling mistakes, typos, grammar and punctuation
- bullets that do not run parallel with the others on the slide
- a title that is too long to read at a glance, or repeats the slide's first bullet
- placeholder text left in place ("Click to add text", "Lorem ipsum", "TBD")
- the same sentence repeated on more than one slide

"where" is the slide number as a string (for example "3").
"original" is the exact words on that slide that need changing.
"suggestion" is the corrected words that replace them.
"type" is one of "spelling", "grammar", "punctuation", "style", "consistency".`,

  form: `You are checking a form before it is shared. The form is given one line per field: its key, its label, its type, then its options if it has any.

Look for:
- spelling mistakes, typos and grammar in labels, descriptions and options
- questions that are vague, double-barrelled, leading or impossible to answer
- duplicate or near-duplicate options
- a number field with no unit in its label, or an email field whose label is not an email request
- labels written as instructions ("Fill this in") instead of questions

"where" is the field key exactly as it appears in the data (for example "question2").
"original" is the exact label or option text that needs changing.
"suggestion" is the corrected text.
"type" is one of "spelling", "grammar", "clarity", "consistency".`,
};

const Input = z.object({
  mode: z.enum(MODES),
  title: z.string().max(200).default(""),
  content: z.string().min(2).max(12000),
});

const SCHEMA = {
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
          where: { type: "string" },
        },
        required: ["type", "original", "suggestion", "note", "where"],
      },
    },
  },
  required: ["issues"],
};

export const proofreadContent = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(Input)
  .handler(async ({ data, context }) => {
    const result = await (await context.getBackend()).asServiceRole.integrations.Core.InvokeLLM({
      prompt: `${BRIEF[data.mode]}

${COMMON}

What is being checked: ${data.title || "(untitled)"}

Content:
${data.content}`,
      response_json_schema: SCHEMA,
    });

    if (typeof result === "string" || !Array.isArray(result?.issues)) return { issues: [] };

    const allowed = TYPES[data.mode] || TYPES.docx;
    const haystack = data.content.toLowerCase();
    const seen = new Set();

    const issues = result.issues
      .filter((issue) => issue?.original && String(issue.original).trim().length > 1)
      // A quote the model invented cannot be highlighted, so it is dropped
      // rather than shown against the wrong words.
      .filter((issue) => haystack.includes(String(issue.original).trim().toLowerCase()))
      .filter((issue) => {
        const key = `${issue.where || ""}|${String(issue.original).trim().toLowerCase()}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 12)
      .map((issue) => ({
        type: allowed.includes(String(issue.type)) ? String(issue.type) : allowed[0],
        original: String(issue.original).slice(0, 200),
        suggestion: String(issue.suggestion ?? "").slice(0, 400),
        note: String(issue.note || "").slice(0, 240),
        where: String(issue.where || "").slice(0, 40),
      }));

    return { issues };
  });