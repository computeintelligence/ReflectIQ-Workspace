import { useEffect } from "react";
import DocsRuler from "@/components/composer/docs/DocsRuler";
import DocEditor from "@/components/composer/editor/DocEditor";
import DocHeader from "@/components/composer/docs/DocHeader";
import DocFooter from "@/components/composer/docs/DocFooter";
import { pageSizeOf } from "@/lib/page-sizes";
import { cn } from "@/lib/utils";

// The writing surface: a page (or a pageless sheet) that grows with the text.
// The page carries the size, margins, header and footer set in Page setup.
export default function DocsPage({
  title,
  content,
  initialDoc,
  json,
  fit,
  onDocChange,
  prefs,
  preview,
  placeholder,
  commandRef,
  onStateChange,
  onPaintDone,
  paintArmed,
  onShortcut,
  onEditChrome,
  issues,
  onPickIssue,
  onPoint,
  onPages,
}) {
  const paged = prefs.pageView === "pages";
  const size = pageSizeOf(prefs.pageSize);
  const landscape = prefs.orientation === "landscape";
  // The sheet is drawn at the size chosen in Page setup, so switching size or
  // orientation visibly changes the page rather than only its label.
  const width = paged ? (landscape ? size.h : size.w) : null;
  const height = paged ? (landscape ? size.w : size.h) : null;
  const margin = Math.max(12, Number(prefs.margin) || 56);

  // How many pages the text fills, estimated from the writing area of the page.
  const area =
    Math.max(1, (landscape ? size.h : size.w) - margin * 2) *
    Math.max(1, (landscape ? size.w : size.h) - margin * 2);
  const charsPerPage = Math.max(400, Math.round(area / ((Number(prefs.size) || 16) ** 2 * 2.2)));
  // A figure's saved data is not prose: each one counts as the third of a page it
  // roughly fills, and a page break starts a new page wherever it stands.
  const text = String(content || "");
  const pages = text.split("<!--pagebreak-->").reduce((sum, part) => {
    const drawn = (part.match(/<!--(?:figure|shape):/g) || []).length;
    return sum + Math.max(1, Math.ceil(part.replace(/<!--[\s\S]*?-->/g, "").trim().length / charsPerPage + drawn * 0.33));
  }, 0);

  // The status bar shows the page count this page is actually drawing.
  useEffect(() => {
    onPages?.(pages);
  }, [pages, onPages]);

  const columns = Number(prefs.columns) > 1 ? Number(prefs.columns) : undefined;

  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-auto bg-muted/40 px-2 py-4 sm:px-6">
      {/* On a small screen, or beside an open tool, the sheet narrows to fit
          instead of running off the side. */}
      <div className={cn("mx-auto max-lg:max-w-full", fit && "max-w-full")} style={paged ? { width: `${width}px` } : undefined}>
        {paged && prefs.ruler && !prefs.focus && <DocsRuler />}

        <div
          className={cn(
            paged ? "doc-page relative shadow-soft ring-1 ring-line" : "doc-page px-1 py-2",
            prefs.lineNumbers && "doc-lines",
            prefs.hyphenate && "doc-hyphenate",
            (prefs.spaceBefore || prefs.spaceAfter) && "doc-spacing"
          )}
          data-template={prefs.template || "plain"}
          style={
            paged
              ? {
                  ...(prefs.pageColor ? { "--paper": prefs.pageColor, background: prefs.pageColor } : {}),
                  padding: `${margin}px`,
                  minHeight: `${height}px`,
                  paddingLeft: `${((margin + (Number(prefs.indentLeft) || 0)) / width) * 100}%`,
                  paddingRight: `${((margin + (Number(prefs.indentRight) || 0)) / width) * 100}%`,
                  columnCount: columns,
                  columnGap: columns ? "28px" : undefined,
                  "--para-before": `${Number(prefs.spaceBefore) || 0}px`,
                  "--para-after": `${Number(prefs.spaceAfter) || 0}px`,
                }
              : undefined
          }
        >
          {prefs.watermark ? (
            <span aria-hidden="true" className="doc-watermark">
              {prefs.watermark}
            </span>
          ) : null}
          {paged && prefs.pageBorder ? <span aria-hidden="true" className="pointer-events-none absolute inset-3" style={{ border: prefs.pageBorder }} /> : null}
          {paged && (
            <DocHeader prefs={prefs} pages={pages} documentTitle={title} onEdit={onEditChrome} />
          )}

          {/* A preview is the same page with the pen put down, so nothing the
              author styled goes missing in it. */}
          <DocEditor
            content={content}
            initialDoc={initialDoc}
            json={json}
            prefs={preview ? { ...prefs, protected: true, showMarks: false } : prefs}
            placeholder={placeholder}
            commandRef={commandRef}
            onDocChange={onDocChange}
            onStateChange={onStateChange}
            onPaintDone={onPaintDone}
            paintArmed={paintArmed}
            onShortcut={onShortcut}
            issues={preview ? undefined : issues}
            onPickIssue={onPickIssue}
            onPoint={onPoint}
          />

          {paged && <DocFooter prefs={prefs} pages={pages} onEdit={onEditChrome} />}
        </div>
      </div>
    </div>
  );
}