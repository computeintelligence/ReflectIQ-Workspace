// Turns an uploaded manuscript into Markdown, so the composer shows the real
// words instead of the file's raw bytes.

const TEXT_EXTENSIONS = [".md", ".markdown", ".txt"];
const HTML_EXTENSIONS = [".html", ".htm"];

export const DOCUMENT_EXTENSIONS = [...TEXT_EXTENSIONS, ...HTML_EXTENSIONS, ".docx", ".pdf"];

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decodeEntities(value) {
  return value.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (whole, code) => {
    if (code[0] === "#") {
      const point = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(point) ? String.fromCodePoint(point) : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });
}

export function extensionOf(name = "") {
  const match = /\.[^.]+$/.exec(String(name).toLowerCase());
  return match ? match[0] : "";
}

export function isDocumentFile(file) {
  return DOCUMENT_EXTENSIONS.includes(extensionOf(file?.name));
}

export function baseNameOf(name = "") {
  return String(name).replace(/\.[^.]+$/, "").trim();
}

async function inflateRaw(bytes) {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("This browser can't open Word files. Save the document as .txt and try again.");
  }
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Response(stream).arrayBuffer();
}

// Minimal ZIP reader: walks the central directory and returns one entry's text.
async function readZipEntry(buffer, wanted) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const decoder = new TextDecoder();

  let end = -1;
  for (let i = buffer.byteLength - 22; i >= 0 && i > buffer.byteLength - 66000; i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) return null;

  const entries = view.getUint16(end + 10, true);
  let offset = view.getUint32(end + 16, true);

  for (let i = 0; i < entries; i += 1) {
    if (view.getUint32(offset, true) !== 0x02014b50) return null;

    const method = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLength));

    if (name === wanted) {
      const localNameLength = view.getUint16(localOffset + 26, true);
      const localExtraLength = view.getUint16(localOffset + 28, true);
      const start = localOffset + 30 + localNameLength + localExtraLength;
      const data = bytes.subarray(start, start + compressedSize);
      if (method === 0) return decoder.decode(data);
      return decoder.decode(await inflateRaw(data));
    }

    offset += 46 + nameLength + extraLength + commentLength;
  }

  return null;
}

function wordXmlToMarkdown(xml) {
  const body = xml.replace(/<w:(drawing|pict)[\s\S]*?<\/w:\1>/g, " ");
  const blocks = body.split(/<\/w:p>/).map((paragraph) => {
    const style = /<w:pStyle w:val="([^"]*)"/.exec(paragraph)?.[1] || "";
    const text = decodeEntities(
      [...paragraph.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)].map((match) => match[1]).join("")
    )
      .replace(/\s+/g, " ")
      .trim();

    if (!text) return "";

    const heading = /^heading\s*([1-6])$/i.exec(style);
    if (heading) return `${"#".repeat(Number(heading[1]))} ${text}`;
    if (/^title$/i.test(style)) return `# ${text}`;
    if (/^(subtitle|heading)$/i.test(style)) return `## ${text}`;
    if (/^list(bullet|paragraph)/i.test(style)) return `- ${text}`;
    if (/^listnumber/i.test(style)) return `1. ${text}`;
    if (/quote/i.test(style)) return `> ${text}`;
    return text;
  });

  return blocks.filter(Boolean).join("\n\n").trim();
}

function htmlToMarkdown(html) {
  if (typeof DOMParser === "undefined") return decodeEntities(String(html).replace(/<[^>]+>/g, " ")).trim();

  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("script,style,head").forEach((node) => node.remove());

  const blocks = [];
  doc.body.querySelectorAll("h1,h2,h3,h4,h5,h6,p,li,blockquote").forEach((node) => {
    const text = decodeEntities(node.textContent || "").replace(/\s+/g, " ").trim();
    if (!text) return;

    const tag = node.tagName.toLowerCase();
    if (/^h[1-6]$/.test(tag)) blocks.push(`${"#".repeat(Number(tag[1]))} ${text}`);
    else if (tag === "li") blocks.push(`- ${text}`);
    else if (tag === "blockquote") blocks.push(`> ${text}`);
    else blocks.push(text);
  });

  return blocks.join("\n\n").trim();
}

// Reads one uploaded file as Markdown. PDFs are handed to `convertPdf`, since
// their text has to be read by the document converter.
export async function readDocumentAsMarkdown(file, { convertPdf } = {}) {
  const extension = extensionOf(file?.name);

  if (TEXT_EXTENSIONS.includes(extension)) return (await file.text()).trim();
  if (HTML_EXTENSIONS.includes(extension)) return htmlToMarkdown(await file.text());

  if (extension === ".docx") {
    const xml = await readZipEntry(await file.arrayBuffer(), "word/document.xml");
    if (!xml) throw new Error("That Word file looks damaged — we couldn't find its text.");
    return wordXmlToMarkdown(xml);
  }

  if (extension === ".pdf") {
    if (!convertPdf) throw new Error("PDF files need the document converter.");
    return (await convertPdf(file)).trim();
  }

  throw new Error(`We can't read ${extension || "that kind of"} files yet. Use DOCX, PDF, Markdown or plain text.`);
}