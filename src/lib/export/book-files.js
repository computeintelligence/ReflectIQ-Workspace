import { createZip } from "@/lib/export/zip";
import { fontStack, resolveLayout } from "@/lib/layout-templates";

export function slugify(value) {
  return (
    String(value || "book")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "book"
  );
}

function escapeXml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inline(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

// A deliberately small Markdown → XHTML converter for the EPUB body.
export function markdownToXhtml(markdown) {
  const lines = escapeXml(markdown || "").split("\n");
  const out = [];
  let list = null;
  let paragraph = [];

  const flushParagraph = () => {
    if (paragraph.length) {
      out.push(`<p>${inline(paragraph.join(" "))}</p>`);
      paragraph = [];
    }
  };
  const closeList = () => {
    if (list) {
      out.push(`</${list}>`);
      list = null;
    }
  };

  for (const raw of lines) {
    const line = raw.trim();

    if (!line) {
      flushParagraph();
      closeList();
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      flushParagraph();
      closeList();
      const level = heading[1].length;
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      continue;
    }

    if (/^(-{3,}|\*{3,})$/.test(line)) {
      flushParagraph();
      closeList();
      out.push("<hr/>");
      continue;
    }

    const bullet = line.match(/^[-*]\s+(.*)$/);
    const numbered = line.match(/^\d+\.\s+(.*)$/);
    if (bullet || numbered) {
      flushParagraph();
      const type = bullet ? "ul" : "ol";
      if (list !== type) {
        closeList();
        out.push(`<${type}>`);
        list = type;
      }
      out.push(`<li>${inline((bullet || numbered)[1])}</li>`);
      continue;
    }

    const quote = line.match(/^>\s?(.*)$/);
    if (quote) {
      flushParagraph();
      closeList();
      out.push(`<blockquote><p>${inline(quote[1])}</p></blockquote>`);
      continue;
    }

    paragraph.push(line);
  }

  flushParagraph();
  closeList();
  return out.join("\n");
}

function xhtmlDocument(title, body) {
  return `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en" lang="en">
<head>
<meta charset="utf-8"/>
<title>${escapeXml(title)}</title>
<link rel="stylesheet" type="text/css" href="style.css"/>
</head>
<body>
${body}
</body>
</html>`;
}

export function buildMarkdown(book, chapters) {
  const parts = [`# ${book.title || "Untitled book"}`];

  if (book.subtitle) parts.push(`### ${book.subtitle}`);
  if (book.cover_author) parts.push(`By ${book.cover_author}`);
  if (book.blurb) parts.push("", book.blurb);
  if (book.keywords) parts.push("", `Keywords: ${book.keywords}`);

  for (const chapter of chapters) {
    parts.push("", "---", "", `## ${chapter.title || "Untitled chapter"}`, "", chapter.content || "");
  }

  return `${parts.join("\n").trim()}\n`;
}

// The EPUB stylesheet follows the book's saved page layout, so the layout
// chosen in the designer is what a reader's device renders.
function epubStylesheet(book) {
  const layout = resolveLayout(book);
  const body = fontStack(layout.bodyFont);
  const heading = fontStack(layout.headingFont);

  return `body { font-family: ${body}; font-size: ${layout.bodySize}pt; line-height: ${layout.lineHeight}; margin: 0 1.2em; }
h1, h2, h3 { font-family: ${heading}; line-height: 1.25; margin: 1.4em 0 0.6em; }
h1 { font-size: 1.6em; }
p { margin: 0 0 ${layout.spacing}em; text-indent: ${layout.indent}em; text-align: ${layout.justify ? "justify" : "left"}; }
${layout.dropCap ? "p:first-of-type::first-letter { float: left; font-size: 3em; line-height: 0.85; padding-right: 0.08em; font-weight: 700; }" : ""}
blockquote { margin: 1em 1.5em; font-style: italic; color: #444; }
hr { border: 0; border-top: 1px solid #ccc; margin: 1.6em 0; }
code { font-family: monospace; }
.titlepage { margin-top: 30%; text-align: center; }
.titlepage h1 { font-size: 2em; }
.titlepage .subtitle { font-size: 1.1em; color: #555; }
.titlepage .author { margin-top: 2em; font-size: 1em; letter-spacing: 0.08em; text-transform: uppercase; }`;
}

export function buildEpub(book, chapters) {
  const title = book.title || "Untitled book";
  const author = book.cover_author || "Unknown author";
  const modified = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");

  const files = [{ name: "mimetype", data: "application/epub+zip" }];

  files.push({
    name: "META-INF/container.xml",
    data: `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
<rootfiles>
<rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
</rootfiles>
</container>`,
  });

  const manifest = [
    '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>',
    '<item id="css" href="style.css" media-type="text/css"/>',
    '<item id="titlepage" href="title.xhtml" media-type="application/xhtml+xml"/>',
  ];
  const spine = ['<itemref idref="titlepage"/>'];
  const navItems = [];

  chapters.forEach((chapter, index) => {
    const id = `ch${index + 1}`;
    const href = `chapter-${index + 1}.xhtml`;
    const chapterTitle = chapter.title || `Chapter ${index + 1}`;
    manifest.push(`<item id="${id}" href="${href}" media-type="application/xhtml+xml"/>`);
    spine.push(`<itemref idref="${id}"/>`);
    navItems.push(`<li><a href="${href}">${escapeXml(chapterTitle)}</a></li>`);
    files.push({
      name: `OEBPS/${href}`,
      data: xhtmlDocument(
        chapterTitle,
        `<h1>${escapeXml(chapterTitle)}</h1>\n${markdownToXhtml(chapter.content)}`
      ),
    });
  });

  const metadata = [
    `<dc:identifier id="bookid">${escapeXml(book.id || slugify(title))}</dc:identifier>`,
    `<dc:title>${escapeXml(title)}</dc:title>`,
    `<dc:creator>${escapeXml(author)}</dc:creator>`,
    `<dc:language>en</dc:language>`,
  ];
  if (book.blurb) metadata.push(`<dc:description>${escapeXml(book.blurb)}</dc:description>`);
  if (book.keywords) {
    for (const keyword of book.keywords.split(",").map((item) => item.trim()).filter(Boolean)) {
      metadata.push(`<dc:subject>${escapeXml(keyword)}</dc:subject>`);
    }
  }
  metadata.push(`<meta property="dcterms:modified">${modified}</meta>`);

  files.push({
    name: "OEBPS/content.opf",
    data: `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
${metadata.join("\n")}
</metadata>
<manifest>
${manifest.join("\n")}
</manifest>
<spine>
${spine.join("\n")}
</spine>
</package>`,
  });

  files.push({
    name: "OEBPS/nav.xhtml",
    data: `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="en" lang="en">
<head>
<meta charset="utf-8"/>
<title>Contents</title>
<link rel="stylesheet" type="text/css" href="style.css"/>
</head>
<body>
<nav epub:type="toc" id="toc">
<h1>Contents</h1>
<ol>
<li><a href="title.xhtml">Title page</a></li>
${navItems.join("\n")}
</ol>
</nav>
</body>
</html>`,
  });

  files.push({
    name: "OEBPS/title.xhtml",
    data: xhtmlDocument(
      title,
      `<div class="titlepage">
<h1>${escapeXml(title)}</h1>
${book.subtitle ? `<p class="subtitle">${escapeXml(book.subtitle)}</p>` : ""}
<p class="author">${escapeXml(author)}</p>
</div>`
    ),
  });

  files.push({ name: "OEBPS/style.css", data: epubStylesheet(book) });

  return createZip(files);
}

export function downloadFile(data, filename, type) {
  const blob = new Blob([data], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}