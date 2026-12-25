import { useState } from "react";
import { Folder, Search, Star } from "lucide-react";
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
      <div className="flex h-10 items-center gap-2 border-b border-[#E7E9EE] bg-white px-2.5">
        <div className="hidden min-w-0 max-w-[190px] shrink-0 items-center gap-2 sm:flex">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-[#4F7BD9] to-[#2F5FB8] text-[11px] font-bold text-white shadow-sm">
            W
          </span>
          <span className="truncate text-[12.5px] font-semibold text-[#1F2430]" title={title}>
            {(title || "Untitled").replace(/\.docx$/i, "")}
          </span>
        </div>

        <span className="hidden h-5 w-px shrink-0 bg-[#E7E9EE] sm:block" aria-hidden="true" />

        <div className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto no-scrollbar">
          {TABS.map((name) => (
            <button
              key={name}
              type="button"
              data-ribbon-tab={name}
              onClick={() => setTab(name)}
              aria-current={tab === name ? "page" : undefined}
              className={cn(
                "h-7 shrink-0 whitespace-nowrap rounded-md px-2.5 text-[12px] transition-colors",
                tab === name
                  ? "bg-[#EAF0FB] font-semibold text-[#264E9B]"
                  : "text-[#4B5262] hover:bg-[#F1F3F7] hover:text-[#1F2430]"
              )}
            >
              {name}
            </button>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {tools}
          <button
            type="button"
            onClick={() => onCommand("open")}
            aria-label="Open a file"
            title="Open a file"
            className="hidden h-7 w-7 items-center justify-center rounded-md text-[#4B5262] transition-colors hover:bg-[#F1F3F7] sm:flex"
          >
            <Folder className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Star this document"
            title="Star this document"
            className="hidden h-7 w-7 items-center justify-center rounded-md text-[#4B5262] transition-colors hover:bg-[#F1F3F7] sm:flex"
          >
            <Star className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onCommand("palette")}
            aria-label="Search document commands"
            title="Search document commands"
            className="hidden h-7 w-7 items-center justify-center rounded-md text-[#4B5262] transition-colors hover:bg-[#F1F3F7] sm:flex"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onCommand("share")}
            className="ml-1 flex h-7 shrink-0 items-center rounded-md bg-[#2F5FB8] px-3 text-[12px] font-semibold text-white shadow-sm transition-colors hover:bg-[#264E9B]"
          >
            Share
          </button>
        </div>
      </div>

      <div className="flex min-h-[94px] flex-nowrap items-stretch overflow-x-auto border-b border-[#E7E9EE] bg-gradient-to-b from-white to-[#FAFBFD] px-1.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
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
