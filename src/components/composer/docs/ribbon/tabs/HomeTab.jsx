import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDownAZ,
  Baseline,
  Bold,
  ClipboardPaste,
  Copy,
  Eraser,
  Highlighter,
  IndentDecrease,
  IndentIncrease,
  Italic,
  List,
  ListOrdered,
  ListTree,
  Minus,
  Paintbrush,
  Pilcrow,
  Plus,
  Rows3,
  Scissors,
  Search,
  Strikethrough,
  Subscript,
  Superscript,
  Underline,
  TextSelect,
} from "lucide-react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { RibbonButton, RibbonGroup, RibbonMenu, RibbonSelect, RibbonStack } from "../RibbonParts";
import { DOCS_FONTS, DOCS_SIZES } from "@/lib/docs-editor";

const HIGHLIGHTS = ["#FFF3A3", "#C9F7D0", "#CFE8FF", "#FFD6E7", "#EADCFB", "#FDE2C8"];
const COLORS = ["#1F1F1F", "#C0504D", "#3572B0", "#2E9E6B", "#E2A03F", "#8064A2"];
const SPACING = [
  { id: "single", label: "1.0", value: 1.4 },
  { id: "1.15", label: "1.15", value: 1.6 },
  { id: "1.5", label: "1.5", value: 1.9 },
  { id: "double", label: "2.0", value: 2.3 },
];
const STYLES = [
  { id: "normal", label: "Normal" },
  { id: "plain", label: "No spacing" },
  { id: "h1", label: "Heading 1" },
  { id: "h2", label: "Heading 2" },
  { id: "h3", label: "Heading 3" },
];

function Swatches({ colours, onPick }) {
  return (
    <div className="grid w-[124px] grid-cols-6 gap-1 p-1.5">
      {colours.map((colour) => (
        <DropdownMenuItem
          key={colour}
          onSelect={() => onPick(colour)}
          className="h-5 w-5 rounded-[2px] border border-[#D1D1D1] p-0 focus:ring-1 focus:ring-[#3572B0]"
          style={{ backgroundColor: colour }}
          title={colour}
        />
      ))}
    </div>
  );
}

// The Home tab: clipboard, type, the paragraph controls, the style gallery and
// the editing tools, in the reference's grouping.
export default function HomeTab({ prefs, marks = {}, onCommand, canUndo, canRedo, paint }) {
  const size = Number(marks.size || prefs.size || 16);
  const fontValue = marks.font || prefs.font;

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
        <div className="flex w-[212px] flex-wrap content-start gap-0.5">
          <RibbonSelect
            className="w-[96px]"
            label="Font"
            value={fontValue}
            onChange={(value) => onCommand("font", value)}
            options={DOCS_FONTS.map((font) => ({ value: font.id, label: font.label || font.id }))}
          />
          <RibbonSelect
            className="w-[46px]"
            label="Font size"
            value={String(size)}
            onChange={(value) => onCommand("size", Number(value))}
            options={DOCS_SIZES.map((value) => ({ value: String(value), label: String(value) }))}
          />
          <RibbonButton
            variant="small"
            icon={Plus}
            label="Increase font size"
            title="Increase font size"
            onClick={() => onCommand("size", Math.min(48, size + 2))}
            className="w-6 px-0"
          />
          <RibbonButton
            variant="small"
            icon={Minus}
            label="Decrease font size"
            title="Decrease font size"
            onClick={() => onCommand("size", Math.max(8, size - 2))}
            className="w-6 px-0"
          />
          <RibbonButton
            variant="small"
            icon={TextSelect}
            label="Change case"
            title="Change case"
            onClick={() => onCommand("case")}
            className="w-6 px-0"
          />

          <RibbonButton variant="small" icon={Bold} label="Bold" active={marks.bold} onClick={() => onCommand("wrap", "**")} className="w-6 px-0" />
          <RibbonButton variant="small" icon={Italic} label="Italic" active={marks.italic} onClick={() => onCommand("wrap", "*")} className="w-6 px-0" />
          <RibbonButton variant="small" icon={Underline} label="Underline" active={marks.underline} onClick={() => onCommand("underline")} className="w-6 px-0" />
          <RibbonButton variant="small" icon={Strikethrough} label="Strikethrough" active={marks.strike} onClick={() => onCommand("wrap", "~~")} className="w-6 px-0" />
          <RibbonButton variant="small" icon={Subscript} label="Subscript" active={marks.subscript} onClick={() => onCommand("subscript")} className="w-6 px-0" />
          <RibbonButton variant="small" icon={Superscript} label="Superscript" active={marks.superscript} onClick={() => onCommand("superscript")} className="w-6 px-0" />
          <RibbonMenu variant="small" icon={Highlighter} label="Highlight color" className="w-6 px-0" panelClassName="border-[#D1D1D1]">
            <Swatches colours={HIGHLIGHTS} onPick={(colour) => onCommand("highlight", colour)} />
          </RibbonMenu>
          <RibbonMenu variant="small" icon={Baseline} label="Font color" className="w-6 px-0">
            <Swatches colours={COLORS} onPick={(colour) => onCommand("color", colour)} />
          </RibbonMenu>
          <RibbonButton variant="small" icon={Eraser} label="Clear formatting" onClick={() => onCommand("clear")} className="w-6 px-0" />
        </div>
      </RibbonGroup>

      <RibbonGroup label="Paragraph">
        <div className="flex w-[214px] flex-wrap content-start gap-0.5">
          <RibbonButton variant="small" icon={List} label="Bullets" onClick={() => onCommand("prefix", "- ")} className="w-6 px-0" />
          <RibbonButton variant="small" icon={ListOrdered} label="Numbering" onClick={() => onCommand("number")} className="w-6 px-0" />
          <RibbonButton variant="small" icon={ListTree} label="Multilevel list" onClick={() => onCommand("indent", 1)} className="w-6 px-0" />
          <RibbonButton variant="small" icon={IndentDecrease} label="Decrease indent" onClick={() => onCommand("indent", -1)} className="w-6 px-0" />
          <RibbonButton variant="small" icon={IndentIncrease} label="Increase indent" onClick={() => onCommand("indent", 1)} className="w-6 px-0" />
          <RibbonButton variant="small" icon={ArrowDownAZ} label="Sort" onClick={() => onCommand("sort")} className="w-6 px-0" />
          <RibbonButton variant="small" icon={Pilcrow} label="Paragraph marks" active={prefs.showMarks} onClick={() => onCommand("marks")} className="w-6 px-0" />

          <RibbonButton variant="small" icon={AlignLeft} label="Align left" active={marks.align === "left"} onClick={() => onCommand("align", "left")} className="w-6 px-0" />
          <RibbonButton variant="small" icon={AlignCenter} label="Center" active={marks.align === "center"} onClick={() => onCommand("align", "center")} className="w-6 px-0" />
          <RibbonButton variant="small" icon={AlignRight} label="Align right" active={marks.align === "right"} onClick={() => onCommand("align", "right")} className="w-6 px-0" />
          <RibbonButton variant="small" icon={AlignJustify} label="Justify" active={marks.align === "justify"} onClick={() => onCommand("align", "justify")} className="w-6 px-0" />
          <RibbonMenu variant="small" icon={Rows3} label="Line spacing" className="w-6 px-0">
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
        </div>
      </RibbonGroup>

      <RibbonGroup label="Styles">
        <div className="flex w-[132px] flex-wrap content-start gap-0.5">
          {STYLES.map((style) => (
            <button
              key={style.id}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onCommand("style", style.id === "plain" ? "normal" : style.id)}
              className={`h-[22px] w-[62px] truncate rounded-[2px] border px-1.5 text-left text-[11px] ${
                (marks.style || "normal") === style.id
                  ? "border-[#3572B0] bg-[#E1F0FF] text-[#1F4E79]"
                  : "border-[#D1D1D1] bg-white text-[#333] hover:bg-[#F0F0F0]"
              } ${style.id.startsWith("h") ? "font-semibold" : ""}`}
              title={style.label}
            >
              {style.label}
            </button>
          ))}
          <RibbonMenu variant="small" label="Styles" className="w-[126px] justify-start px-1.5" caret>
            {STYLES.map((style) => (
              <DropdownMenuItem
                key={style.id}
                onSelect={() => onCommand("style", style.id === "plain" ? "normal" : style.id)}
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
        <RibbonButton icon={TextSelect} label="Select All" onClick={() => onCommand("selectAll")} />
        <RibbonStack>
          <RibbonButton variant="small" icon={ArrowDownAZ} label="Sort" onClick={() => onCommand("sort")} />
          <RibbonButton variant="small" icon={Eraser} label="Clear" onClick={() => onCommand("clear")} />
        </RibbonStack>
      </RibbonGroup>

      <RibbonGroup label="History">
        <RibbonStack>
          <RibbonButton variant="small" label="Undo" onClick={() => onCommand("undo")} disabled={!canUndo}>
            ↶ Undo
          </RibbonButton>
          <RibbonButton variant="small" label="Redo" onClick={() => onCommand("redo")} disabled={!canRedo}>
            ↷ Redo
          </RibbonButton>
        </RibbonStack>
      </RibbonGroup>
    </>
  );
}
