import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import WritingTools from "@/components/composer/WritingTools";
import VersionHistory from "@/components/composer/VersionHistory";
import FindReplace from "@/components/composer/FindReplace";
import InsertDialog from "@/components/composer/InsertDialog";
import DocsRibbon from "@/components/composer/docs/ribbon/DocsRibbon";
import DocsStatusBar from "@/components/composer/docs/DocsStatusBar";
import { diagramImage } from "@/components/composer/docs/ribbon/ribbon-art";
import CommandPalette, { useCommandShortcut } from "@/components/studio/CommandPalette";
import PageSetup from "@/components/composer/docs/PageSetup";
import DocsOutline from "@/components/composer/docs/DocsOutline";
import DocsPage from "@/components/composer/docs/DocsPage";
import OpenDialog from "@/components/composer/docs/OpenDialog";
import PageTemplates from "@/components/composer/docs/PageTemplates";
import ChartDialog from "@/components/composer/docs/ChartDialog";
import DocTemplates from "@/components/composer/docs/DocTemplates";
import TablePicker from "@/components/composer/docs/TablePicker";
import SelectionBar from "@/components/composer/editor/SelectionBar";
import ShapeInspector from "@/components/composer/docs/ShapeInspector";
import ShapePicker from "@/components/composer/docs/ShapePicker";
import ProofreadButton from "@/components/proof/ProofreadButton";
import ProofPanel from "@/components/proof/ProofPanel";
import ProofCard from "@/components/proof/ProofCard";
import useDocsPrefs from "@/hooks/useDocsPrefs";
import useProofread from "@/hooks/useProofread";
import useReflectIQStudio from "@/hooks/useReflectIQStudio";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { downloadMarkdown, fontStack, outlineOf } from "@/lib/docs-editor";
import { mdToHtml } from "@/lib/rich-text";
import { resolveDoc } from "@/lib/doc-model";
import { countWords, readingMinutes } from "@/lib/chapters";
import { cn } from "@/lib/utils";

const STYLE_TAGS = { normal: "p", quote: "blockquote", h1: "h1", h2: "h2", h3: "h3" };
const WRAPS = { "**": "bold", "*": "italic", "~~": "strike", "`": "code" };

// The document editor: menu bar, toolbar, outline and a page you type on.
// The page edits real formatted text and hands Markdown back to the chapter,
// which is what the document and its exports are built from.
export default function DocsEditor({
  book,
  chapterId,
  draft,
  onChange,
  status,
  onSaveNow,
  onRestoreVersion,
  media,
  chapters,
  activeChapterId,
  onSelectChapter,
  onAddChapter,
  onDeleteChapter,
  onMoveChapter,
  onImportFile,
  onDuplicateChapter,
  onRenameChapter,
  onEmojiChapter,
  onReorderChapters,
}) {
  const [prefs, updatePrefs] = useDocsPrefs();
  const editorRef = useRef(null);
  const [findOpen, setFindOpen] = useState(false);
  const [insertMode, setInsertMode] = useState(null);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [preview, setPreview] = useState(false);
  const [paint, setPaint] = useState(false);
  const [editorState, setEditorState] = useState({});
  const [initialDoc] = useState(() => resolveDoc(draft.content, draft.content_json));
  const [aiOpen, setAiOpen] = useState(false);
  const [aiTab, setAiTab] = useState("check");
  const [openFileOpen, setOpenFileOpen] = useState(false);
  const [tableOpen, setTableOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [docTemplatesOpen, setDocTemplatesOpen] = useState(false);
  const [chartKind, setChartKind] = useState(null);
  const [palette, setPalette] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [shapesOpen, setShapesOpen] = useState(false);
  const [proofOpen, setProofOpen] = useState(false);
  const [proofCard, setProofCard] = useState(null);
  const [pages, setPages] = useState(1);

  useCommandShortcut(setPalette);

  const words = countWords(draft.content);
  const headings = useMemo(() => outlineOf(draft.content), [draft.content]);

  // The proofreading bot reads this chapter while it is switched on, and marks
  // the words it would change without touching them.
  const proof = useProofread({ mode: "docx", title: draft.title, content: draft.content });

  // What the author has highlighted: the AI tools and ReflectIQ work on that
  // alone, so a rewrite replaces the selection instead of the whole chapter.
  const selection = String(editorState.selectionText || "").trim();
  const hasSelection = Boolean(editorState.selected && selection);

  const fixProof = (issue) => {
    runEditor("proofFix", issue);
    proof.dismiss(issue.id);
    setProofCard(null);
  };

  const ignoreProof = (issue) => {
    proof.dismiss(issue.id);
    setProofCard(null);
  };

  const handleContent = (value) => onChange({ ...draft, content: value, content_json: null });

  const handleDoc = (markdown, json) =>
    onChange({ ...draft, content: markdown, content_json: json, content_format: "doc" });

  const editor = () => editorRef.current;
  const runEditor = (command, arg) => editor()?.[command]?.(arg);

  const runCommand = (command, arg) => {
    switch (command) {
      case "undo":
        runEditor("undo");
        break;
      case "redo":
        runEditor("redo");
        break;
      case "open":
        setOpenFileOpen(true);
        break;
      case "number":
        runEditor("ol");
        break;
      case "find":
        setFindOpen((open) => !open);
        break;
      case "link":
        setInsertMode("link");
        break;
      case "image":
        setInsertMode("image");
        break;
      case "media":
        setMediaOpen(true);
        break;
      case "template":
        updatePrefs({ template: arg });
        break;
      case "templates":
        setTemplatesOpen(true);
        break;
      case "divider":
        runEditor("hr");
        break;
      case "clear":
        runEditor("clear");
        break;
      case "wrap":
        runEditor(WRAPS[arg] || "bold");
        break;
      case "prefix":
        runEditor("ul");
        break;
      case "color":
        if (!runEditor("color", arg)) toast("Select some text first, then pick a colour");
        break;
      case "highlight":
        if (!runEditor("highlight", arg)) toast("Select some text first, then pick a highlight");
        break;
      case "style":
        runEditor("block", STYLE_TAGS[arg] || "p");
        break;
      case "save":
        onSaveNow();
        break;
      case "download":
        downloadMarkdown(draft.title, draft.content);
        break;
      case "print":
        // The studio chrome carries print:hidden, so the browser's own print
        // dialog turns the open document into the PDF.
        window.print();
        break;
      case "preview":
        setPreview((value) => !value);
        break;
      case "prefs":
        updatePrefs(arg);
        break;
      case "zoom":
        updatePrefs({ zoom: arg });
        break;
      // Highlighted words take the new type; with nothing highlighted the whole
      // page does.
      case "font":
        if (!runEditor("fontFamily", fontStack(arg))) updatePrefs({ font: arg });
        break;
      case "size":
        if (!runEditor("fontSize", arg)) updatePrefs({ size: arg });
        break;
      case "mediaMove":
        runEditor("mediaMove", arg);
        break;
      case "mediaWidth":
        runEditor("mediaWidth", arg);
        break;
      case "mediaTable":
        runEditor("mediaTable", arg);
        break;
      case "mediaDelete":
        runEditor("mediaDelete");
        break;
      case "shapes":
        setShapesOpen(true);
        break;
      case "shape":
        runEditor("insertShape", arg);
        break;
      case "shapeUpdate":
        runEditor("shapeUpdate", arg);
        break;
      case "shapeMove":
        runEditor("shapeMove", arg);
        break;
      case "shapeDuplicate":
        runEditor("shapeDuplicate");
        break;
      case "shapeDelete":
        runEditor("shapeDelete");
        break;
      case "alignSelection":
        runEditor("alignSelection", arg);
        break;
      case "ai":
        setAiTab(arg);
        setAiOpen(true);
        break;
      case "paint":
        setPaint(true);
        runEditor("paint");
        break;
      case "wordcount":
        toast(`${words.toLocaleString("en-US")} words · ${readingMinutes(words)} min read`);
        break;
      case "selectAll":
        runEditor("selectAll");
        break;
      case "pagesetup":
        setSetupOpen(true);
        break;
      case "focus":
        updatePrefs({ focus: !prefs.focus });
        break;
      case "palette":
        setPalette(true);
        break;
      // Clipboard: the browser's own clipboard, so copy and paste behave the way
      // they do everywhere else.
      case "paste":
        navigator.clipboard
          ?.readText()
          .then((text) => (text ? runEditor("insertText", text) : toast("Your clipboard is empty")))
          .catch(() => toast("Your browser blocked the clipboard"));
        break;
      case "copy":
      case "cut": {
        const text = String(editorState.selectionText || "");
        if (!text) {
          toast("Select some text first");
          break;
        }
        navigator.clipboard
          ?.writeText(text)
          .then(() => {
            if (command === "cut") runEditor("replaceSelection", "");
            toast(command === "cut" ? "Cut to the clipboard" : "Copied to the clipboard");
          })
          .catch(() => toast("Your browser blocked the clipboard"));
        break;
      }
      case "underline":
        runEditor("underline");
        break;
      case "superscript":
        runEditor("superscript");
        break;
      case "subscript":
        runEditor("subscript");
        break;
      case "case":
        if (!runEditor("changeCase")) toast("Select some text first, then change its case");
        break;
      case "sort":
        if (!runEditor("sort")) toast("Select the lines you want to sort");
        break;
      case "indent":
        runEditor("indent", arg);
        break;
      case "align":
        runEditor("alignSelection", arg);
        break;
      case "lineSpacing":
        updatePrefs({ lineHeight: arg });
        break;
      case "marks":
        updatePrefs({ showMarks: !prefs.showMarks });
        break;
      case "insertText":
        runEditor("insertText", arg);
        break;
      case "blankPage":
      case "sectionBreak":
        runEditor("insert", "<hr>");
        toast("A page break was added — the page ends here");
        break;
      case "lineBreak":
        runEditor("hardBreak");
        break;
      case "table":
        editor()?.insertTable(arg?.rows || 3, arg?.cols || 3, "grid");
        break;
      case "table-custom":
        setTableOpen(true);
        break;
      case "table-draw":
        editor()?.insertTable(2, 2, "grid");
        toast("A table is on the page — add rows and columns from the table bar");
        break;
      case "table-erase":
        runEditor("mediaDelete");
        break;
      case "table-convert": {
        const selected = String(editorState.selectionText || "");
        const rows = selected.split("\n").map((line) => line.split(/[,\t]/).map((cell) => cell.trim()));
        if (!selected.trim() || !rows[0]?.length) {
          toast("Select the text you want to turn into a table");
          break;
        }
        const html = `<table data-style="grid"><tbody>${rows
          .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`)
          .join("")}</tbody></table><p><br></p>`;
        runEditor("insert", html);
        break;
      }
      case "table-spreadsheet":
        editor()?.insertTable(4, 4, "header");
        break;
      case "chart":
        setChartKind(arg || "column");
        break;
      case "insertIcon":
        editor()?.insertImage(arg.url, `${arg.name} icon`);
        break;
      case "docTemplates":
        setDocTemplatesOpen(true);
        break;
      case "smartart":
        editor()?.insertImage(diagramImage(arg), `${arg} diagram`);
        break;
      case "comment":
        toast("Comments aren't part of the editor yet — ReflectIQ can leave notes in the document");
        break;
      case "headerFooter":
        setSetupOpen(true);
        toast(arg === "footer" ? "Set the footer in Page setup" : "Set the header in Page setup");
        break;
      case "pageNumber":
        updatePrefs({ pageNumbers: Boolean(arg) });
        break;
      case "textbox":
        runEditor("insert", '<blockquote data-box="true">Text box — type your note here.</blockquote>');
        break;
      case "textart":
        runEditor("insert", `<h2 data-textart="${arg}">Text Art</h2>`);
        break;
      case "dropcap":
        runEditor(
          "insert",
          '<p><span data-dropcap="true">T</span>his paragraph starts with a drop cap. Replace these words with your own.</p>'
        );
        break;
      case "datetime":
        runEditor("insertText", new Date().toLocaleString("en-US", { dateStyle: "long", timeStyle: "short" }));
        break;
      case "textFromFile":
        setOpenFileOpen(true);
        break;
      case "field": {
        const values = {
          date: new Date().toLocaleDateString("en-US", { dateStyle: "long" }),
          page: "1",
          file: draft.title || "Untitled",
          author: "ReflectIQ",
        };
        runEditor("insertText", values[arg] || "");
        break;
      }
      case "contentControl": {
        const controls = {
          text: '<span data-field="text">Click and type here</span>',
          check: "☐ ",
          date: new Date().toLocaleDateString("en-US"),
          list: "Choose an option ▾",
        };
        runEditor("insert", controls[arg] || "");
        break;
      }
      case "symbols":
        toast("Pick a symbol from the Symbol gallery in the Insert tab");
        break;
      case "toc":
        runEditor(
          "insert",
          `<h2>Contents</h2><ul>${headings.map((heading) => `<li>${heading.text}</li>`).join("")}</ul><p><br></p>`
        );
        break;
      case "footnote":
        runEditor("insert", "<p>1. Footnote text — replace this with your note.</p>");
        break;
      case "endnote":
        runEditor("insert", "<p>Endnote: add your note here.</p>");
        break;
      case "citation":
        runEditor("insertText", "(Author, Year)");
        break;
      case "bibliography":
        runEditor("insert", "<h2>Bibliography</h2><p>Author, A. (Year). <em>Title</em>. Publisher.</p>");
        break;
      case "caption":
        runEditor("insert", '<p data-caption="true">Figure 1 — Caption</p>');
        break;
      case "crossref":
        runEditor("insertText", "See page 1");
        break;
      case "index":
        toast("An index needs marked entries — nothing is marked yet");
        break;
      case "draw":
        toast("Freehand drawing isn't part of this editor yet — shapes and lines are");
        break;
      case "strokeWidth":
        runEditor("shapeUpdate", { strokeWidth: arg });
        break;
      case "protect":
        updatePrefs({ protected: !prefs.protected });
        toast(prefs.protected ? "The document can be edited again" : "The document is now read-only");
        break;
      case "encrypt":
        toast("Documents are stored privately; a password isn't needed");
        break;
      case "sign":
        toast("Open Fill & Sign from the workspace to sign a PDF");
        break;
      case "final":
        toast("Marked as final");
        break;
      case "share":
        navigator.clipboard
          ?.writeText(window.location.href)
          .then(() => toast("Link copied — anyone with access can open this document"))
          .catch(() => toast("Copy the address from your browser to share this document"));
        break;
      case "trackChanges":
        updatePrefs({ trackChanges: !prefs.trackChanges });
        toast(prefs.trackChanges ? "Change tracking is off" : "Change tracking is on");
        break;
      case "versions":
        toast("Open Versions next to Share to see earlier saves");
        break;
      case "translate":
        setAiTab("rewrite");
        setAiOpen(true);
        toast(`Ask ReflectIQ to translate this document into ${arg || "another language"}`);
        break;
      case "fixFormat":
        toast("ReflectIQ can restyle a passage — open AI Chat and ask for it");
        break;
      case "aiResults":
        setAiOpen(true);
        break;
      case "proofread":
        proof.toggle();
        break;
      case "proofFixAll":
        if (!proof.issues.length) toast("There is nothing to fix right now");
        else proof.issues.forEach((issue) => runEditor("proofFix", issue));
        break;
      case "wrapMode":
        toast("Text wrapping applies to pictures once they sit beside text");
        break;
      case "group":
      case "mergeShapes":
        toast("Grouping is available for shapes in the design studio");
        break;
      case "textDirection":
        toast("Text direction isn't available in this editor yet");
        break;
      case "plugins":
        toast("The plugins in this workspace are already in the AI Tools tab");
        break;
      default:
        break;
    }
  };

  // ReflectIQ reads the open chapter and, once the author approves, types what
  // it wrote at the caret as real formatted text.
  // ReflectIQ's styling, applied only after the author approves it: the same
  // commands the toolbar runs, on whatever the caret or the highlight covers.
  const applyFormat = (actions) => {
    const steps = {
      bold: () => runEditor("wrap", "**"),
      italic: () => runEditor("wrap", "*"),
      strike: () => runEditor("wrap", "~~"),
      code: () => runEditor("wrap", "`"),
      h1: () => runEditor("block", "h1"),
      h2: () => runEditor("block", "h2"),
      h3: () => runEditor("block", "h3"),
      paragraph: () => runEditor("block", "p"),
      quote: () => runEditor("block", "blockquote"),
      bullets: () => runEditor("ul"),
      numbers: () => runEditor("ol"),
      "align-left": () => runEditor("alignSelection", "left"),
      "align-center": () => runEditor("alignSelection", "center"),
      "align-right": () => runEditor("alignSelection", "right"),
      "align-justify": () => runEditor("alignSelection", "justify"),
      font: (value) => runCommand("font", value),
      size: (value) => runCommand("size", Number(value)),
      color: (value) => runCommand("color", value),
      highlight: (value) => runCommand("highlight", value),
      clear: () => runEditor("clear"),
    };
    actions.forEach(({ command, value }) => steps[command]?.(value));
  };

  useReflectIQStudio({
    studio: "docx",
    label: "this document",
    insertLabel: hasSelection ? "Replace the selection" : "Insert at the caret",
    getContext: () =>
      `${hasSelection ? `The author has selected this passage:\n${selection}\n\n` : ""}Document "${draft.title || "Untitled"}", ${words} words.\n\n${String(draft.content || "").slice(0, 6000)}`,
    // With words highlighted, what ReflectIQ writes replaces them; with none, it
    // is added at the caret.
    onInsert: (text) => runEditor(hasSelection ? "replaceSelection" : "insert", mdToHtml(text)),
    onCommand: applyFormat,
  });

  const commands = [
    { label: "Save now", hint: "Ctrl+S", run: () => runCommand("save") },
    { label: "Find and replace", hint: "Ctrl+F", run: () => runCommand("find") },
    { label: "Undo", run: () => runCommand("undo") },
    { label: "Redo", run: () => runCommand("redo") },
    { label: "Insert link", run: () => runCommand("link") },
    { label: "Insert image", run: () => runCommand("image") },
    { label: "Insert table", run: () => runCommand("table") },
    { label: "Insert a shape or line", run: () => runCommand("shapes") },
    { label: "Page templates", run: () => runCommand("templates") },
    { label: "Document templates", run: () => runCommand("docTemplates") },
    { label: "Insert chart", run: () => runCommand("chart", "column") },
    { label: "Chapter media", run: () => runCommand("media") },
    { label: "Toggle preview", run: () => runCommand("preview") },
    { label: "Word count", run: () => runCommand("wordcount") },
    { label: "Download Markdown", run: () => runCommand("download") },
    { label: "Print view", run: () => runCommand("print") },
    { label: "Page setup", run: () => runCommand("pagesetup") },
    { label: "Focus mode", run: () => runCommand("focus") },
    { label: "Writing tools", run: () => runCommand("ai", "check") },
  ];

  const handleShortcut = (key) => {
    if (key === "k") setInsertMode("link");
    else if (key === "o") setOpenFileOpen(true);
    else if (key === "f") setFindOpen(true);
    else if (key === "s") onSaveNow();
  };

  return (
    <div className="flex h-full min-h-0 flex-col rounded-[20px] border border-line bg-surface shadow-soft">
      {prefs.focus && (
        <div className="flex items-center justify-between border-b border-line px-3 py-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Focus mode</span>
          <button
            type="button"
            onClick={() => runCommand("focus")}
            className="rounded-md px-2 py-1 text-[11px] font-semibold text-brand-violet transition-colors hover:bg-brand-violet/10"
          >
            Exit focus
          </button>
        </div>
      )}

      <div className={cn("z-20 shrink-0 rounded-t-[19px] bg-surface", prefs.focus && "hidden")}>
        <DocsRibbon
          title={draft.title}
          status={status}
          prefs={prefs}
          marks={editorState}
          onCommand={runCommand}
          canUndo={Boolean(editorState.canUndo)}
          canRedo={Boolean(editorState.canRedo)}
          paint={paint}
          preview={preview}
          tools={
            <>
              <ProofreadButton
                enabled={proof.enabled}
                onToggle={proof.toggle}
                count={proof.issues.length}
                checking={proof.checking}
                onOpen={() => setProofOpen(true)}
              />
              <VersionHistory chapterId={chapterId} onRestore={onRestoreVersion} />
            </>
          }
        />

        {editorState.shape && <ShapeInspector shape={editorState.shape} onCommand={runCommand} />}

        {editorState.media && <SelectionBar media={editorState.media} onCommand={runCommand} />}
      </div>

      <WritingTools
        title={draft.title}
        text={hasSelection ? selection : draft.content}
        onUseText={(next) =>
          hasSelection ? runEditor("replaceSelection", mdToHtml(next)) : handleContent(next)
        }
        scopeLabel={hasSelection ? "Working on your selection only — the rest of the page stays as it is." : null}
        open={aiOpen}
        onOpenChange={setAiOpen}
        tab={aiTab}
        onTabChange={setAiTab}
        hideTrigger
      />

      {findOpen && (
        <FindReplace
          content={draft.content}
          onFind={(query, options) => editor()?.findNext(query, options)}
          onReplace={(query, replacement, options) => editor()?.replaceOne(query, replacement, options)}
          onReplaceAll={(query, replacement, options) => editor()?.replaceAll(query, replacement, options)}
          onClose={() => setFindOpen(false)}
        />
      )}

      <div className="flex min-h-0 flex-1">
        {prefs.outline && !prefs.focus && (
          <DocsOutline
            bookId={book.id}
            chapters={chapters || []}
            activeChapterId={activeChapterId}
            onSelectChapter={onSelectChapter}
            onAddChapter={onAddChapter}
            onDuplicateChapter={onDuplicateChapter}
            onRenameChapter={onRenameChapter}
            onEmojiChapter={onEmojiChapter}
            onDeleteChapter={onDeleteChapter}
            onReorderChapters={onReorderChapters}
            onHideOutline={() => updatePrefs({ outline: false })}
            headings={headings}
            onJump={(heading) => editor()?.jumpToHeading(heading?.text)}
          />
        )}
        <DocsPage
          title={draft.title}
          content={draft.content}
          initialDoc={initialDoc}
          onDocChange={handleDoc}
          prefs={prefs}
          preview={preview}
          placeholder="Start writing here. Select text and press the bold button — it will look bold, not like code."
          commandRef={editorRef}
          onStateChange={setEditorState}
          onPaintDone={() => setPaint(false)}
          paintArmed={paint}
          onShortcut={handleShortcut}
          onEditChrome={(patch) => updatePrefs(patch)}
          onPages={setPages}
          issues={proof.issues}
          onPickIssue={(issue, event) =>
            setProofCard((current) =>
              current?.issue === issue
                ? null
                : { issue, x: event?.clientX || 0, y: event?.clientY || 0 }
            )
          }
        />
      </div>

      <DocsStatusBar
        pages={pages}
        words={words}
        status={status}
        zoom={prefs.zoom || 100}
        prefs={prefs}
        onCommand={runCommand}
      />

      <OpenDialog
        open={openFileOpen}
        onClose={() => setOpenFileOpen(false)}
        bookId={book.id}
        onImportFile={onImportFile}
      />

      <InsertDialog
        mode={insertMode}
        onClose={() => setInsertMode(null)}
        onInsert={(markdown) => runEditor("insert", mdToHtml(markdown))}
      />

      <TablePicker
        open={tableOpen}
        onClose={() => setTableOpen(false)}
        onInsert={(html) => runEditor("insert", html)}
      />

      <ShapePicker
        open={shapesOpen}
        onClose={() => setShapesOpen(false)}
        onPick={(kind) => {
          runEditor("insertShape", kind);
          setShapesOpen(false);
        }}
      />

      <ChartDialog
        open={Boolean(chartKind)}
        kind={chartKind}
        onClose={() => setChartKind(null)}
        onInsert={(url, alt) => editor()?.insertImage(url, alt)}
      />

      <DocTemplates
        open={docTemplatesOpen}
        onClose={() => setDocTemplatesOpen(false)}
        onInsert={(html) => runEditor("insert", html)}
      />

      <PageTemplates
        open={templatesOpen}
        onClose={() => setTemplatesOpen(false)}
        value={prefs.template}
        onSelect={(template) => updatePrefs({ template })}
      />

      <CommandPalette
        open={palette}
        onOpenChange={setPalette}
        commands={commands}
        placeholder="Search document commands and files…"
      />

      <PageSetup open={setupOpen} onClose={() => setSetupOpen(false)} prefs={prefs} onUpdate={updatePrefs} />

      <ProofPanel
        open={proofOpen}
        onClose={() => setProofOpen(false)}
        mode="docx"
        issues={proof.issues}
        checking={proof.checking}
        error={proof.error}
        onFix={fixProof}
        onIgnore={ignoreProof}
        onJump={(issue) => runEditor("proofJump", issue)}
      />

      <ProofCard card={proofCard} onFix={fixProof} onIgnore={ignoreProof} onClose={() => setProofCard(null)} />

      <Sheet open={mediaOpen} onOpenChange={setMediaOpen}>
        <SheetContent side="right" className="w-full max-w-md overflow-y-auto border-line bg-canvas p-3">
          <SheetHeader className="px-1 pb-2">
            <SheetTitle className="text-sm font-semibold text-ink">Chapter media</SheetTitle>
          </SheetHeader>
          {media}
        </SheetContent>
      </Sheet>
    </div>
  );
}