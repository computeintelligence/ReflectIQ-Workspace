import { useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import WritingTools from "@/components/composer/WritingTools";
import VersionHistory from "@/components/composer/VersionHistory";
import FindReplace from "@/components/composer/FindReplace";
import InsertDialog from "@/components/composer/InsertDialog";
import DocsMenuBar from "@/components/composer/docs/DocsMenuBar";
import CommandPalette, { useCommandShortcut } from "@/components/studio/CommandPalette";
import PageSetup from "@/components/composer/docs/PageSetup";
import DocsToolbar from "@/components/composer/docs/DocsToolbar";
import DocsOutline from "@/components/composer/docs/DocsOutline";
import DocsPage from "@/components/composer/docs/DocsPage";
import OpenDialog from "@/components/composer/docs/OpenDialog";
import PageTemplates from "@/components/composer/docs/PageTemplates";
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

function SaveState({ status }) {
  const label = status === "saving" ? "Saving…" : status === "error" ? "Couldn't save — keep this tab open" : "Saved";
  return (
    <span
      className={cn(
        "text-[11px] font-medium",
        status === "error" ? "text-destructive" : "text-ink-muted"
      )}
    >
      {label}
    </span>
  );
}

// The document editor: menu bar, toolbar, outline and a page you type on.
// The page edits real formatted text and hands Markdown back to the chapter,
// which is what the book, the print view and the EPUB are built from.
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
  const navigate = useNavigate();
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
  const [palette, setPalette] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [shapesOpen, setShapesOpen] = useState(false);
  const [proofOpen, setProofOpen] = useState(false);
  const [proofCard, setProofCard] = useState(null);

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
      case "table":
        setTableOpen(true);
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
        navigate({ to: "/print/$bookId", params: { bookId: book.id } });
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
        <DocsMenuBar
          onCommand={runCommand}
          prefs={prefs}
          preview={preview}
          bookId={book.id}
          chapters={chapters}
          activeChapterId={activeChapterId}
          onSelectChapter={onSelectChapter}
          onAddChapter={onAddChapter}
          onDeleteChapter={onDeleteChapter}
          onMoveChapter={onMoveChapter}
          onOpen={() => setOpenFileOpen(true)}
        />

        <DocsToolbar
          prefs={prefs}
          onCommand={runCommand}
          canUndo={Boolean(editorState.canUndo)}
          canRedo={Boolean(editorState.canRedo)}
          styleId={editorState.style || "normal"}
          marks={editorState}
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
              <button
                type="button"
                onClick={() => runCommand("pagesetup")}
                className="flex h-8 items-center rounded-lg px-2 text-[11px] font-semibold text-ink-muted transition-colors hover:bg-muted hover:text-ink"
              >
                Layout
              </button>
              <button
                type="button"
                onClick={() => runCommand("focus")}
                className="flex h-8 items-center rounded-lg px-2 text-[11px] font-semibold text-ink-muted transition-colors hover:bg-muted hover:text-ink"
              >
                Focus
              </button>
              <button
                type="button"
                onClick={() => setPalette(true)}
                aria-label="Search document commands"
                className="flex h-8 items-center rounded-lg px-2 text-[11px] font-semibold text-ink-muted transition-colors hover:bg-muted hover:text-ink"
              >
                Search · ⌘K
              </button>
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

      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line px-3 py-1.5">
        <span className="text-[11px] text-ink-muted">
          {words.toLocaleString("en-US")} words · {readingMinutes(words)} min read
        </span>
        <SaveState status={status} />
      </div>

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