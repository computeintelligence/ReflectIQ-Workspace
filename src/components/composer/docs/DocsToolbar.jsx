import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  Eraser,
  Eye,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  MoreVertical,
  Paintbrush,
  PenLine,
  Printer,
  Redo2,
  Search,
  Shapes,
  Strikethrough,
  Table2,
  Undo2,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import ColorSwatches from "@/components/composer/docs/ColorSwatches";
import FontGallery from "@/components/composer/docs/FontGallery";
import { DOCS_SIZES, DOCS_ZOOMS, STYLE_OPTIONS } from "@/lib/docs-editor";
import { cn } from "@/lib/utils";

function ToolButton({ label, onClick, active, disabled, children }) {
  return (
    <button
      type="button"
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active === undefined ? undefined : active}
      disabled={disabled}
      className={cn(
        "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-muted hover:text-ink disabled:opacity-40",
        active && "bg-brand-violet/10 text-brand-violet"
      )}
    >
      {children}
    </button>
  );
}

// Alignment for whatever the caret is on: the prose, a selected shape or a
// selected picture.
const ALIGNS = [
  { id: "left", label: "Align left", Icon: AlignLeft },
  { id: "center", label: "Align centre", Icon: AlignCenter },
  { id: "right", label: "Align right", Icon: AlignRight },
  { id: "justify", label: "Justify", Icon: AlignJustify },
];

const selectClass =
  "h-7 shrink-0 rounded-md border border-line bg-surface px-1 text-[11px] font-medium text-ink outline-none";

// The formatting bar under the menus: history, print, paint format, zoom, type,
// the usual marks, and the AI tools on the right.
export default function DocsToolbar({ prefs, onCommand, canUndo, canRedo, styleId, paint, preview, marks = {}, tools }) {
  return (
    <div className="flex items-center gap-0.5 overflow-x-auto border-b border-line bg-surface px-2 py-1 no-scrollbar">
      <ToolButton label="Undo (Ctrl+Z)" onClick={() => onCommand("undo")} disabled={!canUndo}>
        <Undo2 className="h-4 w-4" aria-hidden="true" />
      </ToolButton>
      <ToolButton label="Redo (Ctrl+Shift+Z)" onClick={() => onCommand("redo")} disabled={!canRedo}>
        <Redo2 className="h-4 w-4" aria-hidden="true" />
      </ToolButton>
      <ToolButton label="Print or save as PDF" onClick={() => onCommand("print")}>
        <Printer className="h-4 w-4" aria-hidden="true" />
      </ToolButton>
      <ToolButton label="Paint format" onClick={() => onCommand("paint")} active={Boolean(paint)}>
        <Paintbrush className="h-4 w-4" aria-hidden="true" />
      </ToolButton>

      <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden="true" />

      <select
        aria-label="Zoom"
        value={prefs.zoom}
        onChange={(event) => onCommand("zoom", Number(event.target.value))}
        className={selectClass}
      >
        {DOCS_ZOOMS.map((zoom) => (
          <option key={zoom} value={zoom}>
            {zoom}%
          </option>
        ))}
      </select>

      <select
        aria-label="Paragraph style"
        value={styleId}
        onChange={(event) => onCommand("style", event.target.value)}
        className={cn(selectClass, "w-[110px]")}
      >
        {STYLE_OPTIONS.map((style) => (
          <option key={style.id} value={style.id}>
            {style.label}
          </option>
        ))}
      </select>

      <FontGallery value={marks.font || prefs.font} onPick={(id) => onCommand("font", id)} />

      <select
        aria-label="Font size"
        value={marks.size || prefs.size}
        onChange={(event) => onCommand("size", Number(event.target.value))}
        className={selectClass}
      >
        {DOCS_SIZES.map((size) => (
          <option key={size} value={size}>
            {size}
          </option>
        ))}
      </select>

      <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden="true" />

      <ToolButton label="Bold (Ctrl+B)" active={marks.bold} onClick={() => onCommand("wrap", "**")}>
        <Bold className="h-4 w-4" aria-hidden="true" />
      </ToolButton>
      <ToolButton label="Italic (Ctrl+I)" active={marks.italic} onClick={() => onCommand("wrap", "*")}>
        <Italic className="h-4 w-4" aria-hidden="true" />
      </ToolButton>
      <ToolButton label="Strikethrough" active={marks.strike} onClick={() => onCommand("wrap", "~~")}>
        <Strikethrough className="h-4 w-4" aria-hidden="true" />
      </ToolButton>
      <ToolButton label="Inline code" active={marks.code} onClick={() => onCommand("wrap", "`")}>
        <Code className="h-4 w-4" aria-hidden="true" />
      </ToolButton>

      <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden="true" />

      <ColorSwatches
        kind="text"
        value={marks.color}
        onPick={(color) => onCommand("color", color)}
        onClear={() => onCommand("color", null)}
      />
      <ColorSwatches
        kind="highlight"
        value={marks.highlight}
        onPick={(color) => onCommand("highlight", color)}
        onClear={() => onCommand("highlight", null)}
      />

      <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden="true" />

      <ToolButton label="Bulleted list" onClick={() => onCommand("prefix", "- ")}>
        <List className="h-4 w-4" aria-hidden="true" />
      </ToolButton>
      <ToolButton label="Numbered list" onClick={() => onCommand("number")}>
        <ListOrdered className="h-4 w-4" aria-hidden="true" />
      </ToolButton>

      <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden="true" />

      {ALIGNS.map(({ id, label, Icon }) => (
        <ToolButton
          key={id}
          label={label}
          active={(marks.align || "left") === id}
          onClick={() => onCommand("alignSelection", id)}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </ToolButton>
      ))}

      <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden="true" />

      <ToolButton label="Add a link (Ctrl+K)" onClick={() => onCommand("link")}>
        <Link2 className="h-4 w-4" aria-hidden="true" />
      </ToolButton>
      <ToolButton label="Insert an image" onClick={() => onCommand("image")}>
        <ImagePlus className="h-4 w-4" aria-hidden="true" />
      </ToolButton>
      <ToolButton label="Insert a table" onClick={() => onCommand("table")}>
        <Table2 className="h-4 w-4" aria-hidden="true" />
      </ToolButton>
      <ToolButton label="Insert a shape or line" onClick={() => onCommand("shapes")}>
        <Shapes className="h-4 w-4" aria-hidden="true" />
      </ToolButton>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="More options"
            title="More options"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-muted hover:text-ink"
          >
            <MoreVertical className="h-4 w-4" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-52 rounded-xl">
          <DropdownMenuItem onSelect={() => onCommand("find")} className="rounded-lg text-[13px]">
            <Search className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
            Find and replace
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onCommand("clear")} className="rounded-lg text-[13px]">
            <Eraser className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
            Clear formatting
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => onCommand("preview")} className="rounded-lg text-[13px]">
            {preview ? (
              <PenLine className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Eye className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
            )}
            {preview ? "Back to writing" : "Preview"}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onCommand("prefs", { outline: !prefs.outline })} className="rounded-lg text-[13px]">
            {prefs.outline ? "Hide outline" : "Show outline"}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onCommand("prefs", { ruler: !prefs.ruler })} className="rounded-lg text-[13px]">
            {prefs.ruler ? "Hide ruler" : "Show ruler"}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onCommand("wordcount")} className="rounded-lg text-[13px]">
            Word count
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <div className="ml-auto flex shrink-0 items-center gap-1 pl-2">{tools}</div>
    </div>
  );
}