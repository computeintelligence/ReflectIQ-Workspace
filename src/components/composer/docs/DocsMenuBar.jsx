import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const SHORTCUTS = [
  ["Bold", "Ctrl + B"],
  ["Italic", "Ctrl + I"],
  ["Add a link", "Ctrl + K"],
  ["Find and replace", "Ctrl + F"],
  ["Open a file", "Ctrl + O"],
  ["Save now", "Ctrl + S"],
  ["Undo", "Ctrl + Z"],
  ["Redo", "Ctrl + Shift + Z"],
  ["Clear formatting", "Ctrl + \\"],
];

function Row({ children, shortcut, onSelect }) {
  return (
    <DropdownMenuItem
      onSelect={onSelect}
      className="flex items-center justify-between gap-6 rounded-lg text-[13px]"
    >
      <span className="min-w-0">{children}</span>
      {shortcut && <span className="shrink-0 text-[11px] tabular-nums text-ink-muted">{shortcut}</span>}
    </DropdownMenuItem>
  );
}

function Sub({ label, children }) {
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger className="rounded-lg text-[13px]">{label}</DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="rounded-xl">{children}</DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

function PageLink({ to, bookId, children }) {
  return (
    <DropdownMenuItem asChild className="rounded-lg text-[13px]">
      <Link to={to.replace("$bookId", bookId)}>{children}</Link>
    </DropdownMenuItem>
  );
}

function Menu({ label, children }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="h-8 shrink-0 touch-manipulation whitespace-nowrap rounded-md px-2.5 text-[13px] font-medium text-ink-muted transition-colors hover:bg-muted hover:text-ink data-[state=open]:bg-muted data-[state=open]:text-ink"
        >
          {label}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-60 rounded-xl"
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// The document menu bar. Every item is wired to the editor or to the page-layout
// page where the real print settings live.
export default function DocsMenuBar({
  onCommand,
  prefs,
  preview,
  bookId,
  chapters,
  activeChapterId,
  onSelectChapter,
  onAddChapter,
  onDeleteChapter,
  onMoveChapter,
  onOpen,
}) {
  const [helpOpen, setHelpOpen] = useState(false);

  return (
    <>
      <div className="flex items-center gap-0.5 overflow-x-auto border-b border-line bg-surface px-1.5 py-1 no-scrollbar">
        {chapters && (
          <Menu label="Chapters">
            <p className="px-2 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              All chapters ({chapters.length})
            </p>
            <div className="max-h-[52vh] overflow-y-auto">
              {chapters.map((chapter, index) => (
                <Row
                  key={chapter.id}
                  onSelect={() => onSelectChapter(chapter)}
                  shortcut={`${(chapter.word_count || 0).toLocaleString("en-US")}w`}
                >
                  <span className="flex items-center gap-2">
                    <Check
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        chapter.id === activeChapterId ? "text-brand-violet" : "opacity-0"
                      )}
                      aria-hidden="true"
                    />
                    <span className="w-4 shrink-0 text-right text-[11px] tabular-nums text-ink-muted">
                      {index + 1}
                    </span>
                    <span className="max-w-[168px] truncate">{chapter.title || "Untitled chapter"}</span>
                  </span>
                </Row>
              ))}
            </div>
            <DropdownMenuSeparator />
            <Row onSelect={onAddChapter}>New chapter</Row>
            <Row onSelect={() => onMoveChapter(-1)}>Move this chapter up</Row>
            <Row onSelect={() => onMoveChapter(1)}>Move this chapter down</Row>
            <Row onSelect={onDeleteChapter}>Delete this chapter</Row>
          </Menu>
        )}

        <Menu label="File">
          <Row shortcut="Ctrl+O" onSelect={onOpen}>Open a book or file</Row>
          <DropdownMenuSeparator />
          <Row shortcut="Ctrl+S" onSelect={() => onCommand("save")}>Save now</Row>
          <Row onSelect={() => onCommand("download")}>Download as Markdown</Row>
          <Row onSelect={() => onCommand("print")}>Print or save as PDF</Row>
          <DropdownMenuSeparator />
          <PageLink to="/composer/$bookId/layout" bookId={bookId}>Page setup and layout</PageLink>
          <Row onSelect={() => onCommand("pagesetup")}>Page size, margins and header…</Row>
          <Row onSelect={() => onCommand("focus")}>Focus mode</Row>
          <Row onSelect={() => onCommand("media")}>Chapter media</Row>
        </Menu>

        <Menu label="Edit">
          <Row shortcut="Ctrl+Z" onSelect={() => onCommand("undo")}>Undo</Row>
          <Row shortcut="Ctrl+Shift+Z" onSelect={() => onCommand("redo")}>Redo</Row>
          <DropdownMenuSeparator />
          <Row shortcut="Ctrl+F" onSelect={() => onCommand("find")}>Find and replace</Row>
          <Row onSelect={() => onCommand("selectAll")}>Select all</Row>
          <DropdownMenuSeparator />
          <Row shortcut="Ctrl+\" onSelect={() => onCommand("clear")}>Clear formatting</Row>
        </Menu>

        <Menu label="View">
          <Row onSelect={() => onCommand("prefs", { ruler: !prefs.ruler })}>
            {prefs.ruler ? "Hide ruler" : "Show ruler"}
          </Row>
          <Row onSelect={() => onCommand("prefs", { outline: !prefs.outline })}>
            {prefs.outline ? "Hide outline" : "Show outline"}
          </Row>
          <DropdownMenuSeparator />
          <Row onSelect={() => onCommand("prefs", { pageView: prefs.pageView === "pages" ? "pageless" : "pages" })}>
            {prefs.pageView === "pages" ? "Switch to pageless format" : "Switch to pages format"}
          </Row>
          <Sub label="Page orientation">
            <Row onSelect={() => onCommand("prefs", { orientation: "portrait" })}>Portrait</Row>
            <Row onSelect={() => onCommand("prefs", { orientation: "landscape" })}>Landscape</Row>
          </Sub>
          <Sub label="Zoom">
            {[75, 90, 100, 110, 125, 150].map((zoom) => (
              <Row key={zoom} onSelect={() => onCommand("zoom", zoom)}>
                {zoom}%
              </Row>
            ))}
          </Sub>
          <DropdownMenuSeparator />
          <Row onSelect={() => onCommand("preview")}>{preview ? "Back to writing" : "Preview"}</Row>
        </Menu>

        <Menu label="Insert">
          <Row onSelect={() => onCommand("image")}>Image (upload or URL)</Row>
          <Row shortcut="Ctrl+K" onSelect={() => onCommand("link")}>Link</Row>
          <Row onSelect={() => onCommand("table")}>Table…</Row>
          <Row onSelect={() => onCommand("shapes")}>Shapes and lines…</Row>
          <Row onSelect={() => onCommand("divider")}>Horizontal line</Row>
          <DropdownMenuSeparator />
          <Row onSelect={() => onCommand("media")}>Media library</Row>
        </Menu>

        <Menu label="Format">
          <Sub label="Text">
            <Row shortcut="Ctrl+B" onSelect={() => onCommand("wrap", "**")}>Bold</Row>
            <Row shortcut="Ctrl+I" onSelect={() => onCommand("wrap", "*")}>Italic</Row>
            <Row onSelect={() => onCommand("wrap", "~~")}>Strikethrough</Row>
            <Row onSelect={() => onCommand("wrap", "`")}>Code</Row>
          </Sub>
          <Sub label="Paragraph styles">
            <Row onSelect={() => onCommand("style", "normal")}>Normal text</Row>
            <Row onSelect={() => onCommand("style", "h1")}>Heading 1</Row>
            <Row onSelect={() => onCommand("style", "h2")}>Heading 2</Row>
            <Row onSelect={() => onCommand("style", "h3")}>Heading 3</Row>
            <Row onSelect={() => onCommand("style", "quote")}>Quote</Row>
          </Sub>
          <Sub label="Align and indent">
            <Row onSelect={() => onCommand("prefs", { align: "left" })}>Left</Row>
            <Row onSelect={() => onCommand("prefs", { align: "center" })}>Centre</Row>
            <Row onSelect={() => onCommand("prefs", { align: "right" })}>Right</Row>
            <Row onSelect={() => onCommand("prefs", { align: "justify" })}>Justify</Row>
          </Sub>
          <Sub label="Line and paragraph spacing">
            <Row onSelect={() => onCommand("prefs", { lineHeight: 1.4 })}>Single</Row>
            <Row onSelect={() => onCommand("prefs", { lineHeight: 1.6 })}>1.15</Row>
            <Row onSelect={() => onCommand("prefs", { lineHeight: 1.9 })}>1.5</Row>
            <Row onSelect={() => onCommand("prefs", { lineHeight: 2.3 })}>Double</Row>
          </Sub>
          <Sub label="Bullets and numbering">
            <Row onSelect={() => onCommand("prefix", "- ")}>Bulleted list</Row>
            <Row onSelect={() => onCommand("number")}>Numbered list</Row>
            <Row onSelect={() => onCommand("prefix", "- [ ] ")}>Checklist</Row>
          </Sub>
          <DropdownMenuSeparator />
          <PageLink to="/composer/$bookId/layout" bookId={bookId}>Headers and footers</PageLink>
          <PageLink to="/composer/$bookId/layout" bookId={bookId}>Page numbers</PageLink>
          <Sub label="Page orientation">
            <Row onSelect={() => onCommand("prefs", { orientation: "portrait" })}>Portrait</Row>
            <Row onSelect={() => onCommand("prefs", { orientation: "landscape" })}>Landscape</Row>
          </Sub>
          <Row onSelect={() => onCommand("prefs", { pageView: prefs.pageView === "pages" ? "pageless" : "pages" })}>
            {prefs.pageView === "pages" ? "Switch to pageless format" : "Switch to pages format"}
          </Row>
          <DropdownMenuSeparator />
          <Row onSelect={() => onCommand("table")}>Table…</Row>
          <Row onSelect={() => onCommand("image")}>Image</Row>
          <Row onSelect={() => onCommand("divider")}>Horizontal line</Row>
          <DropdownMenuSeparator />
          <Row shortcut="Ctrl+\" onSelect={() => onCommand("clear")}>Clear formatting</Row>
        </Menu>

        <button
          type="button"
          onClick={() => onCommand("templates")}
          className="h-8 shrink-0 touch-manipulation whitespace-nowrap rounded-md px-2.5 text-[13px] font-medium text-ink-muted transition-colors hover:bg-muted hover:text-ink"
        >
          Templates
        </button>

        <Menu label="Tools">
          <Row onSelect={() => onCommand("find")}>Find and replace</Row>
          <Row onSelect={() => onCommand("wordcount")}>Word count</Row>
          <DropdownMenuSeparator />
          <PageLink to="/composer/$bookId/layout" bookId={bookId}>Page layout</PageLink>
          <Row onSelect={() => onCommand("media")}>Chapter media</Row>
        </Menu>

        <Menu label="ReflectIQ">
          <Row onSelect={() => onCommand("ai", "check")}>Proofread this chapter</Row>
          <Row onSelect={() => onCommand("ai", "review")}>Review this chapter</Row>
          <Row onSelect={() => onCommand("ai", "rewrite")}>Rewrite this chapter</Row>
        </Menu>

        <Menu label="Extensions">
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="rounded-lg text-[13px]">Add-ons</DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="rounded-xl">
              <Row onSelect={() => onCommand("media")}>Chapter media</Row>
              <PageLink to="/design/$bookId" bookId={bookId}>Open the design studio</PageLink>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </Menu>

        <Menu label="Help">
          <Row onSelect={() => window.setTimeout(() => setHelpOpen(true), 0)}>Keyboard shortcuts</Row>
          <Row onSelect={() => onCommand("wordcount")}>Word count</Row>
        </Menu>
      </div>

      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="rounded-[24px] sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Keyboard shortcuts</DialogTitle>
            <DialogDescription>These work anywhere in the chapter.</DialogDescription>
          </DialogHeader>
          <ul className="space-y-1.5">
            {SHORTCUTS.map(([label, keys]) => (
              <li key={label} className="flex items-center justify-between gap-4 text-sm text-ink">
                <span>{label}</span>
                <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-semibold text-ink-muted">{keys}</span>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}