import { ChromeLogo, ChromeNumber, ChromeText } from "@/components/composer/docs/ChromeParts";
import { chromeStyles } from "@/lib/doc-chrome";
import { cn } from "@/lib/utils";

const LINE = "min-w-0 flex-1 text-[10px] text-ink-muted";
const CAPTION = "min-w-0 text-[9px] text-ink-muted";

// The printed footer, drawn the way the sheet prints it. Page setup's gallery
// renders this same component, so every preview is the real thing — and with
// onEdit passed in the author types straight onto the design itself.
export default function DocFooter({ prefs, pages = 1, compact = false, onEdit }) {
  const template = prefs.footerTemplate || "rule";
  if (template === "none") return null;

  const text = String(prefs.footer || "").trim();
  const sub = String(prefs.footerSub || "").trim();
  const image = prefs.footerImage || "";
  const styles = chromeStyles(prefs, "footer", compact);
  const editTitle = onEdit ? (value) => onEdit({ footer: value }) : null;
  const editSub = onEdit ? (value) => onEdit({ footerSub: value }) : null;

  const logo =
    image || text || sub ? <ChromeLogo image={image} title={text || sub} compact={compact} round /> : null;
  const number = <ChromeNumber pages={pages} compact={compact} show={prefs.pageNumbers !== false} />;
  const line = (className) => (
    <ChromeText
      value={text}
      onEdit={editTitle}
      placeholder="Copyright or contact line"
      className={cn(LINE, className)}
      style={styles.title}
    />
  );
  const caption = (className) => (
    <ChromeText
      value={sub}
      onEdit={editSub}
      placeholder="Website, email or address"
      className={cn(CAPTION, className)}
      style={styles.sub}
      multiline
    />
  );
  const hasSub = Boolean(sub) || Boolean(onEdit);
  const gap = compact ? "gap-1" : "gap-3";
  const ruled = compact ? "mt-1.5 pt-1" : "mt-6 pt-1.5";

  if (template === "page") {
    return (
      <div className={cn("mt-6 text-center", compact && "mt-1.5")}>
        <span className={cn("tabular-nums text-[9px] text-ink-muted", compact && "text-[5.5px]")}>
          {prefs.pageNumbers === false ? "" : `1 / ${pages}`}
        </span>
      </div>
    );
  }

  // Three columns: the copyright, the contact, the page — a printed letterhead
  // footer that holds an address without crowding the text.
  if (template === "columns") {
    return (
      <div
        className={cn(
          "mt-6 grid grid-cols-3 items-start gap-2 border-t border-line pt-1.5",
          compact ? "mt-1.5 gap-1 pt-1" : ""
        )}
      >
        {line()}
        <div className="min-w-0 text-center">{hasSub && caption("whitespace-pre-line")}</div>
        <div className="min-w-0 text-right">{number}</div>
      </div>
    );
  }

  if (template === "letterhead") {
    return (
      <div className={cn("mt-6 flex items-center border-t border-line pt-1.5", gap, compact && ruled)}>
        {logo}
        <div className="min-w-0 flex-1">
          {line()}
          {hasSub && caption("mt-0.5")}
        </div>
        {number}
      </div>
    );
  }

  if (template === "contact") {
    return (
      <div className={cn("mt-6 border-t border-line pt-1.5 text-center", compact && ruled)}>
        <div className="mb-1 flex justify-center">{logo}</div>
        {line()}
        {hasSub && caption("mt-0.5")}
        {number && <div className="mt-0.5">{number}</div>}
      </div>
    );
  }

  if (template === "social") {
    return (
      <div className={cn("mt-6 flex items-center justify-between border-t border-line pt-1.5", gap, compact && ruled)}>
        <div className="flex min-w-0 items-center gap-1.5">
          {line()}
          {hasSub && (
            <>
              <span aria-hidden="true" className="shrink-0 text-[9px] text-ink-muted">
                ·
              </span>
              {caption()}
            </>
          )}
        </div>
        {number}
      </div>
    );
  }

  if (template === "band") {
    return (
      <div
        className={cn(
          "mt-6 flex items-center justify-between rounded bg-brand-violet/5",
          gap,
          compact ? "mt-1.5 px-1 py-0.5" : "px-2.5 py-1.5"
        )}
      >
        <div className="min-w-0 flex-1">
          {line()}
          {hasSub && caption("mt-0.5")}
        </div>
        {number}
      </div>
    );
  }

  return (
    <div className={cn("mt-6 flex items-baseline justify-between border-t border-line pt-1.5", gap, compact && ruled)}>
      <div className="min-w-0 flex-1">
        {line()}
        {hasSub && caption("mt-0.5")}
      </div>
      {number}
    </div>
  );
}