export function countWords(text) {
  if (!text) return 0;
  // Comments carry a table's or a shape's styling, not prose, so they are not
  // words.
  return text
    .replace(/<!--[\s\S]*?-->/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export function readingMinutes(words) {
  return Math.max(1, Math.round((words || 0) / 220));
}

const HEADING = /^\s{0,3}#{1,2}\s+(.+?)\s*#*\s*$/;
const CHUNK_WORDS = 900;
const CHUNK_THRESHOLD = 1200;

/**
 * Turns a Markdown or plain-text manuscript into chapters.
 * Headings (# or ##) start a new chapter; prose with no headings is split
 * into readable parts so an imported draft is never one endless chapter.
 */
export function splitManuscript(raw) {
  const text = (raw || "").replace(/\r\n?/g, "\n").trim();
  if (!text) return [];

  const blocks = [];
  let current = { title: "", lines: [] };
  let hasHeading = false;

  for (const line of text.split("\n")) {
    const heading = line.match(HEADING);
    if (heading) {
      hasHeading = true;
      if (current.title || current.lines.join("\n").trim()) blocks.push(current);
      current = { title: heading[1], lines: [] };
    } else {
      current.lines.push(line);
    }
  }
  blocks.push(current);

  let chapters = blocks
    .map((block) => ({ title: block.title.trim(), content: block.lines.join("\n").trim() }))
    .filter((chapter) => chapter.title || chapter.content);

  const words = text.split(/\s+/).filter(Boolean);
  if (!hasHeading && words.length > CHUNK_THRESHOLD) {
    chapters = [];
    for (let start = 0; start < words.length; start += CHUNK_WORDS) {
      chapters.push({
        title: `Part ${chapters.length + 1}`,
        content: words.slice(start, start + CHUNK_WORDS).join(" "),
      });
    }
  }

  if (!chapters.length) chapters = [{ title: "Chapter 1", content: text }];

  return chapters.map((chapter, index) => ({
    title: chapter.title || `Chapter ${index + 1}`,
    content: chapter.content,
    position: index,
    word_count: countWords(chapter.content),
  }));
}