import { useEffect } from "react";
import MarkdownPreview from "@/components/composer/MarkdownPreview";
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
  const pages = Math.max(1, Math.ceil(String(content || "").length / charsPerPage));

  // The status bar shows the page count this page is actually drawing.
  useEffect(() => {
    onPages?.(pages);
  }, [pages, onPages]);

  const columns = Number(prefs.columns) > 1 ? Number(prefs.columns) : undefined;

  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-auto bg-muted/40 px-2 py-4 sm:px-6">
      <div className="mx-auto" style={paged ? { width: `${width}px` } : undefined}>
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
                  padding: `${margin}px`,
                  minHeight: `${height}px`,
                  paddingLeft: margin + (Number(prefs.indentLeft) || 0),
                  paddingRight: margin + (Number(prefs.indentRight) || 0),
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
          {paged && (
            <DocHeader prefs={prefs} pages={pages} documentTitle={title} onEdit={onEditChrome} />
          )}

          {preview ? (
            <MarkdownPreview content={content} />
          ) : (
            <DocEditor
              content={content}
              initialDoc={initialDoc}
              prefs={prefs}
              placeholder={placeholder}
              commandRef={commandRef}
              onDocChange={onDocChange}
              onStateChange={onStateChange}
              onPaintDone={onPaintDone}
              paintArmed={paintArmed}
              onShortcut={onShortcut}
              issues={issues}
              onPickIssue={onPickIssue}
            />
          )}

          {paged && <DocFooter prefs={prefs} pages={pages} onEdit={onEditChrome} />}
        </div>
      </div>
    </div>
  );
}