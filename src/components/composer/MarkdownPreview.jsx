import ReactMarkdown from "react-markdown";
import { shapeHtml, splitShapes } from "@/lib/shapes";

const COMPONENTS = {
  h1: ({ children }) => <h1 className="mt-7 mb-3 text-2xl font-bold tracking-tight text-ink first:mt-0">{children}</h1>,
  h2: ({ children }) => <h2 className="mt-6 mb-2 text-xl font-semibold tracking-tight text-ink first:mt-0">{children}</h2>,
  h3: ({ children }) => <h3 className="mt-5 mb-2 text-base font-semibold text-ink first:mt-0">{children}</h3>,
  p: ({ children }) => <p className="my-3 leading-[1.85] text-ink">{children}</p>,
  strong: ({ children }) => <strong className="font-semibold text-ink">{children}</strong>,
  em: ({ children }) => <em className="italic">{children}</em>,
  ul: ({ children }) => <ul className="my-3 list-disc space-y-1.5 pl-6 text-ink">{children}</ul>,
  ol: ({ children }) => <ol className="my-3 list-decimal space-y-1.5 pl-6 text-ink">{children}</ol>,
  li: ({ children }) => <li className="leading-[1.8]">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="my-4 border-l-2 border-brand-violet/40 pl-4 text-ink-muted italic">{children}</blockquote>
  ),
  hr: () => <hr className="my-6 border-line" />,
  a: ({ href, children }) => (
    <a href={href} className="text-brand-violet underline underline-offset-2">
      {children}
    </a>
  ),
  code: ({ children }) => <code className="rounded bg-muted px-1.5 py-0.5 text-[0.9em] text-ink">{children}</code>,
  img: ({ src, alt, title }) => {
    // A resized, placed picture keeps its width and alignment in the Markdown
    // title: "w:320 a:center".
    const width = /(?:^|\s)w:(\d+)/.exec(title || "");
    const align = /(?:^|\s)a:(left|center|right)/.exec(title || "");
    return (
      <span className="my-5 block" style={{ textAlign: align ? align[1] : "left" }}>
        <img
          src={src}
          alt={alt || ""}
          loading="lazy"
          style={{ display: "inline-block", ...(width ? { width: `${width[1]}px` } : {}) }}
          className="h-auto max-w-full rounded-lg bg-muted/40"
        />
      </span>
    );
  },
};

const ALIGN_MARK = /^<!--\s*align:(left|center|right|justify)\s*-->\s*$/gm;

// The prose as runs of one alignment, so what the writer set on the page is what
// the preview and the print view show.
function alignedSegments(text) {
  const segments = [];
  let align = "left";
  let last = 0;
  let found;
  ALIGN_MARK.lastIndex = 0;

  while ((found = ALIGN_MARK.exec(text))) {
    segments.push({ align, text: text.slice(last, found.index) });
    align = found[1];
    last = ALIGN_MARK.lastIndex;
  }
  segments.push({ align, text: text.slice(last) });

  return segments.filter((segment) => segment.text.trim());
}

export default function MarkdownPreview({ content }) {
  if (!content?.trim()) {
    return <p className="text-sm text-ink-muted">Nothing to preview yet. Switch back to write.</p>;
  }

  // Shapes are not Markdown, so the chapter is read in parts: prose through the
  // Markdown reader, shapes drawn exactly as the page draws them.
  return (
    <div className="text-[17px] text-ink">
      {splitShapes(content).map((part, index) =>
        part.type === "shape" ? (
          <div
            key={`shape-${index}`}
            className="my-4"
            dangerouslySetInnerHTML={{ __html: shapeHtml(part.attrs) }}
          />
        ) : (
          alignedSegments(part.text).map((segment, segmentIndex) => (
            <div
              key={`md-${index}-${segmentIndex}`}
              style={segment.align === "left" ? undefined : { textAlign: segment.align }}
            >
              <ReactMarkdown components={COMPONENTS}>{segment.text}</ReactMarkdown>
            </div>
          ))
        )
      )}
    </div>
  );
}