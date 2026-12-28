// The Markdown ReflectIQ writes, read as the blocks a page is made of. The PDF
// and the .docx both read this, so the two files hold the same structure.

// Typographic hyphens and spaces that some models emit are not in every font
// file; plain ones always are, so they never go missing from a page.
export const plainPunctuation = (text) =>
  String(text || "")
    .replace(/[\u2010\u2011]/g, "-")
    .replace(/[\u00a0\u202f]/g, " ");

export function stripInline(text) {
  return plainPunctuation(text)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1");
}

// A line of text as the runs a designer sets differently: **bold** and *italic*.
export function inlineRuns(text) {
  const source = String(text || "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/`([^`]+)`/g, "$1");
  const runs = [];
  const pattern = /\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let last = 0;
  let match;
  while ((match = pattern.exec(source))) {
    if (match.index > last) runs.push({ text: source.slice(last, match.index), bold: false, italic: false });
    if (match[1] !== undefined) runs.push({ text: match[1], bold: true, italic: false });
    else runs.push({ text: match[2], bold: false, italic: true });
    last = pattern.lastIndex;
  }
  if (last < source.length) runs.push({ text: source.slice(last), bold: false, italic: false });
  return runs.length ? runs : [{ text: source, bold: false, italic: false }];
}

const cellsOf = (line) =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => stripInline(cell.trim()));

const TABLE_ROW = /^\s*\|.*\|\s*$/;
const TABLE_RULE = /^\s*\|?[\s:|-]*-{3,}[\s:|-]*\|?\s*$/;

export function blocksOf(markdown) {
  const lines = String(markdown || "").replace(/\r\n?/g, "\n").split("\n");
  const blocks = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trimEnd();
    if (!line.trim()) continue;

    if (TABLE_ROW.test(line) && index + 1 < lines.length && TABLE_RULE.test(lines[index + 1])) {
      const headers = cellsOf(line);
      const rows = [];
      index += 2;
      while (index < lines.length && TABLE_ROW.test(lines[index].trimEnd())) {
        rows.push(cellsOf(lines[index]));
        index += 1;
      }
      index -= 1;
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      blocks.push({ type: `h${Math.min(heading[1].length, 3)}`, text: stripInline(heading[2]) });
      continue;
    }
    const bullet = /^\s*[-*+]\s+(.*)$/.exec(line);
    if (bullet) {
      blocks.push({ type: "li", text: bullet[1] });
      continue;
    }
    const numbered = /^\s*(\d+)[.)]\s+(.*)$/.exec(line);
    if (numbered) {
      blocks.push({ type: "ol", number: Number(numbered[1]) || 1, text: numbered[2] });
      continue;
    }
    const quote = /^>\s?(.*)$/.exec(line);
    if (quote) {
      blocks.push({ type: "quote", text: quote[1] });
      continue;
    }
    if (/^(---|\*\*\*|___)$/.test(line.trim())) {
      blocks.push({ type: "rule" });
      continue;
    }
    blocks.push({ type: "p", text: line.trim() });
  }

  return blocks;
}
