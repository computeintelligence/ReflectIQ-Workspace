import { useState } from "react";
import { ChevronDown, Folder, Search, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import HomeTab from "./tabs/HomeTab";
import InsertTab from "./tabs/InsertTab";
import LayoutTab from "./tabs/LayoutTab";
import {
  AiToolsTab,
  CollaborationTab,
  DrawTab,
  FileTab,
  PluginsTab,
  ProtectionTab,
  ReferencesTab,
  ViewTab,
} from "./StudioTabs";

const TABS = [
  "File",
  "Home",
  "Insert",
  "Draw",
  "Layout",
  "References",
  "Collaboration",
  "Protection",
  "View",
  "Plugins",
  "AI Tools",
];

const TAB_BODIES = {
  File: FileTab,
  Home: HomeTab,
  Insert: InsertTab,
  Draw: DrawTab,
  Layout: LayoutTab,
  References: ReferencesTab,
  Collaboration: CollaborationTab,
  Protection: ProtectionTab,
  View: ViewTab,
  Plugins: PluginsTab,
  "AI Tools": AiToolsTab,
};

// The document editor's chrome, drawn the way the reference draws it: the file
// name and its share controls on one line, the eleven tabs under them, and the
// active tab's ribbon below that.
export default function DocsRibbon({
  title,
  status,
  prefs,
  marks,
  onCommand,
  canUndo,
  canRedo,
  paint,
  preview,
  tools,
}) {
  const [tab, setTab] = useState("Home");
  const Body = TAB_BODIES[tab] || HomeTab;

  return (
    <div className="shrink-0 select-none">
      <div className="flex items-center justify-between gap-2 border-b border-[#E4E4E4] bg-[#F8F8F8] px-2 py-1">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[3px] bg-[#3572B0] text-[10px] font-bold text-white">
            R
          </span>
          <span className="truncate text-[12px] font-medium text-[#333]">
            {(title || "Untitled").replace(/\.docx$/i, "")}.docx
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {tools}
          <button
            type="button"
            className="flex h-6 items-center gap-0.5 rounded-[3px] px-1.5 text-[11px] text-[#404040] transition-colors hover:bg-[#EDEDED]"
          >
            Editing
            <ChevronDown className="h-3 w-3" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onCommand("share")}
            className="flex h-6 items-center rounded-[3px] px-2 text-[11px] font-semibold text-[#3572B0] transition-colors hover:bg-[#EDEDED]"
          >
            Share
          </button>
          <button
            type="button"
            onClick={() => onCommand("open")}
            aria-label="Open a file"
            title="Open a file"
            className="flex h-6 w-6 items-center justify-center rounded-[3px] text-[#404040] transition-colors hover:bg-[#EDEDED]"
          >
            <Folder className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Star this document"
            title="Star this document"
            className="flex h-6 w-6 items-center justify-center rounded-[3px] text-[#404040] transition-colors hover:bg-[#EDEDED]"
          >
            <Star className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onCommand("palette")}
            aria-label="Search document commands"
            title="Search document commands"
            className="flex h-6 w-6 items-center justify-center rounded-[3px] text-[#404040] transition-colors hover:bg-[#EDEDED]"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-0 overflow-x-auto border-b border-[#E4E4E4] bg-[#F8F8F8] px-1 no-scrollbar">
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            data-ribbon-tab={name}
            onClick={() => setTab(name)}
            aria-current={tab === name ? "page" : undefined}
            className={cn(
              "h-[27px] shrink-0 whitespace-nowrap border-b-2 px-2.5 text-[12px] transition-colors",
              tab === name
                ? "border-[#3572B0] font-semibold text-[#3572B0]"
                : "border-transparent text-[#404040] hover:bg-[#EDEDED]"
            )}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="flex h-[96px] items-stretch overflow-x-auto overflow-y-hidden border-b border-[#D8D8D8] bg-white px-1 no-scrollbar">
        <Body
          prefs={prefs}
          marks={marks}
          onCommand={onCommand}
          canUndo={canUndo}
          canRedo={canRedo}
          paint={paint}
          preview={preview}
          status={status}
          title={title}
        />
      </div>
    </div>
  );
}
