import {
  BadgeCheck,
  Baseline,
  BookOpen,
  Bot,
  Copy,
  Download,
  Eraser,
  Eye,
  FileCheck2,
  FileDiff,
  FileSignature,
  Folder,
  Globe,
  Highlighter,
  Languages,
  List,
  Lock,
  Maximize,
  MessageSquare,
  MessagesSquare,
  Moon,
  Paintbrush,
  Palette,
  PanelLeft,
  PenLine,
  PenTool,
  Printer,
  Puzzle,
  Quote,
  Ruler,
  Save,
  ScanText,
  ShieldCheck,
  Sparkles,
  SpellCheck,
  Star,
  Search,
  Users,
  Wand2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { RibbonButton, RibbonGroup, RibbonMenu, RibbonStack } from "./RibbonParts";

const item = (label, onSelect) => (
  <DropdownMenuItem
    key={label}
    onSelect={onSelect}
    className="rounded-none px-3 py-[5px] text-[12px] text-[#333] focus:bg-[#F0F0F0]"
  >
    {label}
  </DropdownMenuItem>
);

export function DrawTab({ onCommand, marks = {} }) {
  return (
    <>
      <RibbonGroup label="Tools">
        <RibbonButton icon={PenTool} label="Pen" onClick={() => onCommand("draw", "pen")} />
        <RibbonButton
          icon={Highlighter}
          label="Highlighter"
          active={marks.highlight === "#FFF3A3"}
          onClick={() => onCommand("highlight", "#FFF3A3")}
        />
        <RibbonButton icon={Eraser} label="Eraser" onClick={() => onCommand("clear")} />
        <RibbonButton icon={Palette} label="Ink to Shape" onClick={() => onCommand("draw", "shape")} />
      </RibbonGroup>
      <RibbonGroup label="Colour">
        <RibbonMenu icon={Baseline} label="Line Color">
          {["#1F1F1F", "#C0504D", "#3572B0", "#2E9E6B", "#E2A03F"].map((colour) =>
            item(colour, () => onCommand("color", colour))
          )}
        </RibbonMenu>
        <RibbonMenu icon={Paintbrush} label="Fill Color">
          {["#FFF3A3", "#C9F7D0", "#CFE8FF", "#FFD6E7"].map((colour) =>
            item(colour, () => onCommand("highlight", colour))
          )}
        </RibbonMenu>
        <RibbonMenu icon={PenLine} label="Width">
          {[1, 2, 3, 5].map((width) => item(`${width} pt`, () => onCommand("strokeWidth", width)))}
        </RibbonMenu>
      </RibbonGroup>
      <RibbonGroup label="Insert">
        <RibbonButton icon={Sparkles} label="Insert Shape" onClick={() => onCommand("shapes")} />
      </RibbonGroup>
    </>
  );
}

export function ReferencesTab({ onCommand }) {
  return (
    <>
      <RibbonGroup label="Table of Contents">
        <RibbonButton icon={BookOpen} label="Table of Contents" onClick={() => onCommand("toc")} />
        <RibbonButton icon={Sparkles} label="Update Table" onClick={() => onCommand("toc")} />
      </RibbonGroup>
      <RibbonGroup label="Footnotes">
        <RibbonButton icon={Quote} label="Insert Footnote" onClick={() => onCommand("footnote")} />
        <RibbonButton icon={Quote} label="Insert Endnote" onClick={() => onCommand("endnote")} />
      </RibbonGroup>
      <RibbonGroup label="Citations">
        <RibbonButton icon={BookOpen} label="Insert Citation" onClick={() => onCommand("citation")} />
        <RibbonButton icon={List} label="Bibliography" onClick={() => onCommand("bibliography")} />
      </RibbonGroup>
      <RibbonGroup label="Captions">
        <RibbonButton icon={ScanText} label="Insert Caption" onClick={() => onCommand("caption")} />
        <RibbonButton icon={List} label="Cross-reference" onClick={() => onCommand("crossref")} />
        <RibbonButton icon={List} label="Index" onClick={() => onCommand("index")} />
      </RibbonGroup>
    </>
  );
}

export function CollaborationTab({ onCommand, prefs }) {
  return (
    <>
      <RibbonGroup label="Comments">
        <RibbonButton icon={MessageSquare} label="New Comment" onClick={() => onCommand("comment")} />
        <RibbonButton icon={MessagesSquare} label="Show Comments" onClick={() => onCommand("comment", "show")} />
      </RibbonGroup>
      <RibbonGroup label="Tracking">
        <RibbonButton
          icon={FileDiff}
          label="Track Changes"
          active={prefs.trackChanges}
          onClick={() => onCommand("trackChanges")}
        />
        <RibbonButton icon={Users} label="Review" onClick={() => onCommand("ai", "review")} />
      </RibbonGroup>
      <RibbonGroup label="Share">
        <RibbonButton icon={Globe} label="Share" onClick={() => onCommand("share")} />
        <RibbonButton icon={MessagesSquare} label="Chat" onClick={() => onCommand("ai", "chat")} />
      </RibbonGroup>
    </>
  );
}

export function ProtectionTab({ onCommand, prefs }) {
  return (
    <>
      <RibbonGroup label="Protect">
        <RibbonButton
          icon={Lock}
          label={prefs.protected ? "Unprotect" : "Protect Document"}
          active={prefs.protected}
          onClick={() => onCommand("protect")}
        />
        <RibbonButton icon={ShieldCheck} label="Encrypt" onClick={() => onCommand("encrypt")} />
      </RibbonGroup>
      <RibbonGroup label="Sign">
        <RibbonButton icon={FileSignature} label="Add Signature" onClick={() => onCommand("sign")} />
        <RibbonButton icon={BadgeCheck} label="Mark as Final" onClick={() => onCommand("final")} />
      </RibbonGroup>
    </>
  );
}

export function ViewTab({ onCommand, prefs, preview }) {
  return (
    <>
      <RibbonGroup label="Views">
        <RibbonButton
          icon={PanelLeft}
          label="Pages"
          active={prefs.pageView === "pages"}
          onClick={() => onCommand("prefs", { pageView: "pages" })}
        />
        <RibbonButton
          icon={Maximize}
          label="Pageless"
          active={prefs.pageView === "pageless"}
          onClick={() => onCommand("prefs", { pageView: "pageless" })}
        />
        <RibbonButton icon={Eye} label="Preview" active={preview} onClick={() => onCommand("preview")} />
      </RibbonGroup>
      <RibbonGroup label="Show">
        <RibbonButton
          icon={Ruler}
          label="Ruler"
          active={prefs.ruler}
          onClick={() => onCommand("prefs", { ruler: !prefs.ruler })}
        />
        <RibbonButton
          icon={PanelLeft}
          label="Outline"
          active={prefs.outline}
          onClick={() => onCommand("prefs", { outline: !prefs.outline })}
        />
        <RibbonButton icon={Moon} label="Focus" active={prefs.focus} onClick={() => onCommand("focus")} />
      </RibbonGroup>
      <RibbonGroup label="Zoom">
        <RibbonButton icon={ZoomIn} label="Zoom In" onClick={() => onCommand("zoom", Math.min(200, (prefs.zoom || 100) + 10))} />
        <RibbonButton icon={ZoomOut} label="Zoom Out" onClick={() => onCommand("zoom", Math.max(50, (prefs.zoom || 100) - 10))} />
        <RibbonButton icon={Search} label="100%" onClick={() => onCommand("zoom", 100)} />
      </RibbonGroup>
      <RibbonGroup label="Window">
        <RibbonButton icon={Copy} label="Arrange" onClick={() => onCommand("focus")} />
      </RibbonGroup>
    </>
  );
}

export function PluginsTab({ onCommand }) {
  return (
    <>
      <RibbonGroup label="Plugins">
        <RibbonButton icon={Puzzle} label="ReflectIQ AI" onClick={() => onCommand("ai", "check")} />
        <RibbonButton icon={SpellCheck} label="Proofread" onClick={() => onCommand("proofread")} />
        <RibbonButton icon={Languages} label="Translate" onClick={() => onCommand("translate")} />
        <RibbonButton icon={Download} label="Export PDF" onClick={() => onCommand("print")} />
      </RibbonGroup>
      <RibbonGroup label="More">
        <RibbonButton icon={Sparkles} label="Browse Plugins" onClick={() => onCommand("plugins")} />
      </RibbonGroup>
    </>
  );
}

export function AiToolsTab({ onCommand }) {
  return (
    <>
      <RibbonGroup label="Clipboard">
        <RibbonStack>
          <RibbonButton variant="small" icon={Copy} label="Copy" onClick={() => onCommand("copy")} />
        </RibbonStack>
      </RibbonGroup>
      <RibbonGroup label="AI">
        <RibbonButton icon={MessageSquare} label="AI Chat" onClick={() => onCommand("ai", "check")} />
        <RibbonMenu icon={Wand2} label="Quick AI Action">
          {item("Improve writing", () => onCommand("ai", "rewrite"))}
          {item("Shorten", () => onCommand("ai", "rewrite"))}
          {item("Make it formal", () => onCommand("ai", "rewrite"))}
        </RibbonMenu>
        <RibbonMenu icon={ScanText} label="Summarization">
          {item("Summarize this document", () => onCommand("ai", "review"))}
          {item("Key points", () => onCommand("ai", "review"))}
        </RibbonMenu>
        <RibbonMenu icon={Languages} label="Translation">
          {item("French", () => onCommand("translate", "French"))}
          {item("Spanish", () => onCommand("translate", "Spanish"))}
          {item("German", () => onCommand("translate", "German"))}
          {item("Yoruba", () => onCommand("translate", "Yoruba"))}
        </RibbonMenu>
        <RibbonButton icon={FileCheck2} label="Review Document" onClick={() => onCommand("ai", "review")} />
        <RibbonButton icon={Wand2} label="Fix Formatting" onClick={() => onCommand("fixFormat")} />
        <RibbonButton icon={Bot} label="Create AI Assistant" onClick={() => onCommand("ai", "check")} />
        <RibbonButton icon={List} label="Show all results" onClick={() => onCommand("aiResults")} />
        <RibbonMenu icon={SpellCheck} label="Grammar & Spelling">
          {item("Check this document", () => onCommand("proofread"))}
          {item("Fix all suggestions", () => onCommand("proofFixAll"))}
        </RibbonMenu>
      </RibbonGroup>
    </>
  );
}

export function FileTab({ onCommand, title, status }) {
  return (
    <>
      <RibbonGroup label="File">
        <RibbonButton icon={Save} label="Save" onClick={() => onCommand("save")} />
        <RibbonButton icon={Folder} label="Open" onClick={() => onCommand("open")} />
        <RibbonButton icon={Copy} label="Save As" onClick={() => onCommand("download")} />
        <RibbonButton icon={Printer} label="Print" onClick={() => onCommand("print")} />
      </RibbonGroup>
      <RibbonGroup label="Document">
        <RibbonButton icon={Star} label="Versions" onClick={() => onCommand("versions")} />
        <RibbonButton icon={PanelLeft} label="Page Setup" onClick={() => onCommand("pagesetup")} />
        <RibbonButton icon={List} label="Word Count" onClick={() => onCommand("wordcount")} />
      </RibbonGroup>
      <RibbonGroup label="Info">
        <div className="flex max-w-[260px] flex-col justify-center px-2 text-[11px] leading-snug text-[#6B6B6B]">
          <span className="truncate font-semibold text-[#333]">{title || "Untitled"}</span>
          <span>{status === "saving" ? "Saving…" : status === "error" ? "Not saved" : "All changes saved"}</span>
          <DropdownMenuSeparator className="my-1 bg-[#E4E4E4]" />
          <span>Export, print and page setup live here.</span>
        </div>
      </RibbonGroup>
    </>
  );
}
