import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import WritingTools from "@/components/composer/WritingTools";
import VersionHistory from "@/components/composer/VersionHistory";
import FindReplace from "@/components/composer/FindReplace";
import InsertDialog from "@/components/composer/InsertDialog";
import DocsRibbon from "@/components/composer/docs/ribbon/DocsRibbon";
import DocsStatusBar from "@/components/composer/docs/DocsStatusBar";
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
import FigureBar from "@/components/composer/docs/FigureBar";
import CitationDialog from "@/components/composer/docs/CitationDialog";
import SidePanel from "@/components/composer/docs/panels/SidePanel";
import SmartArtPanel from "@/components/composer/docs/panels/SmartArtPanel";
import CommentsPanel from "@/components/composer/docs/panels/CommentsPanel";
import GrammarPanel from "@/components/composer/docs/panels/GrammarPanel";
import AnswerPanel from "@/components/composer/docs/panels/AnswerPanel";
import useDocAi from "@/components/composer/docs/useDocAi";
import { PhotoEditor, Thesaurus } from "@/components/slides/studio/PluginPanels";
import ShapeInspector from "@/components/composer/docs/ShapeInspector";
import ShapePicker from "@/components/composer/docs/ShapePicker";
import ProofreadButton from "@/components/proof/ProofreadButton";
import ProofPanel from "@/components/proof/ProofPanel";
import ProofCard from "@/components/proof/ProofCard";
import useDocsPrefs from "@/hooks/useDocsPrefs";
import useProofread from "@/hooks/useProofread";
import useReflectIQStudio from "@/hooks/useReflectIQStudio";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { backend } from "@/api/backend";
import { useAuth } from "@/lib/AuthContext";
import { downloadDocx, downloadHtml, printDocument } from "@/lib/export/document";
import { downloadMarkdown, fontStack, outlineOf } from "@/lib/docs-editor";
import { mdToHtml } from "@/lib/rich-text";
import { resolveDoc } from "@/lib/doc-model";
import { countWords, readingMinutes } from "@/lib/chapters";
import { cn } from "@/lib/utils";

const STYLE_TAGS = { normal: "p", quote: "blockquote", h1: "h1", h2: "h2", h3: "h3" };
const START_PENS = { pen: { color: "#1f2430", width: 4 }, pencil: { color: "#d92d20", width: 3 }, marker: { color: "#ffe600", width: 22 } };
// What still works while the page is protected or being previewed.
const READING = new Set(["find", "save", "download", "downloadDocx", "downloadHtml", "print", "preview", "prefs", "zoom", "wordcount", "focus", "palette", "copy", "share", "protect", "marks", "pagesetup", "selectAll", "panel", "summary", "ai", "open", "pen"]);
const escapeHtml = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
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
  const [panel, setPanel] = useState(null);
  const [point, setPoint] = useState(null);
  const [answer, setAnswer] = useState(null);
  const [chartEdit, setChartEdit] = useState(null);
  const [citing, setCiting] = useState(false);
  const [pens, setPens] = useState(START_PENS);
  const [tool, setTool] = useState(null);
  const { user } = useAuth();
  const author = user?.full_name?.trim() || user?.email || "You";

  useCommandShortcut(setPalette);

  const words = countWords(draft.content);
  // The words alone, without the saved data of figures and paragraph styles.
  const prose = useMemo(() => String(draft.content || "").replace(/<!--[\s\S]*?-->\n*/g, ""), [draft.content]);
  const headings = useMemo(() => outlineOf(draft.content), [draft.content]);

  // The proofreading bot reads this chapter while it is switched on, and marks
  // the words it would change without touching them.
  const proof = useProofread({ mode: "docx", title: draft.title, content: prose });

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
  const runEditor = (command, ...args) => editor()?.[command]?.(...args);

  const docAi = useDocAi({
    editor,
    title: draft.title,
    onAnswer: (next) => {
      setAnswer(next);
      setPanel("answer");
    },
  });

  const exportInput = () => ({ html: editor().html(), json: editor().json(), contents: editor().headings(), title: draft.title || "Untitled", prefs });

  const togglePanel = (name) => setPanel((now) => (now === name ? null : name));

  const fillSmartArt = async () => {
    const items = await docAi.run("smartart");
    const data = editorRef.current?.figure()?.data;
    if (items?.length && data) runEditor("figureUpdate", { data: { ...data, items } });
  };

  const runCommand = (command, arg) => {
    if ((prefs.protected || preview) && !READING.has(command)) {
      toast(preview ? "Close the preview to make changes" : "This document is protected. Turn protection off to make changes");
      return;
    }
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
        runEditor("setLook", ["title", "subtitle", "tight"].includes(arg) ? arg : null);
        break;
      case "save":
        onSaveNow();
        break;
      case "download":
        downloadMarkdown(draft.title, draft.content);
        break;
      case "print":
        printDocument(exportInput()).catch(() => toast.error("We couldn't prepare the document for printing."));
        break;
      case "downloadHtml":
        downloadHtml(exportInput());
        break;
      case "downloadDocx":
        toast.promise(downloadDocx(exportInput()), {
          loading: "Preparing the Word file…",
          success: (missing) => (missing ? `Downloaded, without ${missing} ${missing === 1 ? "picture" : "pictures"} whose website blocks copying` : "Word file downloaded"),
          error: "We couldn't create the Word file.",
        });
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
        editor()
          ?.paste()
          .then((done) => !done && toast("Your clipboard is empty"))
          .catch(() => toast("Your browser blocked the clipboard. Press Ctrl+V instead"));
        break;
      case "copy":
      case "cut":
        if (!editorState.selected && !editorState.figure && !editorState.shape) toast("Select something first");
        else if (!runEditor("clipboard", command)) toast("Your browser blocked the clipboard. Use the keyboard instead");
        break;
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
        if (!runEditor("changeCase", arg)) toast("Select some text first, then change its case");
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
        // Selected paragraphs take the spacing; with nothing selected the page does.
        if (!runEditor("lineHeight", arg)) updatePrefs({ lineHeight: arg });
        break;
      case "marks":
        updatePrefs({ showMarks: !prefs.showMarks });
        break;
      case "insertAnswer":
        runEditor("insert", arg);
        break;
      case "insertText":
        runEditor("insertText", arg);
        break;
      case "blankPage":
        runEditor("pageBreak");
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
      case "table-erase":
        if (editorState.media?.kind === "table") runEditor("mediaDelete");
        else toast("Click inside the table you want to delete");
        break;
      case "table-convert": {
        const selected = String(editorState.selectionText || "");
        const rows = selected.split("\n").map((line) => line.split(/[,\t]/).map((cell) => cell.trim()));
        if (!selected.trim() || !rows[0]?.length) {
          toast("Select the text you want to turn into a table");
          break;
        }
        const html = `<table data-style="grid"><tbody>${rows
          .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`)
          .join("")}</tbody></table><p><br></p>`;
        runEditor("replaceSelection", html);
        break;
      }
      case "tableTool":
        editor()?.table(arg.action, arg.value);
        break;
      case "imageUpdate":
        runEditor("imageUpdate", arg);
        break;
      case "chart":
        setChartKind(arg || "column");
        break;
      case "insertIcon":
        editor()?.insertImage(arg.url, arg.photo ? arg.name : `${arg.name} icon`);
        break;
      case "docTemplates":
        setDocTemplatesOpen(true);
        break;
      case "smartart":
        runEditor("insertSmartArt", arg);
        setPanel("smartart");
        break;
      case "smartartPanel":
        togglePanel("smartart");
        break;
      case "smartartAi":
        docAi.run("smartart").then((items) => {
          if (!items?.length) return;
          runEditor("insertSmartArt", "column-list");
          runEditor("figureUpdate", { data: { ...editor().figure().data, items } });
          setPanel("smartart");
        });
        break;
      case "chartEdit":
        setChartEdit(editorState.figure?.data || null);
        break;
      case "figureUpdate":
      case "figureMove":
      case "figureDuplicate":
      case "figureDelete":
        runEditor(command, arg);
        break;
      case "comment":
        setPanel("comments");
        break;
      case "panel":
        togglePanel(arg);
        break;
      case "headerFooter":
        setSetupOpen(true);
        break;
      case "pageNumber":
        updatePrefs({ pageNumbers: Boolean(arg) });
        break;
      case "look":
        runEditor("look", arg.id, arg.sample);
        break;
      case "dropcap":
        if (!runEditor("look", "dropcap")) toast("Click in the paragraph that should start with a drop cap");
        break;
      case "textDirection":
        runEditor("direction");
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
          file: draft.title || "Untitled",
          author,
        };
        runEditor("insertText", values[arg] || "");
        break;
      }
      case "checklist":
        runEditor("checklist");
        break;
      case "toc":
        if (!runEditor("toc")) toast("The contents list is already on the page and updates itself");
        break;
      case "footnote":
        if (!runEditor("footnote")) toast("Click in the text where the footnote number should go");
        break;
      case "updateNotes":
        runEditor("updateNotes");
        toast("Footnotes renumbered");
        break;
      case "citation":
        setCiting(true);
        break;
      case "caption":
        runEditor("caption", arg);
        break;
      case "crossref":
        runEditor("crossRef", arg);
        break;
      case "pen": {
        const next = arg ? { ...pens[arg.tool], ...arg } : null;
        if (next && next.tool !== "eraser") setPens((now) => ({ ...now, [next.tool]: { color: next.color, width: next.width } }));
        setTool(next?.tool || null);
        runEditor("pen", next);
        break;
      }
      case "strokeWidth":
        runEditor("shapeUpdate", { strokeWidth: arg });
        break;
      case "signature":
        runEditor("insert", "<p>______________________________</p><p data-look=\"caption\">Name, signature and date</p>");
        break;
      case "protect":
        updatePrefs({ protected: !prefs.protected });
        toast(prefs.protected ? "The document can be edited again" : "The document is now read-only");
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
      case "settle": {
        const count = runEditor("settle", arg.accept, arg.all);
        toast(count ? `${count} ${count === 1 ? "change" : "changes"} ${arg.accept ? "accepted" : "rejected"}` : "There are no tracked changes here");
        break;
      }
      case "summary":
        docAi.run("summary");
        break;
      case "translate":
        docAi.run("translate", `Translate into ${arg}`);
        break;
      case "rewrite":
        docAi.run("action", "Rewrite this to be clearer and better paced, fixing grammar and repetition, in the same voice and with the same meaning");
        break;
      case "aiAction":
        docAi.run("action", arg);
        break;
      case "typograf": {
        const count = runEditor("typograf");
        toast(count ? "Quotes, dashes and spacing tidied" : "The typography is already tidy");
        break;
      }
      case "proofread":
        proof.toggle();
        break;
      case "proofFixAll":
        if (!proof.issues.length) toast("There is nothing to fix right now");
        else proof.issues.forEach((issue) => runEditor("proofFix", issue));
        break;
      case "wrapMode":
        if (editorState.media?.kind === "image") runEditor("imageUpdate", { wrap: arg });
        else toast("Click a picture first, then choose how text wraps around it");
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
      bold: () => runEditor("bold"),
      italic: () => runEditor("italic"),
      strike: () => runEditor("strike"),
      code: () => runEditor("code"),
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
      `${hasSelection ? `The author has selected this passage:\n${selection}\n\n` : ""}Document "${draft.title || "Untitled"}", ${words} words.\n\n${prose.slice(0, 6000)}`,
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
    { label: "Insert SmartArt", run: () => runCommand("smartart", "block-list") },
    { label: "Table of contents", run: () => runCommand("toc") },
    { label: "Insert footnote", run: () => runCommand("footnote") },
    { label: "Insert page break", run: () => runCommand("blankPage") },
    { label: "Checklist", run: () => runCommand("checklist") },
    { label: "Comments", run: () => runCommand("comment") },
    { label: "Track changes", run: () => runCommand("trackChanges") },
    { label: "Download as Word", run: () => runCommand("downloadDocx") },
    { label: "Download as web page", run: () => runCommand("downloadHtml") },
    { label: "Summarise with AI", run: () => runCommand("summary") },
    { label: "Insert a shape or line", run: () => runCommand("shapes") },
    { label: "Page templates", run: () => runCommand("templates") },
    { label: "Document templates", run: () => runCommand("docTemplates") },
    { label: "Insert chart", run: () => runCommand("chart", "column") },
    { label: "Chapter media", run: () => runCommand("media") },
    { label: "Toggle preview", run: () => runCommand("preview") },
    { label: "Word count", run: () => runCommand("wordcount") },
    { label: "Download Markdown", run: () => runCommand("download") },
    { label: "Print or save as PDF", run: () => runCommand("print") },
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
          editor={editor}
          panel={panel}
          pens={pens}
          tool={tool}
          busy={docAi.busy}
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

        {editorState.figure && !preview && <FigureBar figure={editorState.figure} panelOpen={panel === "smartart"} onCommand={runCommand} />}

        {editorState.media && <SelectionBar media={editorState.media} onCommand={runCommand} />}
      </div>

      <WritingTools
        title={draft.title}
        text={hasSelection ? selection : prose}
        // On the whole document, fixes land on the page itself, so figures and
        // styling around the changed words stay as they are.
        onFixIssue={hasSelection ? undefined : (issue) => runEditor("proofFix", issue)}
        onRewrite={hasSelection ? undefined : () => runCommand("rewrite")}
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
          // With tools open beside the page, a smaller screen gives the outline's room to the page.
          <div className={cn("contents", panel && "max-2xl:hidden")}>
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
          </div>
        )}
        <DocsPage
          title={draft.title}
          content={draft.content}
          initialDoc={initialDoc}
          json={draft.content_json}
          fit={Boolean(panel)}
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
          onPoint={(index) => {
            setPoint({ index });
            setPanel("smartart");
          }}
        />
        {panel === "smartart" && editorState.figure?.kind === "smartart" && !preview && !prefs.protected && (
          <SidePanel title="SmartArt text" onClose={() => setPanel(null)}>
            <SmartArtPanel data={editorState.figure.data} point={point} busy={Boolean(docAi.busy)} onFill={fillSmartArt} onChange={(data) => runEditor("figureUpdate", { data })} />
          </SidePanel>
        )}
        {panel === "comments" && (
          <SidePanel title="Comments" onClose={() => setPanel(null)}>
            <CommentsPanel
              comments={editorState.comments || []}
              active={editorState.comment}
              draft={selection.slice(0, 40)}
              quote={hasSelection ? selection : ""}
              author={author}
              onAdd={(thread) => runEditor("addComment", thread)}
              onUpdate={(id, change) => runEditor("commentUpdate", id, change)}
              onJump={(id) => runEditor("commentJump", id)}
            />
          </SidePanel>
        )}
        {panel === "grammar" && <SidePanel title="LanguageTool" onClose={() => setPanel(null)}><GrammarPanel editor={editor} /></SidePanel>}
        {panel === "thesaurus" && (
          <SidePanel title="Thesaurus" onClose={() => setPanel(null)}>
            <Thesaurus place="page" ui={{ selectedText: () => selection, insertText: (word) => (hasSelection ? runCommand("insertText", word) : toast("Select the word to replace first")) }} />
          </SidePanel>
        )}
        {panel === "photo" && (
          <SidePanel title="Photo editor" onClose={() => setPanel(null)}>
            <PhotoEditor
              place="page"
              d={{
                one: editorState.media?.kind === "image" ? { id: "image", type: "image", url: editorState.media.src } : null,
                upload: async (file) => ({ uri: (await backend.integrations.Core.UploadPublicFile({ file })).file_url }),
                mapEls: (_ids, change) => runCommand("imageUpdate", { src: change().uri }),
              }}
            />
          </SidePanel>
        )}
        {panel === "answer" && answer && (
          <SidePanel title={answer.title} onClose={() => setPanel(null)}>
            <AnswerPanel text={answer.text} onInsert={() => runCommand("insertAnswer", mdToHtml(answer.text))} />
          </SidePanel>
        )}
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
        open={Boolean(chartKind || chartEdit)}
        kind={chartKind}
        initial={chartEdit}
        onClose={() => {
          setChartKind(null);
          setChartEdit(null);
        }}
        onInsert={(_url, _alt, chart) => (chartEdit ? runEditor("figureUpdate", { data: chart }) : runEditor("insertChart", chart))}
      />

      <CitationDialog open={citing} onClose={() => setCiting(false)} onInsert={(source) => runEditor("cite", source)} />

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