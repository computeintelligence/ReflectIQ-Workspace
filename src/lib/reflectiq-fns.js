import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { connectedAppContext } from "@/lib/composio-assistant.server";

// ReflectIQ: one assistant shared by every studio. It reads the studio's own
// context, answers in plain language, and — only when the studio can take it —
// proposes a concrete block the user has to approve before it is written.

const STUDIOS = ["docx", "sheet", "slides", "form", "design", "pdf", "storage", "general"];

const INSERT_FORMAT = {
  docx: `Write "insert" as Markdown that can go straight into the document: "## " for headings, "- " for bullets, "**bold**", "> " for quotes. Never wrap it in a code fence and never add commentary.`,
  sheet: `Write "insert" as tab-separated rows: one row per line, columns separated by a single tab character. Put headers in the first row when the data has headers. Never use Markdown.`,
  slides: `Write "insert" as slides: each slide starts with its title on its own line, then its bullet points one per line starting with "- ". Separate slides with a line containing only "---".`,
  form: `Write "insert" as form fields, one per line: "Label | type | option, option". type is one of textfield, textarea, radio, selectboxes, select, day, number, email, checkbox. Only the choice types need the third part.`,
  design: `Write "insert" as a single short headline under 12 words that fits the design.`,
};

const ROLE = {
  docx: "You are co-writing inside a word processor. Write real prose the author can keep, in their voice, with useful headings and lists.",
  sheet: "You are working inside a spreadsheet. Think in rows, columns and totals, and prefer plain values a person could type.",
  slides: "You are working inside a presentation editor. Keep slides short and legible: a title and a few bullets.",
  form: "You are working inside a form builder. Write clear, neutral questions with sensible field types and answer options.",
  design: "You are working inside a design studio. Think in short headlines, subheads and captions that fit on a graphic.",
  pdf: "You are helping someone fill and sign a PDF. Answer briefly and practically.",
  storage: "You are helping someone organise the files in their workspace.",
  general: "You are the assistant for a documents workspace: writing, spreadsheets, presentations, forms, design, PDFs and files.",
};

// The formatting a document can take from ReflectIQ. Only the document editor
// registers a handler for these, so nothing is offered anywhere else.
const FORMAT_COMMANDS = [
  "bold",
  "italic",
  "strike",
  "code",
  "h1",
  "h2",
  "h3",
  "paragraph",
  "quote",
  "bullets",
  "numbers",
  "align-left",
  "align-center",
  "align-right",
  "align-justify",
  "font",
  "size",
  "color",
  "highlight",
  "clear",
];

const FONTS = [
  "serif",
  "times",
  "lora",
  "merriweather",
  "playfair",
  "librebaskerville",
  "crimson",
  "dmserif",
  "robotoslab",
  "sans",
  "verdana",
  "trebuchet",
  "poppins",
  "montserrat",
  "sourcesans",
  "nunito",
  "worksans",
  "roboto",
  "opensans",
  "courier",
  "jetbrains",
];

const Input = z.object({
  studio: z.enum(STUDIOS).default("general"),
  message: z.string().min(1).max(2000),
  context: z.string().max(8000).default(""),
  canFormat: z.boolean().default(false),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(4000) }))
    .max(10)
    .default([]),
  attachments: z
    .array(z.object({ file_uri: z.string().min(1).max(800), name: z.string().max(200).default("file") }))
    .max(6)
    .default([]),
});

// The person's own Storage, read as them: the assistant sees what is already
// there, so it builds on those files instead of asking the same questions again.
// Only records this person may read come back, and nothing is written here — a
// delivered file is saved when they press the button that saves it.
async function storageContext(context) {
  try {
    const page = await (await context.getBackend()).entities.DocFile.list({ sort: "-updated_date", limit: 25 });
    const items = Array.isArray(page) ? page : page?.items || [];
    if (!items.length) return "";

    return items
      .map((file) => {
        const when = String(file.updated_date || file.created_date || "").slice(0, 10);
        const note = file.description ? ` — ${String(file.description).replace(/\s+/g, " ").slice(0, 120)}` : "";
        const excerpt =
          file.kind === "docx" && file.content
            ? `\n  excerpt: ${String(file.content).replace(/\s+/g, " ").slice(0, 400)}`
            : "";
        return `- "${file.title || "Untitled"}" (${file.kind || "file"}, ${file.folder || "My files"}, updated ${when})${note}${excerpt}`;
      })
      .join("\n");
  } catch {
    return "";
  }
}

// A file attached to a message is read here, on the server, and its words go
// into the prompt: the AI service cannot open a private upload, so a link alone
// reaches the model as nothing at all. Only the person's own files are read.
async function attachmentContext(files, context) {
  const backend = await context.getBackend();
  const read = await Promise.all(
    files.slice(0, 4).map(async (file) => {
      const owner = String(file.file_uri).split("/")[1];
      if (!owner || owner !== context.user.id) return null;
      try {
        const text = await backend.asServiceRole.integrations.Core.ConvertDocument({
          file_uri: file.file_uri,
        });
        return {
          name: file.name,
          text: String(text || "").replace(/\n{3,}/g, "\n\n").trim().slice(0, 6000),
        };
      } catch {
        return { name: file.name, text: "" };
      }
    })
  );
  return read.filter(Boolean);
}

const SCHEMA = {
  type: "object",
  properties: {
    reply: { type: "string" },
    insert: { type: "string" },
    actions: {
      type: "array",
      description: "Formatting to apply to the open document, in order. Empty when nothing is styled.",
      items: {
        type: "object",
        properties: {
          command: { type: "string", enum: FORMAT_COMMANDS },
          value: { type: "string" },
        },
        required: ["command", "value"],
      },
    },
  },
  required: ["reply", "insert", "actions"],
};

export const askReflectIQ = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(Input)
  .handler(async ({ data, context }) => {
    const format = INSERT_FORMAT[data.studio];
    const storage = await storageContext(context);
    const attachments = await attachmentContext(data.attachments, context);
    // The apps this person has connected. Their tools run as that person, and a
    // Composio failure never stops the assistant from answering.
    const apps = await connectedAppContext({ userId: context.user.id, message: data.message }).catch(() => ({
      apps: [],
      digest: "",
    }));

    const conversation = data.history
      .map((turn) => `${turn.role === "user" ? "User" : "You"}: ${turn.text}`)
      .join("\n");

    const styling = data.canFormat
      ? `"actions" is how you style the open document for them — it is applied only after they approve. Use it when they ask for formatting or styling ("make the intro bold", "centre this paragraph", "turn these into a numbered list", "set the title in Playfair", "make that heading bigger", "tint the closing note"). Each action is {"command": one of ${FORMAT_COMMANDS.join(
          ", "
        )}, "value": string}. "value" is an empty string except: "font" takes one of ${FONTS.join(
          ", "
        )}; "size" takes a number from 11 to 28; "color" and "highlight" take a hex colour such as #B91C1C. Leave "actions" empty when the request is not about styling the document.`
      : `"actions" must always be an empty array.`;

    const prompt = `${ROLE[data.studio] || ROLE.general}

Answer in the user's own terms, without mentioning that you are an AI model.

"reply" is what you say to the user: concise, specific and ready to act on (at most 180 words). Write it as Markdown — **bold** for the few words that carry the point, "- " for lists, and a blank line between paragraphs.

${
  format
    ? `"insert" is the content they can add to the open file with one click. ${format} Leave "insert" as an empty string when the answer is a question, advice or an explanation rather than content.`
    : `"insert" must always be an empty string.`
}

${styling}

Never invent facts about the user's files that the context does not support.

${storage ? `Their Storage already holds these files. Read them and build on them rather than asking the person to repeat anything:\n${storage}\n` : ""}
${
  apps.apps.length
    ? `They have connected these apps to their workspace: ${apps.apps.join(", ")}. When a question is about one of them, answer from the live data below and name the app it came from. Never invent anything from a connected app: if there is no live data for it, say the app returned nothing rather than guessing.\n`
    : ""
}
${apps.digest ? `Live data read from their connected apps just now:\n${apps.digest}\n` : ""}
Use what you find in their Storage and in any attached file first: ask a question only when something essential is still missing, and then only one short question in "reply", leaving "insert" empty.

${
  attachments.length
    ? `The person attached these files to this message. Read them before answering, and quote their real words rather than guessing:\n${attachments
        .map((file) => `### ${file.name}\n${file.text || "(this file could not be read — say so plainly)"}`)
        .join("\n\n")}\n`
    : ""
}
${data.context ? `Current file context:\n${data.context}` : "No file is open."}
${conversation ? `\nConversation so far:\n${conversation}` : ""}

User: ${data.message}`;

    const result = await (await context.getBackend()).asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: SCHEMA,
    });

    if (typeof result === "string") return { reply: result.trim(), insert: "", actions: [] };

    const actions = data.canFormat && Array.isArray(result?.actions)
      ? result.actions
          .filter((action) => FORMAT_COMMANDS.includes(action?.command))
          .slice(0, 12)
          .map((action) => ({ command: action.command, value: String(action?.value ?? "").slice(0, 40) }))
      : [];

    return {
      reply: String(result?.reply || "").trim(),
      insert: format ? String(result?.insert || "").trim() : "",
      actions,
    };
  });

// ---------------------------------------------------------------------------
// Making a whole file: ReflectIQ writes the content and the design, and the
// browser builds the PDF, .docx, .xlsx or deck from it — or the image service
// paints a poster or flyer. Nothing is saved until the person chooses Download
// or Save to Storage.
// ---------------------------------------------------------------------------

const ComposeInput = z.object({
  kind: z.enum(["document", "deck", "sheet", "image"]),
  flavor: z.enum(["poster", "flyer", "image"]).default("image"),
  prompt: z.string().min(3).max(1200),
  context: z.string().max(4000).default(""),
});

const ARTIFACT_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string", description: "A specific, professional file name — never generic." },
    summary: { type: "string", description: "One sentence, at most 120 characters, describing what the file is." },
    accent: { type: "string", description: "One hex colour that suits the subject, e.g. #1F4E79." },
    markdown: { type: "string", description: "The document body in Markdown. Empty for a spreadsheet or an image." },
    image_prompt: {
      type: "string",
      description: "The detailed brief the image designer paints from. Empty unless the file is an image.",
    },
    aspect: {
      type: "string",
      enum: ["3:4", "4:5", "1:1", "2:3", "16:9", "9:16"],
      description: "The canvas shape. Empty unless the file is an image.",
    },
    slides: {
      type: "array",
      description: "The slides, in order. Empty unless the file is a presentation.",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          bullets: { type: "array", items: { type: "string" } },
          layout: { type: "string", enum: ["title", "section", "bullets"] },
        },
        required: ["title", "bullets", "layout"],
      },
    },
    sheet: {
      type: "object",
      description: "The table. Empty unless the file is a spreadsheet.",
      properties: {
        name: { type: "string" },
        headers: { type: "array", items: { type: "string" } },
        rows: { type: "array", items: { type: "array", items: { type: "string" } } },
      },
      required: ["headers", "rows"],
    },
  },
  required: ["title", "summary", "accent", "markdown", "image_prompt", "aspect", "slides", "sheet"],
};

const BRIEF = {
  document: `You are a senior document designer and writer producing a finished, client-ready document. It must read like work from a top consultancy: a clear title, a strong opening, well-ordered sections, and a close that says what happens next.
Write "markdown" as the whole body: "# " for the title, "## " for main sections, "### " for sub-sections, "- " for bullets, "> " for a pull quote, "---" for a rule between parts. Use between 700 and 1100 words of substantive, specific content. Never write placeholders, "lorem ipsum", "[insert]", or notes about being an AI.`,
  deck: `You are a presentation designer making a premium, investor-grade deck. Slides carry one idea each and are readable at a glance.
Write "slides" with 8 to 14 slides. Slide 1 has layout "title", a short deck title, and bullets holding a subtitle line plus the audience or date. Use layout "section" for the divider slides and "bullets" for the rest. Every slide title is at most 7 words; each bullet is at most 14 words; 3 to 5 bullets per slide. Leave "markdown", "sheet" and "image_prompt" empty.`,
  sheet: `You are an operations analyst building a working spreadsheet that someone could use today.
Fill "sheet" with a "name" for the tab, 5 to 8 "headers", and 8 to 24 "rows" of realistic values — real numbers as plain digits without currency symbols or thousands separators, dates as YYYY-MM-DD, and consistent units. Add a totals or summary row where it makes sense. Leave "markdown", "slides" and "image_prompt" empty.`,
  image: `You are an award-winning graphic designer making a design that looks like it came from a premium studio: confident hierarchy, generous space, a deliberate typeface mood and a palette chosen for the subject.
Write "image_prompt" as one rich paragraph describing the finished artwork: the subject and composition, exactly where the headline sits and the exact words of every line of text on it, the typographic mood, the colour palette by name and hex, lighting, texture and style. Choose "aspect": "3:4" for a poster, "4:5" for a flyer, "1:1" for a square social graphic. Leave "markdown", "slides" and "sheet" empty.`,
};

const ASPECTS = ["3:4", "4:5", "1:1", "2:3", "16:9", "9:16"];

const FLAVOR = {
  poster: "event poster",
  flyer: "promotional flyer",
  image: "graphic",
};

export const composeArtifact = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(ComposeInput)
  .handler(async ({ data, context }) => {
    const storage = await storageContext(context);

    const result = await (await context.getBackend()).asServiceRole.integrations.Core.InvokeLLM({
      prompt: `${BRIEF[data.kind]}

The file is about: ${data.prompt}
${data.kind === "image" ? `The piece is a ${FLAVOR[data.flavor]}.` : ""}

Choose an "accent" colour that suits the subject and reads as premium, never a default blue unless it fits.

${storage ? `Their Storage already holds these files. Use them for naming, tone and continuity, and never invent their contents beyond the excerpts given:\n${storage}\n` : ""}
${
  data.context
    ? `Here is what is open in the workspace right now, for continuity. Use it only where it is relevant:\n${data.context}`
    : ""
}`,
      response_json_schema: ARTIFACT_SCHEMA,
    });

    const value = typeof result === "string" ? {} : result || {};

    const title = String(value.title || "Untitled").slice(0, 140);
    const summary = String(value.summary || "").slice(0, 300);
    const accent = /^#[0-9a-fA-F]{6}$/.test(String(value.accent || "")) ? String(value.accent) : "#3B5BD9";
    const aspect = ASPECTS.includes(String(value.aspect)) ? String(value.aspect) : "3:4";

    if (data.kind === "image") {
      const painted = await (await context.getBackend()).asServiceRole.integrations.Core.GenerateImage({
        prompt: `${String(value.image_prompt || "").trim()}

What it is for: ${data.prompt}

Render every line of lettering cleanly, spelled correctly and in the right hierarchy. Premium modern graphic design, print-ready, generous negative space, no watermark, no mockup, no device frame.`,
        aspect_ratio: aspect,
      });

      const image_url = String(painted?.url || "");
      if (!image_url) throw new Error("ReflectIQ couldn't finish the artwork. Try again.");

      return {
        kind: "image",
        title,
        summary,
        accent,
        aspect,
        image_url,
        markdown: "",
        slides: [],
        sheet: { name: "Sheet1", headers: [], rows: [] },
      };
    }

    const slides = Array.isArray(value.slides)
      ? value.slides
          .slice(0, 24)
          .map((slide) => ({
            title: String(slide?.title || "").slice(0, 160),
            bullets: Array.isArray(slide?.bullets)
              ? slide.bullets.slice(0, 8).map((bullet) => String(bullet).slice(0, 220))
              : [],
            layout: ["title", "section", "bullets"].includes(slide?.layout) ? slide.layout : "bullets",
          }))
          .filter((slide) => slide.title || slide.bullets.length)
      : [];

    const sheet = value.sheet && Array.isArray(value.sheet.headers)
      ? {
          name: String(value.sheet.name || "Sheet1").slice(0, 28),
          headers: value.sheet.headers.slice(0, 12).map((header) => String(header).slice(0, 60)),
          rows: (Array.isArray(value.sheet.rows) ? value.sheet.rows : [])
            .slice(0, 60)
            .map((row) => (Array.isArray(row) ? row.slice(0, 12).map((cell) => String(cell ?? "").slice(0, 120)) : [])),
        }
      : { name: "Sheet1", headers: [], rows: [] };

    return { kind: data.kind, title, summary, accent, markdown: String(value.markdown || "").slice(0, 24000), slides, sheet };
  });