import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDownAZ,
  Baseline,
  Bold,
  CaseSensitive,
  ChevronDown,
  ClipboardPaste,
  Copy,
  Eraser,
  Highlighter,
  IndentDecrease,
  IndentIncrease,
  Italic,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Paintbrush,
  Pilcrow,
  PilcrowLeft,
  Plus,
  Redo2,
  Rows3,
  Scissors,
  Search,
  Strikethrough,
  Subscript,
  Superscript,
  TextSelect,
  Underline,
  Undo2,
} from "lucide-react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { HIGHLIGHTS, RibbonButton, RibbonGroup, RibbonMenu, RibbonRow, RibbonSelect, RibbonStack, RibbonSwatches, menuItem } from "../RibbonParts";
import { DOCS_FONTS, DOCS_SIZES } from "@/lib/docs-editor";
import { cn } from "@/lib/utils";

const SPACING = [
  { id: "single", label: "1.0", value: 1.4 },
  { id: "1.15", label: "1.15", value: 1.6 },
  { id: "1.5", label: "1.5", value: 1.9 },
  { id: "double", label: "2.0", value: 2.3 },
  { id: "2.5", label: "2.5", value: 2.9 },
];
const STYLES = [
  { id: "normal", label: "Normal", tone: "text-[11px]" },
  { id: "tight", label: "No spacing", tone: "text-[10.5px]" },
  { id: "title", label: "Title", tone: "text-[13px] font-bold" },
  { id: "subtitle", label: "Subtitle", tone: "text-[11px] text-[#6B7280]" },
  { id: "h1", label: "Heading 1", tone: "text-[12px] font-semibold" },
  { id: "h2", label: "Heading 2", tone: "text-[11.5px] font-semibold" },
  { id: "h3", label: "Heading 3", tone: "text-[11px] font-semibold" },
  { id: "quote", label: "Quote", tone: "text-[11px] italic" },
];
const CASES = [["upper", "UPPERCASE"], ["lower", "lowercase"], ["title", "Capitalise Each Word"], ["sentence", "Sentence case"]];

// The reference draws every one-glyph command as a bare icon square: the name
// lives in the tooltip, never beside the icon, or the labels collide.
function IconCommand({ icon, label, onClick, active }) {
  return <RibbonButton variant="icon" icon={icon} label={label} title={label} active={active} onClick={onClick} />;
}

// The Home tab: clipboard, type, the paragraph controls, the style gallery and
// the editing tools, in the reference's grouping and rows.
export default function HomeTab({ prefs, marks = {}, onCommand, canUndo, canRedo, paint }) {
  const size = Number(marks.size || prefs.size || 16);
  const fontValue = marks.font || prefs.font;
  const currentStyle = ["title", "subtitle", "tight"].includes(marks.look) ? marks.look : marks.style || "normal";

  return (
    <>
      <RibbonGroup label="Clipboard">
        <RibbonButton icon={ClipboardPaste} label="Paste" onClick={() => onCommand("paste")} />
        <RibbonStack>
          <RibbonButton variant="small" icon={Scissors} label="Cut" onClick={() => onCommand("cut")} />
          <RibbonButton variant="small" icon={Copy} label="Copy" onClick={() => onCommand("copy")} />
          <RibbonButton
            variant="small"
            icon={Paintbrush}
            label="Format Painter"
            active={paint}
            onClick={() => onCommand("paint")}
          />
        </RibbonStack>
      </RibbonGroup>

      <RibbonGroup label="Font">
        <div className="flex flex-col gap-[1px]">
          <RibbonRow>
            <RibbonSelect
              className="w-[84px]"
              label="Font"
              value={fontValue}
              onChange={(value) => onCommand("font", value)}
              options={DOCS_FONTS.map((font) => ({ value: font.id, label: font.label || font.id }))}
            />
            <RibbonSelect
              className="w-[42px]"
              label="Font size"
              value={String(size)}
              onChange={(value) => onCommand("size", Number(value))}
              options={[...new Set([...DOCS_SIZES, size])].sort((a, b) => a - b).map((value) => ({ value: String(value), label: String(value) }))}
            />
            <IconCommand
              icon={Plus}
              label="Increase font size"
              onClick={() => onCommand("size", DOCS_SIZES.find((value) => value > size) || size)}
            />
            <IconCommand
              icon={Minus}
              label="Decrease font size"
              onClick={() => onCommand("size", [...DOCS_SIZES].reverse().find((value) => value < size) || size)}
            />
            <RibbonMenu variant="icon" icon={CaseSensitive} label="Change case">
              {CASES.map(([id, label]) => menuItem(label, () => onCommand("case", id)))}
            </RibbonMenu>
          </RibbonRow>

          <RibbonRow>
            <IconCommand icon={Bold} label="Bold" active={marks.bold} onClick={() => onCommand("wrap", "**")} />
            <IconCommand icon={Italic} label="Italic" active={marks.italic} onClick={() => onCommand("wrap", "*")} />
            <IconCommand icon={Underline} label="Underline" active={marks.underline} onClick={() => onCommand("underline")} />
            <IconCommand icon={Strikethrough} label="Strikethrough" active={marks.strike} onClick={() => onCommand("wrap", "~~")} />
            <IconCommand icon={Subscript} label="Subscript" active={marks.subscript} onClick={() => onCommand("subscript")} />
            <IconCommand icon={Superscript} label="Superscript" active={marks.superscript} onClick={() => onCommand("superscript")} />
            <RibbonMenu variant="icon" icon={Highlighter} label="Highlight color" title="Highlight color">
              <RibbonSwatches colours={HIGHLIGHTS} none="No highlight" onPick={(colour) => onCommand("highlight", colour)} />
            </RibbonMenu>
            <RibbonMenu variant="icon" icon={Baseline} label="Font color" title="Font color">
              <RibbonSwatches none="Automatic colour" onPick={(colour) => onCommand("color", colour)} />
            </RibbonMenu>
            <IconCommand icon={Eraser} label="Clear formatting" onClick={() => onCommand("clear")} />
          </RibbonRow>
        </div>
      </RibbonGroup>

      <RibbonGroup label="Paragraph">
        <div className="flex flex-col gap-[1px]">
          <RibbonRow>
            <IconCommand icon={List} label="Bullets" onClick={() => onCommand("prefix", "- ")} />
            <IconCommand icon={ListOrdered} label="Numbering" onClick={() => onCommand("number")} />
            <IconCommand icon={ListChecks} label="Checklist" onClick={() => onCommand("checklist")} />
            <IconCommand icon={IndentDecrease} label="Decrease indent" onClick={() => onCommand("indent", -1)} />
            <IconCommand icon={IndentIncrease} label="Increase indent" onClick={() => onCommand("indent", 1)} />
            <IconCommand icon={ArrowDownAZ} label="Sort" onClick={() => onCommand("sort")} />
            <IconCommand
              icon={Pilcrow}
              label="Paragraph marks"
              active={prefs.showMarks}
              onClick={() => onCommand("marks")}
            />
          </RibbonRow>

          <RibbonRow>
            <IconCommand icon={AlignLeft} label="Align left" active={marks.align === "left"} onClick={() => onCommand("align", "left")} />
            <IconCommand icon={AlignCenter} label="Align center" active={marks.align === "center"} onClick={() => onCommand("align", "center")} />
            <IconCommand icon={AlignRight} label="Align right" active={marks.align === "right"} onClick={() => onCommand("align", "right")} />
            <IconCommand icon={AlignJustify} label="Justify" active={marks.align === "justify"} onClick={() => onCommand("align", "justify")} />
            <IconCommand icon={PilcrowLeft} label="Right-to-left text" active={marks.rtl} onClick={() => onCommand("textDirection")} />
            <RibbonMenu variant="icon" icon={Rows3} label="Line spacing" title="Line spacing">
              {SPACING.map((option) => (
                <DropdownMenuItem
                  key={option.id}
                  onSelect={() => onCommand("lineSpacing", option.value)}
                  className="rounded-none px-3 py-[5px] text-[12px] focus:bg-[#F0F0F0]"
                >
                  {option.label}
                </DropdownMenuItem>
              ))}
            </RibbonMenu>
          </RibbonRow>
        </div>
      </RibbonGroup>

      <RibbonGroup label="Styles">
        <div className="grid w-[304px] grid-cols-4 gap-[2px]">
          {STYLES.map((style) => (
            <button
              key={style.id}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onCommand("style", style.id)}
              className={cn(
                "flex h-[22px] w-[74px] items-center overflow-hidden rounded-[2px] border px-1.5 text-left leading-none",
                style.tone,
                currentStyle === style.id
                  ? "border-[#3572B0] bg-[#E1F0FF] text-[#1F4E79]"
                  : "border-[#D1D1D1] bg-white text-[#333] hover:bg-[#F0F0F0]"
              )}
              title={style.label}
            >
              <span className="truncate">{style.label}</span>
            </button>
          ))}
          <RibbonMenu variant="icon" icon={ChevronDown} label="More styles" title="Styles">
            {STYLES.map((style) => (
              <DropdownMenuItem
                key={style.id}
                onSelect={() => onCommand("style", style.id)}
                className="rounded-none px-3 py-[5px] text-[12px] focus:bg-[#F0F0F0]"
              >
                {style.label}
              </DropdownMenuItem>
            ))}
          </RibbonMenu>
        </div>
      </RibbonGroup>

      <RibbonGroup label="Editing">
        <RibbonButton icon={Search} label="Find" onClick={() => onCommand("find")} />
        <RibbonStack>
          <RibbonButton variant="small" icon={TextSelect} label="Select All" onClick={() => onCommand("selectAll")} />
          <RibbonButton variant="small" icon={ArrowDownAZ} label="Sort" onClick={() => onCommand("sort")} />
          <RibbonButton variant="small" icon={Eraser} label="Clear" onClick={() => onCommand("clear")} />
        </RibbonStack>
      </RibbonGroup>

      <RibbonGroup label="History">
        <RibbonStack>
          <RibbonButton variant="small" icon={Undo2} label="Undo" onClick={() => onCommand("undo")} disabled={!canUndo} />
          <RibbonButton variant="small" icon={Redo2} label="Redo" onClick={() => onCommand("redo")} disabled={!canRedo} />
        </RibbonStack>
      </RibbonGroup>
    </>
  );
}
