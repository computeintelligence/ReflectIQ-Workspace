import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  BringToFront,
  Columns3,
  Combine,
  Droplets,
  Group,
  IndentIncrease,
  ListOrdered,
  Pilcrow,
  RectangleHorizontal,
  RectangleVertical,
  SendToBack,
  SeparatorHorizontal,
  Square,
  Type,
  WrapText,
} from "lucide-react";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { RibbonButton, RibbonGroup, RibbonMenu, RibbonNumber } from "../RibbonParts";
import SizeMenu from "../menus/SizeMenu";

const item = (label, onSelect) => (
  <DropdownMenuItem
    key={label}
    onSelect={onSelect}
    className="rounded-none px-3 py-[5px] text-[12px] text-[#333] focus:bg-[#F0F0F0]"
  >
    {label}
  </DropdownMenuItem>
);

const MARGINS = [
  { label: "Normal — 0.59 in", value: 56 },
  { label: "Narrow — 0.3 in", value: 28 },
  { label: "Moderate — 0.75 in", value: 72 },
  { label: "Wide — 1 in", value: 96 },
];

const WATERMARKS = ["Draft", "Confidential", "Sample", "Do not copy"];

// The Layout tab: the page itself (margins, orientation, size, columns, breaks,
// line numbers, hyphenation), the paragraph spacing controls, arranging objects
// and the watermark.
export default function LayoutTab({ prefs, onCommand }) {
  return (
    <>
      <RibbonGroup label="Page Setup">
        <RibbonMenu icon={Square} label="Margins">
          {MARGINS.map((margin) => item(margin.label, () => onCommand("prefs", { margin: margin.value })))}
        </RibbonMenu>
        <RibbonMenu icon={RectangleHorizontal} label="Orientation">
          {item("Portrait", () => onCommand("prefs", { orientation: "portrait" }))}
          {item("Landscape", () => onCommand("prefs", { orientation: "landscape" }))}
        </RibbonMenu>
        <RibbonMenu icon={RectangleVertical} label="Size">
          <SizeMenu value={prefs.pageSize} onPick={(id) => onCommand("prefs", { pageSize: id })} />
        </RibbonMenu>
        <RibbonMenu icon={Columns3} label="Columns">
          {[1, 2, 3].map((count) =>
            item(count === 1 ? "One column" : `${count} columns`, () => onCommand("prefs", { columns: count }))
          )}
        </RibbonMenu>
        <RibbonMenu icon={SeparatorHorizontal} label="Breaks">
          {item("Page break", () => onCommand("blankPage"))}
          {item("Line break", () => onCommand("lineBreak"))}
          {item("Section break", () => onCommand("sectionBreak"))}
        </RibbonMenu>
        <RibbonMenu icon={ListOrdered} label="Line Numbers">
          {item("None", () => onCommand("prefs", { lineNumbers: false }))}
          {item("Continuous", () => onCommand("prefs", { lineNumbers: true }))}
        </RibbonMenu>
        <RibbonMenu icon={Type} label="Hyphenation">
          {item("None", () => onCommand("prefs", { hyphenate: false }))}
          {item("Automatic", () => onCommand("prefs", { hyphenate: true }))}
        </RibbonMenu>
      </RibbonGroup>

      <RibbonGroup label="Paragraph">
        <div className="flex items-end gap-1 px-1">
          <RibbonNumber
            label="Left indent"
            value={Number(prefs.indentLeft) || 0}
            onChange={(value) => onCommand("prefs", { indentLeft: value })}
          />
          <RibbonNumber
            label="Right indent"
            value={Number(prefs.indentRight) || 0}
            onChange={(value) => onCommand("prefs", { indentRight: value })}
          />
          <RibbonNumber
            label="Space before"
            value={Number(prefs.spaceBefore) || 0}
            onChange={(value) => onCommand("prefs", { spaceBefore: value })}
          />
          <RibbonNumber
            label="Space after"
            value={Number(prefs.spaceAfter) || 0}
            onChange={(value) => onCommand("prefs", { spaceAfter: value })}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label="Arrange">
        <RibbonMenu icon={WrapText} label="Wrapping">
          {item("In line with text", () => onCommand("wrapMode", "inline"))}
          {item("Square", () => onCommand("wrapMode", "square"))}
          {item("Tight", () => onCommand("wrapMode", "tight"))}
        </RibbonMenu>
        <RibbonButton icon={BringToFront} label="Bring Forward" onClick={() => onCommand("mediaMove", -1)} />
        <RibbonButton icon={SendToBack} label="Send Backward" onClick={() => onCommand("mediaMove", 1)} />
        <RibbonMenu icon={AlignCenter} label="Align">
          {item("Align left", () => onCommand("alignSelection", "left"))}
          {item("Center", () => onCommand("alignSelection", "center"))}
          {item("Align right", () => onCommand("alignSelection", "right"))}
          {item("Justify", () => onCommand("alignSelection", "justify"))}
          <DropdownMenuSeparator className="bg-[#E4E4E4]" />
          {item("Align left", () => onCommand("alignSelection", "left"))}
          {item("Align right", () => onCommand("alignSelection", "right"))}
        </RibbonMenu>
        <RibbonButton icon={Group} label="Group" onClick={() => onCommand("group")} />
        <RibbonButton icon={Combine} label="Merge Shapes" onClick={() => onCommand("mergeShapes")} />
      </RibbonGroup>

      <RibbonGroup label="Background">
        <RibbonMenu icon={Droplets} label="Watermark">
          {WATERMARKS.map((mark) => item(mark, () => onCommand("prefs", { watermark: mark })))}
          <DropdownMenuSeparator className="bg-[#E4E4E4]" />
          {item("No watermark", () => onCommand("prefs", { watermark: "" }))}
        </RibbonMenu>
        <RibbonButton icon={Pilcrow} label="Page Color" onClick={() => onCommand("prefs", { template: "tinted" })} />
        <RibbonButton icon={IndentIncrease} label="Borders" onClick={() => onCommand("prefs", { template: "bordered" })} />
        <RibbonButton icon={AlignJustify} label="Columns" onClick={() => onCommand("prefs", { columns: 2 })} />
        <RibbonButton icon={AlignLeft} label="Text Direction" onClick={() => onCommand("textDirection")} />
      </RibbonGroup>
    </>
  );
}
