// A miniature page: the title, then the first lines of the document's text.
export function plainText(markdown = "") {
  return String(markdown)
    // Saved figures and styles travel as comments; a card shows only the words.
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/^\s*[-*+]\s+/gm, "• ")
    .replace(/\\([[\]()*_#.-])/g, "$1")
    .replace(/[#>*_`|]/g, "")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

export default function DocCardPreview({ title, text, accent = "#2563eb" }) {
  const all = plainText(text).split("\n").filter(Boolean);
  if (all[0] && title && all[0].trim() === title.trim()) all.shift();
  const lines = all.slice(0, 9);
  return (
    <div className="relative h-44 overflow-hidden rounded-t-[1.2rem] border-b border-line bg-gradient-to-br from-[#EEF4FF] via-[#F1EDFF] to-[#FCEEF8] px-8 pt-5">
      <div className="mx-auto h-full w-full max-w-[170px] overflow-hidden rounded-t-md bg-white px-3.5 pt-3 shadow-[0_6px_18px_rgba(16,24,40,0.12)]">
        <div className="mb-1.5 h-[3px] w-6 rounded-full" style={{ background: accent }} />
        <p className="line-clamp-2 text-[9px] font-bold leading-tight text-[#111827]">{title || "Untitled document"}</p>
        {lines.length ? (
          <div className="mt-1.5 space-y-[3px]">
            {lines.map((line, index) => (
              <p key={index} className="line-clamp-2 text-[5.5px] leading-[1.5] text-[#4B5563]">
                {line}
              </p>
            ))}
          </div>
        ) : (
          <div className="mt-2 space-y-1.5">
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
