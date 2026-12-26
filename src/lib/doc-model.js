// The document model boundary: Markdown ⇄ the editor's structured document.
//
// Chapters stay Markdown in the database (print, PDF, EPUB, word counts and the
// outline all read it), while the editor works on a structured document. Both
// directions have to be exact, so this module is the single place that knows
// how each Markdown construct maps onto a document node.
//
// An image's width rides along in the Markdown title, so a resized picture keeps
// its size: ![alt](url "w:320"). A table's design travels above it as a comment:
// <!--table:striped-->.

import { figureMarker, parseFigureMarker } from "@/lib/doc-figures";
import { isLook } from "@/lib/doc-looks";
import { parseShapeMarker, shapeMarker } from "@/lib/shapes";

export const EMPTY_DOC = { type: "doc", content: [{ type: "paragraph" }] };

const HEADING_MAX = 3;

const BLOCK_START =
  /^(\s*#{1,6}\s|\s*>|\s*[-*+]\s|\s*\d+[.)]\s|```|\s*\|.*\||\s*<!--\s*(?:(?:table|shape|align|look|figure):|toc|pagebreak)|(---|\*\*\*|___)\s*$)/;

const WIDTH = /(?:^|\s)w:(\d+)/;

const escapeMd = (text) => String(text).replace(/([\\`*_[\]~])/g, "\\$1");

const paragraph = (inline, textAlign, look) => ({
  type: "paragraph",
  ...((textAlign && textAlign !== "left") || look
    ? { attrs: { ...(textAlign && textAlign !== "left" ? { textAlign } : {}), ...(look ? { look } : {}) } }
    : {}),
  ...(inline.length ? { content: inline } : {}),
});

const ALIGNS = ["left", "center", "right", "justify"];
const TEXT_BLOCKS = ["paragraph", "heading"];

// How a block is aligned on the page. Anything that is not prose carries no
// alignment of its own, so it ends the run of aligned text above it.
function alignOf(node) {
  if (!TEXT_BLOCKS.includes(node.type)) return "left";
  const value = node.attrs?.textAlign;
  return ALIGNS.includes(value) ? value : "left";
}

function imageNode(alt, src, title) {
  const found = WIDTH.exec(title || "");
  const align = /(?:^|\s)a:(left|center|right)/.exec(title || "");
  return {
    type: "image",
    attrs: {
      src,
      alt: alt || "",
      title: null,
      width: found ? Number(found[1]) : null,
      align: align ? align[1] : "left",
    },
  };
}

// ---------------------------------------------------------------------------
// Markdown → document
// ---------------------------------------------------------------------------

function parseInline(src, marks = []) {
  const nodes = [];
  let text = "";
  let index = 0;

  const flush = () => {
    if (text) nodes.push({ type: "text", text, ...(marks.length ? { marks } : {}) });
    text = "";
  };

  const addMark = (mark) =>
    marks.some((existing) => existing.type === mark.type) ? marks : [...marks, mark];

  while (index < src.length) {
    const char = src[index];

    if (char === "\\" && index + 1 < src.length) {
      text += src[index + 1];
      index += 2;
      continue;
    }

    if (char === "!" && src[index + 1] === "[") {
      const found = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/.exec(src.slice(index));
      if (found) {
        flush();
        nodes.push(imageNode(found[1], found[2], found[3]));
        index += found[0].length;
        continue;
      }
    }

    if (char === "[") {
      const found = /^\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/.exec(src.slice(index));
      if (found) {
        flush();
        nodes.push(...parseInline(found[1], addMark({ type: "link", attrs: { href: found[2] } })));
        index += found[0].length;
        continue;
      }
    }

    if (char === "`") {
      const end = src.indexOf("`", index + 1);
      if (end > index + 1) {
        flush();
        nodes.push({ type: "text", text: src.slice(index + 1, end), marks: addMark({ type: "code" }) });
        index = end + 1;
        continue;
      }
    }

    const pair = src.startsWith("**", index) ? "**" : src.startsWith("__", index) ? "__" : null;
    if (pair) {
      const end = src.indexOf(pair, index + 2);
      if (end > index + 2) {
        flush();
        nodes.push(...parseInline(src.slice(index + 2, end), addMark({ type: "bold" })));
        index = end + 2;
        continue;
      }
    }

    if (src.startsWith("~~", index)) {
      const end = src.indexOf("~~", index + 2);
      if (end > index + 2) {
        flush();
        nodes.push(...parseInline(src.slice(index + 2, end), addMark({ type: "strike" })));
        index = end + 2;
        continue;
      }
    }

    if (char === "*") {
      const end = src.indexOf("*", index + 1);
      if (end > index + 1) {
        flush();
        nodes.push(...parseInline(src.slice(index + 1, end), addMark({ type: "italic" })));
        index = end + 1;
        continue;
      }
    }

    if (char === "_" && !/[A-Za-z0-9]/.test(src[index - 1] || "")) {
      const end = src.indexOf("_", index + 1);
      if (end > index + 1) {
        flush();
        nodes.push(...parseInline(src.slice(index + 1, end), addMark({ type: "italic" })));
        index = end + 1;
        continue;
      }
    }

    text += char;
    index += 1;
  }

  flush();
  return nodes;
}

function buildList(items, level) {
  const head = items.find((item) => item.indent >= level) || items[0];
  const ordered = head.ordered;
  const tasks = !ordered && items.every((item) => item.ordered || /^\[[ xX]\](\s|$)/.test(item.text));
  const list = { type: tasks ? "taskList" : ordered ? "orderedList" : "bulletList", content: [] };
  let index = 0;

  while (index < items.length) {
    const item = items[index];
    if (item.indent < level) break;

    const children = [paragraph(parseInline(tasks ? item.text.slice(3).trim() : item.text))];
    index += 1;

    const nested = [];
    while (index < items.length && items[index].indent > item.indent) {
      nested.push(items[index]);
      index += 1;
    }
    if (nested.length) children.push(buildList(nested, nested[0].indent));

    list.content.push(tasks ? { type: "taskItem", attrs: { checked: /^\[x/i.test(item.text) }, content: children } : { type: "listItem", content: children });
  }

  return list;
}

function buildTable(rows, style) {
  const parsed = rows.map((row) =>
    row
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((cell) => cell.trim())
  );

  const body = parsed.filter((cells) => !cells.every((cell) => /^:?-{2,}:?$/.test(cell)));
  if (!body.length) return null;

  const width = Math.max(...body.map((cells) => cells.length));
  const cell = (text, header) => ({
    type: header ? "tableHeader" : "tableCell",
    attrs: { colspan: 1, rowspan: 1, colwidth: null },
    content: [paragraph(parseInline(text))],
  });

  return {
    type: "table",
    attrs: { tableStyle: style || "grid" },
    content: body.map((cells, rowIndex) => {
      const padded = [...cells, ...Array(width - cells.length).fill("")];
      return { type: "tableRow", content: padded.map((text) => cell(text, rowIndex === 0)) };
    }),
  };
}

export function mdToDoc(markdown = "") {
  const lines = String(markdown).replace(/\r\n?/g, "\n").split("\n");
  const content = [];
  let index = 0;
  let tableStyle = "grid";
  let currentAlign = "left";
  let look = null;

  while (index < lines.length) {
    const line = lines[index];

    if (!line.trim()) {
      index += 1;
      continue;
    }

    const marker = /^<!--\s*table:([a-z]+)\s*-->\s*$/.exec(line);
    if (marker) {
      tableStyle = marker[1];
      index += 1;
      continue;
    }

    // Alignment of the prose that follows, until the next change.
    const aligned = /^<!--\s*align:([a-z]+)\s*-->\s*$/.exec(line);
    if (aligned) {
      currentAlign = ALIGNS.includes(aligned[1]) ? aligned[1] : "left";
      index += 1;
      continue;
    }

    // The design of the one paragraph below it.
    const looked = /^<!--\s*look:([a-z0-9]+)\s*-->\s*$/.exec(line);
    if (looked) {
      look = isLook(looked[1]) ? looked[1] : null;
      index += 1;
      continue;
    }

    const figure = parseFigureMarker(line);
    if (figure) {
      content.push({ type: "figure", attrs: figure });
      index += 1;
      continue;
    }

    const single = /^<!--\s*(toc|pagebreak)\s*-->\s*$/.exec(line);
    if (single) {
      content.push({ type: single[1] === "toc" ? "toc" : "pageBreak" });
      index += 1;
      continue;
    }

    // A shape travels as a comment line, so its styling comes back whole.
    const shape = parseShapeMarker(line);
    if (shape) {
      content.push({ type: "shape", attrs: shape });
      index += 1;
      continue;
    }

    if (/^```/.test(line)) {
      const body = [];
      index += 1;
      while (index < lines.length && !/^```/.test(lines[index])) {
        body.push(lines[index]);
        index += 1;
      }
      index += 1;
      content.push({
        type: "codeBlock",
        ...(body.length ? { content: [{ type: "text", text: body.join("\n") }] } : {}),
      });
      continue;
    }

    if (/^(---|\*\*\*|___)\s*$/.test(line)) {
      content.push({ type: "horizontalRule" });
      index += 1;
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      const level = Math.min(heading[1].length, HEADING_MAX);
      const inline = parseInline(heading[2]);
      content.push({
        type: "heading",
        attrs: { level, ...(currentAlign !== "left" ? { textAlign: currentAlign } : {}), ...(look ? { look } : {}) },
        ...(inline.length ? { content: inline } : {}),
      });
      look = null;
      index += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const body = [];
      while (index < lines.length && /^>\s?/.test(lines[index])) {
        body.push(lines[index].replace(/^>\s?/, ""));
        index += 1;
      }
      content.push({ type: "blockquote", content: [paragraph(parseInline(body.join(" ").trim()))] });
      continue;
    }

    if (/^\s*[-*+]\s+/.test(line) || /^\s*\d+[.)]\s+/.test(line)) {
      const ordered = /^\s*\d+[.)]\s+/.test(line);
      const baseIndent = line.match(/^\s*/)[0].length;
      const items = [];

      while (index < lines.length) {
        const raw = lines[index];
        const isItem = /^\s*[-*+]\s+/.test(raw) || /^\s*\d+[.)]\s+/.test(raw);
        if (!isItem) break;

        const indent = raw.match(/^\s*/)[0].length;
        const itemOrdered = /^\s*\d+[.)]\s+/.test(raw);
        if (indent <= baseIndent && itemOrdered !== ordered) break;

        items.push({
          indent,
          ordered: itemOrdered,
          text: raw.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, ""),
        });
        index += 1;
      }

      if (items.length) content.push(buildList(items, 0));
      continue;
    }

    if (/^\|.*\|\s*$/.test(line)) {
      const rows = [];
      while (index < lines.length && /^\|.*\|\s*$/.test(lines[index])) {
        rows.push(lines[index]);
        index += 1;
      }
      const table = buildTable(rows, tableStyle);
      tableStyle = "grid";
      if (table) content.push(table);
      continue;
    }

    const prose = [];
    while (index < lines.length && lines[index].trim() && !BLOCK_START.test(lines[index])) {
      prose.push(lines[index]);
      index += 1;
    }
    if (!prose.length) {
      index += 1;
      continue;
    }
    content.push(paragraph(parseInline(prose.join(" ")), currentAlign, look));
    look = null;
  }

  return content.length ? { type: "doc", content } : EMPTY_DOC;
}

// ---------------------------------------------------------------------------
// Document → Markdown
// ---------------------------------------------------------------------------

const raised = (number) => [...String(number)].map((digit) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[digit]).join("");

function textMd(text, marks) {
  const find = (type) => marks.find((mark) => mark.type === type);
  // Words crossed out by change tracking are on their way out of the document.
  if (find("deleted")) return "";
  if (find("code")) return `\`${text}\``;

  let out = escapeMd(text);
  if (find("bold")) out = `**${out}**`;
  if (find("italic")) out = `*${out}*`;
  if (find("strike")) out = `~~${out}~~`;

  const link = find("link");
  if (link) out = `[${out}](${link.attrs?.href || ""})`;
  return out;
}

function imageMd(attrs = {}) {
  const alt = String(attrs.alt || "").replace(/[[\]]/g, "");
  // Size and alignment ride in the title, so a placed picture comes back the
  // way it was left: ![alt](url "w:320 a:center").
  const meta = [
    attrs.width ? `w:${attrs.width}` : "",
    attrs.align && attrs.align !== "left" ? `a:${attrs.align}` : "",
  ]
    .filter(Boolean)
    .join(" ");
  return `![${alt}](${attrs.src || ""}${meta ? ` "${meta}"` : ""})`;
}

function inlineMd(nodes = []) {
  return nodes
    .map((node) => {
      if (node.type === "text") return textMd(node.text || "", node.marks || []);
      if (node.type === "hardBreak") return "\n";
      if (node.type === "image") return imageMd(node.attrs);
      if (node.type === "noteRef") return raised(node.attrs?.number || 1);
      return inlineMd(node.content);
    })
    .join("");
}

function listMd(list, ordered, depth = 0) {
  const lines = [];

  (list.content || []).forEach((item, index) => {
    const children = item.content || [];
    const isList = (child) => ["bulletList", "orderedList", "taskList"].includes(child.type);
    const nested = children.filter(isList);
    const text = children
      .filter((child) => !isList(child))
      .map(blockMd)
      .filter(Boolean)
      .join(" ");

    lines.push(`${"  ".repeat(depth)}${ordered ? `${index + 1}. ` : "- "}${item.type === "taskItem" ? `[${item.attrs?.checked ? "x" : " "}] ` : ""}${text}`);
    nested.forEach((sub) => lines.push(listMd(sub, sub.type === "orderedList", depth + 1)));
  });

  return lines.join("\n");
}

function tableMd(table) {
  const rows = (table.content || [])
    .map((row) =>
      (row.content || []).map((cell) =>
        (cell.content || [])
          .map((block) => inlineMd(block.content).trim())
          .join(" ")
          .replace(/\|/g, "\\|")
      )
    )
    .filter((cells) => cells.length);
  if (!rows.length) return "";

  const width = Math.max(...rows.map((row) => row.length));
  const pad = (row) => [...row, ...Array(width - row.length).fill("")];
  const head = pad(rows[0]);
  const body = rows.slice(1).map(pad);

  const lines = [
    `| ${head.join(" | ")} |`,
    `| ${head.map(() => "---").join(" | ")} |`,
    ...body.map((row) => `| ${row.join(" | ")} |`),
  ].join("\n");

  const style = table.attrs?.tableStyle || "grid";
  return style === "grid" ? lines : `<!--table:${style}-->\n${lines}`;
}

function blockMd(node) {
  switch (node.type) {
    case "paragraph": {
      const text = inlineMd(node.content).trim();
      return node.attrs?.noteNumber ? `${raised(node.attrs.noteNumber)} ${text}`.trim() : text;
    }
    case "heading":
      return `${"#".repeat(node.attrs?.level || 1)} ${inlineMd(node.content).trim()}`;
    case "blockquote": {
      const inner = (node.content || []).map(blockMd).filter(Boolean).join("\n\n");
      return inner
        .split("\n")
        .map((line) => (line ? `> ${line}` : ">"))
        .join("\n");
    }
    case "bulletList":
    case "taskList":
      return listMd(node, false);
    case "orderedList":
      return listMd(node, true);
    case "codeBlock":
      return `\`\`\`\n${(node.content || []).map((child) => child.text || "").join("")}\n\`\`\``;
    case "horizontalRule":
      return "---";
    case "image":
      return imageMd(node.attrs);
    case "shape":
      return shapeMarker(node.attrs);
    case "figure":
      return figureMarker(node.attrs);
    case "toc":
      return "<!--toc-->";
    case "pageBreak":
      return "<!--pagebreak-->";
    case "table":
      return tableMd(node);
    default:
      return inlineMd(node.content).trim();
  }
}

export function docToMd(doc) {
  if (!doc || !Array.isArray(doc.content)) return "";
  const parts = [];
  let align = "left";

  doc.content.forEach((node) => {
    const md = blockMd(node);
    if (!md) return;
    // A run of prose keeps its alignment until it changes, so one marker line
    // carries a whole aligned stretch of the page.
    const next = alignOf(node);
    if (next !== align) {
      parts.push(`<!--align:${next}-->`);
      align = next;
    }
    if (node.attrs?.look) parts.push(`<!--look:${node.attrs.look}-->`);
    parts.push(md);
  });

  return parts.join("\n\n").trim();
}

// Which document a chapter should open with: the saved structure when it still
// matches the saved Markdown, otherwise the Markdown converted fresh — so a
// chapter edited anywhere else is never opened with a stale document.
export function resolveDoc(content, json) {
  const markdown = String(content || "");
  if (json && json.type === "doc" && Array.isArray(json.content)) {
    try {
      if (docToMd(json) === markdown.trim()) return json;
    } catch {
      /* a document that cannot be read falls back to the Markdown */
    }
  }
  return mdToDoc(markdown);
}