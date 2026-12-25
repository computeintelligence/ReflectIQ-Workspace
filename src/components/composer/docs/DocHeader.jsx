import { Image } from "@/components/ui/image";
import { ChromeLogo, ChromeNumber, ChromeText } from "@/components/composer/docs/ChromeParts";
import { chromeStyles } from "@/lib/doc-chrome";
import { cn } from "@/lib/utils";

const TITLE = "min-w-0 flex-1 text-[10px] uppercase tracking-[0.14em] text-ink-muted";
const CAPTION = "min-w-0 text-[9px] text-ink-muted";

// The printed header, drawn the way the sheet prints it. Page setup's gallery
// renders this same component, so every preview is the real thing — and with
// onEdit passed in the author types straight onto the design itself.
export default function DocHeader({ prefs, pages = 1, compact = false, documentTitle = "", onEdit }) {
  // "stacked" was the older name of the letterhead, so a saved choice still opens.
  const saved = prefs.headerTemplate || "minimal";
  const template = saved === "stacked" ? "letterhead" : saved;
  if (template === "none") return null;

  const text = String(prefs.header || "").trim() || String(documentTitle || "").trim() || "Untitled document";
  const sub = String(prefs.headerSub || "").trim();
  const image = prefs.headerImage || "";
  const styles = chromeStyles(prefs, "header", compact);
  const editTitle = onEdit ? (value) => onEdit({ header: value }) : null;
  const editSub = onEdit ? (value) => onEdit({ headerSub: value }) : null;

  const logo = <ChromeLogo image={image} title={text} compact={compact} />;
  const number = <ChromeNumber pages={pages} compact={compact} show={prefs.pageNumbers !== false} />;
  const title = (className) => (
    <ChromeText
      value={text}
      onEdit={editTitle}
      placeholder="Header title"
      className={cn(TITLE, className)}
      style={styles.title}
    />
  );
  const caption = (className) => (
    <ChromeText
      value={sub}
      onEdit={editSub}
      placeholder="Address, author or contact line"
      className={cn(CAPTION, className)}
      style={styles.sub}
      multiline
    />
  );
  const hasSub = Boolean(sub) || Boolean(onEdit);
  const gap = compact ? "gap-1" : "gap-3";
  const ruled = compact ? "mb-1.5 pb-1" : "mb-4 pb-2";

  if (template === "centered") {
    return (
      <div className={cn("mb-4 border-b border-line text-center", ruled)}>
        {title()}
        {hasSub && caption("mt-0.5")}
      </div>
    );
  }

  // Name on the left, the studio's address and contact stacked on the right —
  // the shape a modern agency letterhead prints.
  if (template === "agency") {
    return (
      <div className={cn("mb-4 flex items-start justify-between border-b border-line", gap, ruled)}>
        <div className="min-w-0 flex-1">
          {title(cn("text-[12px] font-semibold normal-case tracking-[0.02em]", compact && "text-[6.5px]"))}
        </div>
        <div className="min-w-0 max-w-[58%] text-right">{hasSub && caption("whitespace-pre-line")}</div>
      </div>
    );
  }

  // Initials badge, name and studio line: a mark that needs no upload.
  if (template === "monogram") {
    return (
      <div className={cn("mb-4 flex items-center border-b border-line", gap, ruled)}>
        <ChromeLogo image={image} title={text} compact={compact} round />
        <div className="min-w-0 flex-1">
          {title(cn("text-[12px] font-semibold normal-case tracking-[0.04em]"))}
          {hasSub && caption("mt-0.5")}
        </div>
        {number}
      </div>
    );
  }

  // A masthead: the name held between two rules, the way a magazine prints it.
  if (template === "masthead") {
    return (
      <div className={cn("mb-4 border-b border-line text-center", ruled)}>
        <div className={cn("border-y border-line", compact ? "py-0.5" : "py-1")}>
          {title(cn("text-[12px] font-semibold normal-case tracking-[0.3em]", compact && "text-[6.5px]"))}
        </div>
        {hasSub && caption("mt-1")}
      </div>
    );
  }

  if (template === "frame") {
    return (
      <div className={cn("mb-4 rounded border border-line", compact ? "px-1.5 py-1" : "px-3 py-2")}>
        <div className={cn("flex items-center justify-center", gap)}>
          {logo}
          {title(cn("flex-none text-[12px] font-semibold normal-case tracking-[0.16em]"))}
        </div>
        {hasSub && caption("mt-1 text-center")}
      </div>
    );
  }

  if (template === "letterhead") {
    return (
      <div className={cn("mb-4 flex items-center border-b border-line", gap, ruled)}>
        {logo}
        <div className="min-w-0 flex-1">
          {title()}
          {hasSub && caption("mt-0.5")}
        </div>
        {number}
      </div>
    );
  }

  if (template === "banner") {
    return (
      <div className={cn("overflow-hidden rounded", compact ? "mb-1.5" : "mb-4")}>
        {image ? (
          <Image src={image} alt="" className={cn("w-full object-cover", compact ? "h-5" : "h-16")} />
        ) : (
          <div
            aria-hidden="true"
            className={cn("w-full bg-gradient-to-r from-brand-blue to-brand-violet", compact ? "h-5" : "h-16")}
          />
        )}
        <div className={cn("flex items-center justify-between", gap, compact ? "pt-0.5" : "pt-1.5")}>
          {title()}
          {number}
        </div>
      </div>
    );
  }

  if (template === "band") {
    return (
      <div
        className={cn(
          "mb-4 flex items-center justify-between rounded bg-brand-violet/5",
          gap,
          compact ? "mb-1.5 px-1 py-0.5" : "px-2.5 py-1.5"
        )}
      >
        {title()}
        {number}
      </div>
    );
  }

  return (
    <div className={cn("mb-4 flex items-baseline justify-between border-b border-line", gap, ruled)}>
      {title()}
      {number}
    </div>
  );
}