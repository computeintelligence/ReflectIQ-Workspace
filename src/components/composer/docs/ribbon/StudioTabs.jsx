import { useState } from "react";
import {
  BookMarked,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  Download,
  Eraser,
  Eye,
  FileCheck2,
  FileDiff,
  FileSignature,
  FileText,
  FileType2,
  Folder,
  Globe,
  Highlighter,
  Image as ImageIcon,
  Languages,
  Link2,
  List,
  Loader2,
  Lock,
  Maximize,
  MessageSquarePlus,
  MessagesSquare,
  Moon,
  MousePointer2,
  PanelLeft,
  Pencil,
  PenTool,
  Printer,
  Quote,
  Ruler,
  Save,
  ScanText,
  Search,
  Shapes,
  Sparkles,
  SpellCheck,
  Wand2,
  Workflow,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { LANGUAGES } from "@/components/slides/studio/presets";
import { cn } from "@/lib/utils";
import { RibbonButton, RibbonGroup, RibbonMenu, menuItem as item } from "./RibbonParts";

const PEN_COLOURS = ["#1f2430", "#6b7280", "#d92d20", "#f79009", "#ffe600", "#2e8b3d", "#12b5cb", "#2b66d4", "#7a3ff2", "#e5358f"];
const PENS = [["pen", "Pen", PenTool, [2, 4, 7, 11]], ["pencil", "Pencil", Pencil, [2, 3, 5, 8]], ["marker", "Highlighter", Highlighter, [14, 22, 32]]];

export function DrawTab({ onCommand, pens, tool }) {
  return (
    <>
      <RibbonGroup label="Tools">
        <RibbonButton icon={MousePointer2} label="Select" active={!tool} onClick={() => onCommand("pen", null)} />
        {PENS.map(([id, label, icon, widths]) => (
          <div key={id} className="flex flex-col items-center">
            <RibbonButton icon={icon} label={label} active={tool === id} onClick={() => onCommand("pen", tool === id ? null : { tool: id })} />
            <RibbonMenu variant="icon" icon={ChevronDown} label={`${label} colour and width`} className="h-4 w-10 gap-0.5" align="center">
              <div className="w-[196px] p-2">
                <div className="grid grid-cols-5 gap-1.5">
                  {PEN_COLOURS.map((color) => <DropdownMenuItem key={color} aria-label={`Ink ${color}`} onSelect={() => onCommand("pen", { tool: id, color })} className={cn("h-6 cursor-pointer rounded border border-black/20 p-0", pens[id].color === color && "ring-2 ring-[#2F5FB8] ring-offset-1")} style={{ background: color }} />)}
                </div>
                <div className="mt-2">
                  {widths.map((width) => <DropdownMenuItem key={width} aria-label={`Width ${width}`} onSelect={() => onCommand("pen", { tool: id, width })} className={cn("px-2 py-1.5", pens[id].width === width && "bg-[#EAF0FB]")}><span className="block w-24 rounded-full bg-[#333]" style={{ height: Math.min(14, width) }} /></DropdownMenuItem>)}
                </div>
              </div>
            </RibbonMenu>
            <span aria-hidden="true" className="mt-0.5 h-1 w-6 rounded-sm" style={{ background: pens[id].color }} />
          </div>
        ))}
        <RibbonButton icon={Eraser} label="Eraser" active={tool === "eraser"} onClick={() => onCommand("pen", tool === "eraser" ? null : { tool: "eraser" })} />
      </RibbonGroup>
      <RibbonGroup label="Insert">
        <RibbonButton icon={Shapes} label="Insert Shape" onClick={() => onCommand("shapes")} />
      </RibbonGroup>
      <p className="max-w-[210px] self-center px-3 text-[11px] leading-snug text-[#6B6B6B]">Picking up a pen adds a drawing area to the page. Click an existing drawing to carry on with it.</p>
    </>
  );
}

// The list is read when the menu opens, so it always shows today's headings.
function CrossReferences({ editor, onCommand }) {
  const [targets] = useState(() => editor()?.targets() || []);
  if (!targets.length) return <p className="w-[220px] p-3 text-[12px] text-[#6B6B6B]">Add a heading or a caption first, then point to it from here.</p>;
  return <div className="max-h-[50vh] w-[260px] overflow-y-auto py-1">{targets.map((text) => item(text, () => onCommand("crossref", text)))}</div>;
}

export function ReferencesTab({ onCommand, editor }) {
  return (
    <>
      <RibbonGroup label="Table of Contents">
        <RibbonButton icon={BookOpen} label="Table of Contents" onClick={() => onCommand("toc")} />
      </RibbonGroup>
      <RibbonGroup label="Footnotes">
        <RibbonButton icon={Quote} label="Insert Footnote" onClick={() => onCommand("footnote")} />
        <RibbonButton icon={List} label="Renumber Notes" onClick={() => onCommand("updateNotes")} />
      </RibbonGroup>
      <RibbonGroup label="Citations">
        <RibbonButton icon={BookMarked} label="Insert Citation" onClick={() => onCommand("citation")} />
      </RibbonGroup>
      <RibbonGroup label="Captions">
        <RibbonMenu icon={ScanText} label="Insert Caption">
          {["Figure", "Table", "Chart"].map((kind) => item(kind, () => onCommand("caption", kind)))}
        </RibbonMenu>
        <RibbonMenu icon={Link2} label="Cross-reference">
          <CrossReferences editor={editor} onCommand={onCommand} />
        </RibbonMenu>
      </RibbonGroup>
    </>
  );
}

export function CollaborationTab({ onCommand, prefs, marks, panel }) {
  const open = (marks.comments || []).filter((comment) => !comment.thread.done).length;
  return (
    <>
      <RibbonGroup label="Comments">
        <RibbonButton icon={MessageSquarePlus} label="New Comment" onClick={() => onCommand("comment")} />
        <RibbonButton icon={MessagesSquare} label={open ? `Comments (${open})` : "Comments"} active={panel === "comments"} onClick={() => onCommand("panel", "comments")} />
      </RibbonGroup>
      <RibbonGroup label="Tracking">
        <RibbonButton icon={FileDiff} label="Track Changes" active={prefs.trackChanges} onClick={() => onCommand("trackChanges")} />
        <RibbonMenu icon={Check} label="Accept">
          {item("Accept selected changes", () => onCommand("settle", { accept: true }))}
          {item("Accept all changes", () => onCommand("settle", { accept: true, all: true }))}
        </RibbonMenu>
        <RibbonMenu icon={X} label="Reject">
          {item("Reject selected changes", () => onCommand("settle", { accept: false }))}
          {item("Reject all changes", () => onCommand("settle", { accept: false, all: true }))}
        </RibbonMenu>
      </RibbonGroup>
      <RibbonGroup label="Share">
        <RibbonButton icon={Globe} label="Copy Link" onClick={() => onCommand("share")} />
      </RibbonGroup>
    </>
  );
}

export function ProtectionTab({ onCommand, prefs }) {
  return (
    <>
      <RibbonGroup label="Protect">
        <RibbonButton icon={Lock} label={prefs.protected ? "Unprotect" : "Protect Document"} active={prefs.protected} onClick={() => onCommand("protect")} />
      </RibbonGroup>
      <RibbonGroup label="Sign">
        <RibbonButton icon={FileSignature} label="Signature Line" onClick={() => onCommand("signature")} />
      </RibbonGroup>
    </>
  );
}

export function ViewTab({ onCommand, prefs, preview }) {
  return (
    <>
      <RibbonGroup label="Views">
        <RibbonButton icon={PanelLeft} label="Pages" active={prefs.pageView === "pages"} onClick={() => onCommand("prefs", { pageView: "pages" })} />
        <RibbonButton icon={Maximize} label="Pageless" active={prefs.pageView === "pageless"} onClick={() => onCommand("prefs", { pageView: "pageless" })} />
        <RibbonButton icon={Eye} label="Preview" active={preview} onClick={() => onCommand("preview")} />
      </RibbonGroup>
      <RibbonGroup label="Show">
        <RibbonButton icon={Ruler} label="Ruler" active={prefs.ruler} onClick={() => onCommand("prefs", { ruler: !prefs.ruler })} />
        <RibbonButton icon={PanelLeft} label="Outline" active={prefs.outline} onClick={() => onCommand("prefs", { outline: !prefs.outline })} />
        <RibbonButton icon={Moon} label="Focus" active={prefs.focus} onClick={() => onCommand("focus")} />
      </RibbonGroup>
      <RibbonGroup label="Zoom">
        <RibbonButton icon={ZoomIn} label="Zoom In" onClick={() => onCommand("zoom", Math.min(200, (prefs.zoom || 100) + 10))} />
        <RibbonButton icon={ZoomOut} label="Zoom Out" onClick={() => onCommand("zoom", Math.max(50, (prefs.zoom || 100) - 10))} />
        <RibbonButton icon={Search} label="100%" onClick={() => onCommand("zoom", 100)} />
      </RibbonGroup>
    </>
  );
}

export function PluginsTab({ onCommand, panel }) {
  return (
    <RibbonGroup label="Plugins">
      <RibbonButton icon={ImageIcon} label="Photo Editor" active={panel === "photo"} onClick={() => onCommand("panel", "photo")} />
      <RibbonButton icon={Quote} label="Typograf" title="Tidy quotes, dashes and spacing" onClick={() => onCommand("typograf")} />
      <RibbonButton icon={SpellCheck} label="LanguageTool" active={panel === "grammar"} onClick={() => onCommand("panel", "grammar")} />
      <RibbonButton icon={BookOpen} label="Thesaurus" active={panel === "thesaurus"} onClick={() => onCommand("panel", "thesaurus")} />
    </RibbonGroup>
  );
}

const ACTIONS = ["Make this more concise", "Expand this with more detail", "Use a more formal tone", "Use a friendlier tone", "Make this more persuasive", "Fix spelling and grammar", "Explain this for a beginner"];

export function AiToolsTab({ onCommand, busy, marks }) {
  const [request, setRequest] = useState("");
  const off = Boolean(busy);
  return (
    <>
      <RibbonGroup label={marks.selected ? "On the selected paragraphs" : "On the whole document"}>
        <RibbonMenu icon={Wand2} label="Quick AI Action" disabled={off} panelClassName="w-[270px] py-1">
          {ACTIONS.map((text) => item(text, () => onCommand("aiAction", text)))}
          <form className="flex gap-1 border-t border-[#E4E4E4] p-2" onSubmit={(event) => { event.preventDefault(); if (request.trim()) onCommand("aiAction", request.trim()); }}>
            <input aria-label="Your own instruction" value={request} maxLength={1000} placeholder="Or say what to do" onChange={(event) => setRequest(event.target.value)} onKeyDown={(event) => event.stopPropagation()} className="h-7 min-w-0 flex-1 rounded border border-[#D4D4D4] px-2 text-[12px] outline-none focus:border-[#2F5FB8]" />
            <button type="submit" className="h-7 rounded bg-[#2F5FB8] px-2.5 text-[12px] font-semibold text-white">Go</button>
          </form>
        </RibbonMenu>
        <RibbonButton icon={FileText} label="Summarise" disabled={off} onClick={() => onCommand("summary")} />
        <RibbonMenu icon={Languages} label="Translate" disabled={off} panelClassName="max-h-[50vh] overflow-y-auto py-1">
          {LANGUAGES.map(([id, name]) => item(name, () => onCommand("translate", name)))}
        </RibbonMenu>
        <RibbonButton icon={Workflow} label="Make SmartArt" disabled={off} onClick={() => onCommand("smartartAi")} />
      </RibbonGroup>
      <RibbonGroup label="Writing">
        <RibbonButton icon={Sparkles} label="Rewrite" disabled={off} onClick={() => onCommand("rewrite")} />
        <RibbonButton icon={FileCheck2} label="Review Document" onClick={() => onCommand("ai", "review")} />
        <RibbonMenu icon={SpellCheck} label="Grammar & Spelling">
          {item("Mark mistakes as I write", () => onCommand("proofread"))}
          {item("Fix all marked mistakes", () => onCommand("proofFixAll"))}
        </RibbonMenu>
      </RibbonGroup>
      {busy && <span role="status" className="flex shrink-0 items-center gap-2 self-center px-3 text-[12px] text-[#555]"><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />{busy}</span>}
    </>
  );
}

export function FileTab({ onCommand, title, status }) {
  return (
    <>
      <RibbonGroup label="File">
        <RibbonButton icon={Save} label="Save" onClick={() => onCommand("save")} />
        <RibbonButton icon={Folder} label="Open" onClick={() => onCommand("open")} />
        <RibbonMenu icon={Download} label="Download">
          {item("Word document (.docx)", () => onCommand("downloadDocx"))}
          {item("PDF, from the print window", () => onCommand("print"))}
          {item("Web page (.html)", () => onCommand("downloadHtml"))}
          {item("Markdown (.md)", () => onCommand("download"))}
        </RibbonMenu>
        <RibbonButton icon={Printer} label="Print" onClick={() => onCommand("print")} />
      </RibbonGroup>
      <RibbonGroup label="Document">
        <RibbonButton icon={FileType2} label="Page Setup" onClick={() => onCommand("pagesetup")} />
        <RibbonButton icon={Copy} label="Templates" onClick={() => onCommand("docTemplates")} />
        <RibbonButton icon={List} label="Word Count" onClick={() => onCommand("wordcount")} />
      </RibbonGroup>
      <RibbonGroup label="Info">
        <div className="flex max-w-[260px] flex-col justify-center px-2 pt-2 text-[11px] leading-snug text-[#6B6B6B]">
          <span className="truncate font-semibold text-[#333]">{title || "Untitled"}</span>
          <span>{status === "saving" ? "Saving…" : status === "error" ? "Not saved" : "All changes saved"}</span>
        </div>
      </RibbonGroup>
    </>
  );
}
