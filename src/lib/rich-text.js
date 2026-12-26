// Markdown ↔ HTML for the rich page editor.
//
// Chapters stay Markdown in the database (print, PDF and EPUB read that), while
// the page shows real formatted text. An image's width rides along in the
// Markdown title, so a resized picture keeps its size: ![alt](url "w:320").

import { parseFigureMarker } from "@/lib/doc-figures";
import { parseShapeMarker, shapeHtml } from "@/lib/shapes";

const BLOCK_TAGS = new Set([
  "P",
  "DIV",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "UL",
  "OL",
  "LI",
  "BLOCKQUOTE",
  "PRE",
  "HR",
  "TABLE",
  "FIGURE",
  "SECTION",
  "ARTICLE",
]);

const escapeHtml = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Attribute values are escaped on their own, so a plain quote in the prose is
// left alone and a picture's "w:320" title survives.
const attr = (value) => String(value).replace(/"/g, "&quot;");

const escapeMd = (text) => String(text).replace(/([\\`*_[\]~])/g, "\\$1");
const unescapeMd = (text) => String(text).replace(/\\([\\`*_[\]~])/g, "$1");

const widthOfTitle = (title) => {
  const found = /(?:^|\s)w:(\d+)/.exec(title || "");
  return found ? Number(found[1]) : null;
};

function inlineMarkdown(text) {
  let html = escapeHtml(text);
  html = html.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (match, alt, src, title) => {
    const width = widthOfTitle(title);
    return `<img src="${attr(src)}" alt="${attr(alt)}" draggable="false"${width ? ` width="${width}"` : ""}>`;
  });
  html = html.replace(/\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (match, label, href) => `<a href="${attr(href)}">${label}</a>`);
  html = html.replace(/`([^`]+)`/g, (match, code) => `<code>${code}</code>`);
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  html = html.replace(/~~([^~]+)~~/g, "<s>$1</s>");
  html = html.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  html = html.replace(/(^|[^_\w])_([^_\n]+)_/g, "$1<em>$2</em>");
  return unescapeMd(html);
}

function tableHtml(rows, style = "grid") {
  const parsed = rows.map((row) =>
    row
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((cell) => cell.trim())
  );
  const body = parsed.filter((cells) => !cells.every((cell) => /^:?-{2,}:?$/.test(cell)));
  if (!body.length) return "";
  const [head, ...rest] = body;
  const headRow = `<tr>${head.map((cell) => `<th>${inlineMarkdown(cell)}</th>`).join("")}</tr>`;
  const bodyRows = rest
    .map((cells) => `<tr>${cells.map((cell) => `<td>${inlineMarkdown(cell)}</td>`).join("")}</tr>`)
    .join("");
  return `<table data-style="${style}"><thead>${headRow}</thead><tbody>${bodyRows}</tbody></table>`;
}

const BLOCK_START = /^(\s*#{1,6}\s|\s*>|\s*[-*+]\s|\s*\d+[.)]\s|```|\s*\|.*\||\s*<!--\s*(?:(?:table|shape|align|look|figure):|toc|pagebreak)|(---|\*\*\*|___)\s*$)/;

// Markdown → the HTML the page edits.
export function mdToHtml(markdown = "") {
  const lines = String(markdown).replace(/\r\n?/g, "\n").split("\n");
  const out = [];
  let index = 0;
  let tableStyle = "grid";

  while (index < lines.length) {
    const line = lines[index];

    if (!line.trim()) {
      index += 1;
      continue;
    }

    // A table's style travels above it as a comment, so it survives a reload.
    const marker = /^<!--\s*table:([a-z]+)\s*-->\s*$/.exec(line);
    if (marker) {
      tableStyle = marker[1];
      index += 1;
      continue;
    }

    // Figures, contents and page breaks go in as the blocks the editor reads back.
    const figure = parseFigureMarker(line);
    if (figure) {
      out.push(`<div data-figure="${attr(escapeHtml(JSON.stringify(figure)))}"></div>`);
      index += 1;
      continue;
    }
    const single = /^<!--\s*(toc|pagebreak|(?:look|align):[a-z0-9]+)\s*-->\s*$/.exec(line);
    if (single) {
      if (single[1] === "toc") out.push("<div data-toc></div>");
      if (single[1] === "pagebreak") out.push("<div data-page-break></div>");
      index += 1;
      continue;
    }

    // A shape travels as a comment line; it is drawn the same way here as on
    // the page, so a printed page and an exported page agree.
    const shape = parseShapeMarker(line);
    if (shape) {
      out.push(`<div class="doc-shape-block">${shapeHtml(shape)}</div>`);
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
      out.push(`<pre><code>${escapeHtml(body.join("\n"))}</code></pre>`);
      continue;
    }

    if (/^(---|\*\*\*|___)\s*$/.test(line)) {
      out.push("<hr>");
      index += 1;
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      const level = Math.min(heading[1].length, 3);
      out.push(`<h${level}>${inlineMarkdown(heading[2])}</h${level}>`);
      index += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const body = [];
      while (index < lines.length && /^>\s?/.test(lines[index])) {
        body.push(lines[index].replace(/^>\s?/, ""));
        index += 1;
      }
      out.push(`<blockquote><p>${inlineMarkdown(body.join(" "))}</p></blockquote>`);
      continue;
    }

    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      while (index < lines.length && /^\s*[-*+]\s+/.test(lines[index])) {
        items.push(lines[index].replace(/^\s*[-*+]\s+/, ""));
        index += 1;
      }
      out.push(`<ul>${items.map((item) => `<li>${inlineMarkdown(item)}</li>`).join("")}</ul>`);
      continue;
    }

    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items = [];
      while (index < lines.length && /^\s*\d+[.)]\s+/.test(lines[index])) {
        items.push(lines[index].replace(/^\s*\d+[.)]\s+/, ""));
        index += 1;
      }
      out.push(`<ol>${items.map((item) => `<li>${inlineMarkdown(item)}</li>`).join("")}</ol>`);
      continue;
    }

    if (/^\|.*\|\s*$/.test(line)) {
      const rows = [];
      while (index < lines.length && /^\|.*\|\s*$/.test(lines[index])) {
        rows.push(lines[index]);
        index += 1;
      }
      out.push(tableHtml(rows, tableStyle));
      tableStyle = "grid";
      continue;
    }

    const paragraph = [];
    while (index < lines.length && lines[index].trim() && !BLOCK_START.test(lines[index])) {
      paragraph.push(lines[index]);
      index += 1;
    }
    out.push(`<p>${inlineMarkdown(paragraph.join(" "))}</p>`);
  }

  return out.filter(Boolean).join("") || "<p><br></p>";
}

function inlineNode(node) {
  if (node.nodeType === 3) return escapeMd(node.nodeValue.replace(/\s+/g, " "));
  if (node.nodeType !== 1) return "";

  const tag = node.tagName;
  if (tag === "BR") return "\n";

  if (tag === "IMG") {
    const width = node.getAttribute("width") || parseInt(node.style?.width, 10) || null;
    const alt = (node.getAttribute("alt") || "").replace(/[[\]]/g, "");
    const src = node.getAttribute("src") || "";
    return `![${alt}](${src}${width ? ` "w:${parseInt(width, 10)}"` : ""})`;
  }

  if (tag === "STRONG" || tag === "B") return `**${inlineMd(node)}**`;
  if (tag === "EM" || tag === "I") return `*${inlineMd(node)}*`;
  if (tag === "S" || tag === "STRIKE" || tag === "DEL") return `~~${inlineMd(node)}~~`;
  if (tag === "CODE") return `\`${node.textContent}\``;
  if (tag === "A") return `[${inlineMd(node)}](${node.getAttribute("href") || ""})`;
  if (BLOCK_TAGS.has(tag)) return `\n\n${inlineMd(node)}\n\n`;

  return inlineMd(node);
}

function inlineMd(node) {
  let out = "";
  node.childNodes.forEach((child) => {
    out += inlineNode(child);
  });
  return out;
}

function listLines(list, ordered, depth) {
  const lines = [];
  [...list.children].forEach((item, index) => {
    if (item.tagName !== "LI") return;
    let text = "";
    const nested = [];
    item.childNodes.forEach((child) => {
      if (child.nodeType === 1 && (child.tagName === "UL" || child.tagName === "OL")) nested.push(child);
      else text += inlineNode(child);
    });
    const bullet = ordered ? `${index + 1}. ` : "- ";
    lines.push(`${"  ".repeat(depth)}${bullet}${text.trim()}`);
    nested.forEach((sub) => lines.push(...listLines(sub, sub.tagName === "OL", depth + 1)));
  });
  return lines;
}

function tableMd(table) {
  const rows = [...table.querySelectorAll("tr")]
    .map((row) => [...row.children].map((cell) => inlineMd(cell).replace(/\|/g, "\\|").trim()))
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

  const style = table.getAttribute("data-style") || "grid";
  return style === "grid" ? lines : `<!--table:${style}-->\n${lines}`;
}

function hasBlockChild(element) {
  return [...element.children].some((child) => BLOCK_TAGS.has(child.tagName));
}

function collectBlocks(node, out) {
  let run = [];

  const flush = () => {
    if (!run.length) return;
    const text = run.map(inlineNode).join("").trim();
    run = [];
    if (text) out.push(text);
  };

  node.childNodes.forEach((child) => {
    if (child.nodeType === 3) {
      run.push(child);
      return;
    }
    if (child.nodeType !== 1) return;

    const tag = child.tagName;
    if (!BLOCK_TAGS.has(tag)) {
      run.push(child);
      return;
    }

    flush();

    if (/^H[1-6]$/.test(tag)) {
      const text = inlineMd(child).trim();
      if (text) out.push(`${"#".repeat(Number(tag[1]))} ${text}`);
      return;
    }

    if (tag === "UL" || tag === "OL") {
      const lines = listLines(child, tag === "OL", 0);
      if (lines.length) out.push(lines.join("\n"));
      return;
    }

    if (tag === "BLOCKQUOTE") {
      const inner = [];
      collectBlocks(child, inner);
      const text = inner.join("\n\n").trim();
      if (text) out.push(text.split("\n").map((line) => (line ? `> ${line}` : ">")).join("\n"));
      return;
    }

    if (tag === "PRE") {
      const text = child.textContent.replace(/\n$/, "");
      if (text.trim()) out.push(`\`\`\`\n${text}\n\`\`\``);
      return;
    }

    if (tag === "HR") {
      out.push("---");
      return;
    }

    if (tag === "TABLE") {
      const table = tableMd(child);
      if (table) out.push(table);
      return;
    }

    if (tag === "IMG") {
      const image = inlineNode(child).trim();
      if (image) out.push(image);
      return;
    }

    if (hasBlockChild(child)) {
      collectBlocks(child, out);
      return;
    }

    const text = inlineMd(child).trim();
    if (text) out.push(text);
  });

  flush();
}

// The page's HTML → Markdown for the database.
export function htmlToMd(html = "") {
  if (typeof document === "undefined") return "";
  const root = document.createElement("div");
  root.innerHTML = html;

  const blocks = [];
  collectBlocks(root, blocks);

  return blocks
    .map((block) => block.replace(/[ \t]+\n/g, "\n").trim())
    .filter(Boolean)
    .join("\n\n")
    .trim();
}