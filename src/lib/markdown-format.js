// Pure selection helpers for the Markdown editing surface. Each takes
// { value, start, end } and returns the next value plus the selection to restore.

export function toggleWrap(state, before, after = before) {
  const { value, start, end } = state;
  const selected = value.slice(start, end);

  const outerBefore = value.slice(Math.max(0, start - before.length), start);
  const outerAfter = value.slice(end, end + after.length);
  if (outerBefore === before && outerAfter === after) {
    const next = value.slice(0, start - before.length) + selected + value.slice(end + after.length);
    return { value: next, start: start - before.length, end: end - before.length };
  }

  if (selected.length >= before.length + after.length && selected.startsWith(before) && selected.endsWith(after)) {
    const inner = selected.slice(before.length, selected.length - after.length);
    return { value: value.slice(0, start) + inner + value.slice(end), start, end: start + inner.length };
  }

  const next = value.slice(0, start) + before + selected + after + value.slice(end);
  return { value: next, start: start + before.length, end: end + before.length };
}

function lineRange(value, start, end) {
  const from = value.lastIndexOf("\n", start - 1) + 1;
  let to = value.indexOf("\n", end);
  if (to === -1) to = value.length;
  return { from, to, block: value.slice(from, to) };
}

export function toggleLinePrefix(state, prefix) {
  const { value, start, end } = state;
  const { from, to, block } = lineRange(value, start, end);
  const lines = block.split("\n");
  const allPrefixed = lines.every((line) => line.trim() === "" || line.startsWith(prefix));

  const nextLines = lines.map((line) => {
    if (line.trim() === "") return line;
    if (allPrefixed) return line.startsWith(prefix) ? line.slice(prefix.length) : line;
    return prefix + line;
  });

  const nextBlock = nextLines.join("\n");
  return { value: value.slice(0, from) + nextBlock + value.slice(to), start: from, end: from + nextBlock.length };
}

// Numbered lists need running numbers, so they get their own toggle.
export function toggleNumbered(state) {
  const { value, start, end } = state;
  const { from, to, block } = lineRange(value, start, end);
  const lines = block.split("\n");
  const numbered = /^\d+\.\s+/;
  const allNumbered = lines.every((line) => line.trim() === "" || numbered.test(line));

  let count = 0;
  const nextLines = lines.map((line) => {
    if (line.trim() === "") return line;
    if (allNumbered) return line.replace(numbered, "");
    count += 1;
    return `${count}. ${line}`;
  });

  const nextBlock = nextLines.join("\n");
  return { value: value.slice(0, from) + nextBlock + value.slice(to), start: from, end: from + nextBlock.length };
}

export function setHeading(state, level) {
  const { value, start, end } = state;
  const { from, to, block } = lineRange(value, start, end);
  const nextBlock = block
    .split("\n")
    .map((line) => {
      const bare = line.replace(/^#{1,6}\s+/, "");
      return level ? `${"#".repeat(level)} ${bare}` : bare;
    })
    .join("\n");
  return { value: value.slice(0, from) + nextBlock + value.slice(to), start: from, end: from + nextBlock.length };
}

export function insertAt(state, text) {
  const { value, start, end } = state;
  const before = value.slice(0, start);
  const lead = before.length === 0 || before.endsWith("\n") ? "" : "\n\n";
  const block = `${lead}${text}\n`;
  const caret = start + block.length;
  return { value: before + block + value.slice(end), start: caret, end: caret };
}

export function stripFormatting(state) {
  const { value, start, end } = state;
  if (start === end) return state;
  const cleaned = value
    .slice(start, end)
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/~~(.+?)~~/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/_(.+?)_/g, "$1")
    .replace(/`(.+?)`/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/^[-*]\s+/gm, "")
    .replace(/^\d+\.\s+/gm, "");
  return { value: value.slice(0, start) + cleaned + value.slice(end), start, end: start + cleaned.length };
}

export const TABLE_SNIPPET = `| Column | Column |
| --- | --- |
|  |  |`;