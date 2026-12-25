import { cn } from "@/lib/utils";
import { fontStack, runningHeadText } from "@/lib/layout-templates";

// A small page mock: it reflects the typography choices (leading, indent,
// spacing, drop cap, justification) plus the running head and folio closely
// enough to compare templates.
export default function PagePreview({ layout, book, className }) {
  const body = fontStack(layout.bodyFont);
  const heading = fontStack(layout.headingFont);
  const head = runningHeadText(layout, book);

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-lg border border-line bg-white p-2.5 text-[6px] leading-snug text-neutral-800",
        className
      )}
    >
      {head && (
        <p
          style={{ fontFamily: body, fontSize: "4px", letterSpacing: "0.14em", textTransform: "uppercase" }}
          className="mb-1 truncate text-center text-neutral-400"
        >
          {head}
        </p>
      )}

      <p style={{ fontFamily: heading, fontWeight: 700, fontSize: "8px", margin: "0 0 4px" }}>
        Chapter one
      </p>
      <div
        style={{ fontFamily: body, lineHeight: layout.lineHeight, textAlign: layout.justify ? "justify" : "left" }}
      >
        <p
          style={{
            margin: `0 0 ${Math.max(layout.spacing, 0.35)}em`,
            textIndent: layout.dropCap ? 0 : `${layout.indent}em`,
          }}
        >
          {layout.dropCap && (
            <span
              style={{
                float: "left",
                fontFamily: heading,
                fontSize: "2.6em",
                lineHeight: 0.8,
                paddingRight: "0.06em",
                fontWeight: 700,
              }}
            >
              O
            </span>
          )}
          nce there was a story that wanted to be told, and a writer who finally sat down to tell it.
        </p>
        <p style={{ margin: 0, textIndent: `${layout.indent}em` }}>
          Every page begins the same way: one honest sentence after another, until the end arrives.
        </p>
      </div>

      {layout.pageNumbers !== "none" && (
        <p
          style={{
            fontFamily: body,
            fontSize: "5px",
            marginTop: "auto",
            paddingTop: "4px",
            textAlign: layout.pageNumbers === "outer" ? "right" : "center",
          }}
          className="text-neutral-400"
        >
          12
        </p>
      )}
    </div>
  );
}