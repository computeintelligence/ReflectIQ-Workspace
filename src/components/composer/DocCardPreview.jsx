import { mdToHtml } from "@/lib/rich-text";

// The words of a saved page, without the markers that carry its layout.
export function plainText(markdown = "") {
  return String(markdown)
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/^\s*[-*+]\s+/gm, "• ")
    .replace(/\\([[\]()*_#.-])/g, "$1")
    .replace(/[#>*_`|]/g, "")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

// The document's own first page, shrunk onto the card: its title, then the
// saved words laid out the way the editor draws them — headings, lists, quotes,
// tables and pictures included — so a card shows the file itself, not a sketch.
export default function DocCardPreview({ title, text, accent = "#2563eb" }) {
  const body = String(text || "").replace(/<!--[\s\S]*?-->/g, "").trim();
  return (
    <div className="relative h-full overflow-hidden rounded-t-[1.2rem] border-b border-line bg-gradient-to-br from-[#EEF4FF] via-[#F1EDFF] to-[#FCEEF8] px-6 pt-4">
      <div className="mx-auto h-full w-full max-w-[178px] overflow-hidden rounded-t-md bg-white px-3.5 pt-3 shadow-[0_6px_18px_rgba(16,24,40,0.12)]">
        <div className="mb-1.5 h-[3px] w-6 rounded-full" style={{ background: accent }} />
        <p className="line-clamp-2 text-[9px] font-bold leading-tight text-[#111827]">{title || "Untitled document"}</p>
        {body ? (
          <div className="doc-card-page mt-1.5" dangerouslySetInnerHTML={{ __html: mdToHtml(body) }} />
        ) : (
          <div className="mt-2 space-y-1.5" aria-hidden="true">
            {[100, 90, 96, 60].map((width, index) => (
              <div key={index} className="h-[3px] rounded-full bg-[#E5E7EB]" style={{ width: `${width}%` }} />
            ))}
          </div>
        )}
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#F6EEF9] to-transparent" />
    </div>
  );
}
