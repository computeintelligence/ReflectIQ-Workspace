import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { profileContext } from "@/lib/ai-context.server";
import { connectedAppContext } from "@/lib/composio-assistant.server";
import { detectFileRequest } from "@/lib/reflectiq-intent";

// ReflectIQ: one assistant shared by every studio. It reads the studio's own
// context, answers in plain language, and — only when the studio can take it —
// proposes a concrete block the user has to approve before it is written.

const STUDIOS = ["docx", "sheet", "slides", "form", "design", "pdf", "storage", "general"];

const INSERT_FORMAT = {
  docx: `Write "insert" as Markdown that can go straight into the document: "## " for headings, "- " for bullets, "**bold**", "> " for quotes. Never wrap it in a code fence and never add commentary.`,
  sheet: `Write "insert" as tab-separated rows: one row per line, columns separated by a single tab character. Put headers in the first row when the data has headers. Never use Markdown.`,
  slides: `Write "insert" as slides: each slide starts with its title on its own line, then its bullet points one per line starting with "- ". Separate slides with a line containing only "---".`,
  form: `Write "insert" as form fields, one per line: "Label | type | option, option". type is one of textfield, textarea, radio, selectboxes, select, day, time, number, email, phoneNumber, url, fullname, address, yesno, ranking, rating, nps, slider, file, signature, checkbox, heading, pagebreak. Only radio, selectboxes, select and ranking need the third part.`,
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

// The brand kit lives on the person's device, so the browser sends it along;
// everything else about them is read on the server.
const Brand = z
  .object({
    colors: z.array(z.string().max(9)).max(6).default([]),
    heading: z.string().max(24).default(""),
    body: z.string().max(24).default(""),
  })
  .optional();

const Input = z.object({
  studio: z.enum(STUDIOS).default("general"),
  workspaceId: z.string().uuid().optional(),
  brand: Brand,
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
async function storageContext(context, workspaceId) {
  try {
    const files = (await context.getBackend()).entities.DocFile;
    // The workspace on screen, not everything the person owns.
    const page = workspaceId
      ? await files.filter({ workspace_id: workspaceId }, { sort: "-updated_date", limit: 25 })
      : await files.list({ sort: "-updated_date", limit: 25 });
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
    thinking: {
      type: "array",
      description:
        "Two to four short steps of how you approached this, in plain language the user can read — what you worked out first, what you decided and what you produced. No private reasoning.",
      items: { type: "string" },
    },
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
    file_kind: {
      type: "string",
      enum: ["none", "document", "deck", "sheet", "poster", "flyer", "image"],
      description: "The finished file to design and hand them, or none.",
    },
    file_brief: {
      type: "string",
      description: "The design brief the file is made from. Empty when file_kind is none.",
    },
  },
  required: ["thinking", "reply", "insert", "actions", "file_kind", "file_brief"],
};

// The finished file the assistant decided to deliver: what to make, and the
// brief the designer works from.
const FILE_KINDS = {
  document: { kind: "document", flavor: "image" },
  deck: { kind: "deck", flavor: "image" },
  sheet: { kind: "sheet", flavor: "image" },
  poster: { kind: "image", flavor: "poster" },
  flyer: { kind: "image", flavor: "flyer" },
  image: { kind: "image", flavor: "image" },
};

// A file is only built when the message itself asks for one. The assistant may
// suggest a file in its reply, but it never makes one on its own.
function requestedFile(result, message) {
  if (!detectFileRequest(message)) return null;
  const wanted = FILE_KINDS[String(result?.file_kind || "")];
  if (!wanted) return null;
  const brief = String(result?.file_brief || "").trim() || String(message || "").trim();
  if (!brief) return null;
  return { ...wanted, brief: brief.slice(0, 1200) };
}

export const askReflectIQ = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(Input)
  .handler(async ({ data, context }) => {
    const format = INSERT_FORMAT[data.studio];
    const [storage, profile] = await Promise.all([
      storageContext(context, data.workspaceId),
      profileContext(context.user.id, { workspaceId: data.workspaceId, brand: data.brand }),
    ]);
    const attachments = await attachmentContext(data.attachments, context);
    // The apps this person has connected. Their tools run as that person, and a
    // Composio failure never stops the assistant from answering.
    const apps = await connectedAppContext({
      userId: context.user.id,
      message: data.message,
      history: data.history,
    }).catch(() => ({ apps: [], digest: "" }));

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

"thinking" is your working, shown to the user above the answer: two to four short steps in plain language — the plan you set, the decision you took (audience, structure, length), and what you produced. Never reveal private reasoning, never restate the question, never leave it empty.

"reply" is what you say to the user: concise, specific and ready to act on (at most 180 words). Write it as Markdown — **bold** for the few words that carry the point, "- " for lists, and a blank line between paragraphs.

How to answer:
- Plan, then do it, in this one turn: work out the smallest correct answer, produce it, and state the result. Never stop at a plan you could have carried out, and never describe work instead of doing it.
- Do the thing they asked. If they want content, write the finished content. If they want something done in a connected app, it has already been done below — say what you did.
- Ask a question only when the task cannot be done without a fact only they know — a real client name, a real date, an account to charge, a document only they have. Then ask one short question and put nothing else in "reply". Everywhere else decide with a sensible professional default and name the choice in half a line.
- Never ask for confirmation, and never offer to do something instead of doing it ("I can write that if you like"). Deliver it.

${
  format
    ? `"insert" is the content they can add to the open file with one click. ${format} Whenever they ask for text to go into the file, write the whole of it — never a description of it and never a question about it. Leave "insert" empty only when the message is a question, advice, or a request to style what is already there.`
    : `"insert" must always be an empty string.`
}

${styling}

"file_kind" hands them a finished, designed file. Set it only when this message explicitly asks you to make, generate, write, create, design, build, draft, prepare or produce a document, deck, spreadsheet, poster, flyer or image. "document" is a PDF or Word document, "deck" is slides, "sheet" is a spreadsheet, and "poster", "flyer" and "image" are artwork. Then write "file_brief": the subject, the audience, the sections or slides it must contain, the tone, and the exact wording of any headline that must appear on it. A richer brief gives a better file, so describe the design you want (palette, typography mood, what sits where). Use "none" with an empty "file_brief" for everything else — questions, advice, explanations, small edits to the open file, and any passing mention of a document ("my report is late", "I need a plan for next week"). When a file could help but was not asked for, answer in "reply" and offer it in one closing line instead of building it. Never say a file has been saved or downloaded — it is handed over and the person chooses to keep it.

Never invent facts about the user's files that the context does not support.

${
  profile
    ? `Who you are working for. Use these facts naturally — their real name, company, workspace and brand — instead of asking for them or writing placeholders. Never add a fact that is not here:
${profile}
When you design something for them — a file, a palette, a headline, an image — use their brand kit by default unless this request names another look.
`
    : ""
}
${storage ? `Their Storage already holds these files. Read them and build on them rather than asking the person to repeat anything:\n${storage}\n` : ""}
${
  apps.apps.length
    ? `They have connected these apps to their workspace: ${apps.apps.join(", ")}. You can read from them and act in them for this person. When they ask for something in one of these apps, it has already been carried out below — report what was done in one line, in their terms, and never claim an action that the live results below do not show. Never invent anything from a connected app: if there is no live data for it, say the app returned nothing rather than guessing.\n`
    : ""
}
${apps.digest ? `What their connected apps returned a moment ago:\n${apps.digest}\n` : ""}
Use what you find in their Storage and in any attached file first, and build on it instead of asking about it.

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

    if (typeof result === "string") return { thinking: [], reply: result.trim(), insert: "", actions: [], file: null };

    const actions = data.canFormat && Array.isArray(result?.actions)
      ? result.actions
          .filter((action) => FORMAT_COMMANDS.includes(action?.command))
          .slice(0, 12)
          .map((action) => ({ command: action.command, value: String(action?.value ?? "").slice(0, 40) }))
      : [];

    return {
      thinking: Array.isArray(result?.thinking)
        ? result.thinking
            .map((step) => String(step || "").trim())
            .filter(Boolean)
            .slice(0, 4)
        : [],
      reply: String(result?.reply || "").trim(),
      insert: format ? String(result?.insert || "").trim() : "",
      actions,
      file: requestedFile(result, data.message),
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
  workspaceId: z.string().uuid().optional(),
  brand: Brand,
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
    look: {
      type: "string",
      enum: ["modern", "editorial", "classic"],
      description:
        "The typographic look of the file: modern (clean sans headings), editorial (serif headings over sans body) or classic (serif throughout). Pick what suits the subject.",
    },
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
  required: ["title", "summary", "accent", "look", "markdown", "image_prompt", "aspect", "slides", "sheet"],
};

const BRIEF = {
  document: `You are a senior document designer and writer producing a finished, client-ready document. It must read like work from a top consultancy: a clear title, an executive summary that earns attention, well-ordered numbered sections, and a close that says what happens next.
Write "markdown" as the whole body: "# " for the title, "## " for main sections, "### " for sub-sections, "- " for bullets, "1. " for numbered steps, "> " for a pull quote, "---" for a rule between parts, and **bold** only for the few words that carry the point. Where the brief compares options, lists owners or gives figures, write a Markdown table with a header row and a separator row (| Task | Owner | Due |). Open with "## Executive summary" of two or three sentences, then 3 to 6 main sections, then "## Next steps". Keep every paragraph to two or four sentences so the page breathes; use between 700 and 1100 words of substantive, specific content — real detail, real numbers and real names where the brief gives them. Never write placeholders, "lorem ipsum", "[insert]", code fences, or notes about being an AI.
The renderer sets this as a designed document: a typographic cover from the title and "summary", numbered section headings, a tinted pull quote, a real table, and a footer. Write for that page, not for a chat reply.
Design: choose an "accent" and a "look" that suit the subject and the audience. Where the person named a design — colours, a typeface mood, a layout, a reference style, their brand — follow it exactly.`,
  deck: `You are a presentation designer making a premium, investor-grade deck. Slides carry one idea each and are readable at a glance.
Write "slides" with 8 to 14 slides. Slide 1 has layout "title", a short deck title, and bullets holding a subtitle line plus the audience or date. Use layout "section" for the divider slides and "bullets" for the rest. Every slide title is at most 7 words; each bullet is at most 14 words; 3 to 5 bullets per slide. Leave "markdown", "sheet" and "image_prompt" empty.`,
  sheet: `You are an operations analyst building a working spreadsheet that someone could use today.
Fill "sheet" with a "name" for the tab, 5 to 8 "headers", and 8 to 24 "rows" of realistic values — real numbers as plain digits without currency symbols or thousands separators, dates as YYYY-MM-DD, and consistent units. Add a totals or summary row where it makes sense. Leave "markdown", "slides" and "image_prompt" empty.`,
  image: `You are an award-winning graphic designer making a design that looks like it came from a premium studio: confident hierarchy, generous space, a deliberate typeface mood and a palette chosen for the subject.
Write "image_prompt" as one rich paragraph describing the finished artwork: the subject and composition, exactly where the headline sits and the exact words of every line of text on it, the typographic mood, the colour palette by name and hex, lighting, texture and style. Keep the lettering short and large — a headline of a few words and at most one short supporting line — because the renderer draws short, bold words cleanly and long copy badly. Name the exact font style you want (a heavy condensed sans, a high-contrast serif) and say that the lettering must be spelled exactly as written and set on a clean, uncluttered area. Choose "aspect": "3:4" for a poster, "4:5" for a flyer, "1:1" for a square social graphic. Leave "markdown", "slides" and "sheet" empty.`,
};

const ASPECTS = ["3:4", "4:5", "1:1", "2:3", "16:9", "9:16"];

// The model sometimes answers with Markdown where the schema asks for plain
// words, and with typographic hyphens not every font carries. Both are tidied
// here, so a cover never shows a stray "#" or a missing dash.
const plainText = (value) =>
  String(value || "")
    .replace(/[\u2010\u2011]/g, "-")
    .replace(/[\u00a0\u202f]/g, " ")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/\s+/g, " ")
    .trim();

const clipText = (value, max) => {
  const text = plainText(value);
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, Math.max(0, cut.lastIndexOf(" "))).replace(/[\s.,;:]+$/, "")}…`;
};

// Whether the designer's answer actually holds the file it was asked for.
function hasArtifactContent(kind, value) {
  if (!value || typeof value !== "object") return false;
  if (kind === "image") return String(value.image_prompt || "").trim().length > 20;
  if (kind === "deck") return Array.isArray(value.slides) && value.slides.length > 0;
  if (kind === "sheet") return Boolean(value.sheet && Array.isArray(value.sheet.rows) && value.sheet.rows.length);
  return String(value.markdown || "").trim().length > 60;
}

const FLAVOR = {
  poster: "event poster",
  flyer: "promotional flyer",
  image: "graphic",
};

export const composeArtifact = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(ComposeInput)
  .handler(async ({ data, context }) => {
    const [storage, profile] = await Promise.all([
      storageContext(context, data.workspaceId),
      profileContext(context.user.id, { workspaceId: data.workspaceId, brand: data.brand }),
    ]);

    const prompt = `${BRIEF[data.kind]}

Never leave a bracketed placeholder anywhere — not in the title, the summary or the body. Where the person has not named their client or audience, write a plain descriptive name instead ("FinTech Client", "the hiring team").

The file is about: ${data.prompt}
${data.kind === "image" ? `The piece is a ${FLAVOR[data.flavor]}.` : ""}

Choose an "accent" colour and a "look" that suit the subject and read as premium — never a default blue unless it fits. Where the person named a design, follow it exactly.

${
  profile
    ? `Who the file is for. Use these facts by name — the person, their company, the workspace and their brand — instead of placeholders. Never add a fact that is not here:
${profile}
Unless this brief names another palette, take the "accent" from their brand colours and write the content in their voice.
`
    : ""
}
${storage ? `Their Storage already holds these files. Use them for naming, tone and continuity, and never invent their contents beyond the excerpts given:\n${storage}\n` : ""}
${
  data.context
    ? `Here is what is open in the workspace right now, for continuity. Use it only where it is relevant:\n${data.context}`
    : ""
}`;

    const result = await (await context.getBackend()).asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: ARTIFACT_SCHEMA,
    });

    // The model occasionally answers a structured request with nothing usable.
    // A second try is cheap next to handing the person an empty file.
    const usable = (candidate) => hasArtifactContent(data.kind, candidate);
    let value = typeof result === "string" ? {} : result || {};
    if (!usable(value)) {
      const retry = await (await context.getBackend()).asServiceRole.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: ARTIFACT_SCHEMA,
      });
      if (retry && typeof retry === "object" && usable(retry)) value = retry;
    }
    if (!usable(value)) throw new Error("ReflectIQ couldn't finish that file. Try again.");

    const title = clipText(value.title, 120) || "Untitled";
    const summary = clipText(value.summary, 220);
    const accent = /^#[0-9a-fA-F]{6}$/.test(String(value.accent || "")) ? String(value.accent) : "#3B5BD9";
    const look = ["modern", "editorial", "classic"].includes(String(value.look)) ? String(value.look) : "modern";
    const aspect = ASPECTS.includes(String(value.aspect)) ? String(value.aspect) : "3:4";

    if (data.kind === "image") {
      const painted = await (await context.getBackend()).asServiceRole.integrations.Core.GenerateImage({
        prompt: `${String(value.image_prompt || "").trim()}

What it is for: ${data.prompt}
${profile ? `\nWho it is for, and their brand kit — use their real name, company and colours unless the brief names another palette:\n${profile}\n` : ""}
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
        look,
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

    return {
      kind: data.kind,
      title,
      summary,
      accent,
      look,
      markdown: String(value.markdown || "")
        .replace(/[\u2010\u2011]/g, "-")
        .replace(/[\u00a0\u202f]/g, " ")
        .slice(0, 24000),
      slides,
      sheet,
    };
  });