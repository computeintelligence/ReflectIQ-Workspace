import {
  AlignCenter,
  ArrowDown,
  ArrowUp,
  Columns3,
  Droplets,
  Frame,
  ListOrdered,
  PaintBucket,
  PilcrowLeft,
  RectangleHorizontal,
  RectangleVertical,
  SeparatorHorizontal,
  Square,
  Type,
  WrapText,
} from "lucide-react";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { RibbonButton, RibbonGroup, RibbonMenu, RibbonNumber, RibbonSwatches, menuItem as item } from "../RibbonParts";
import SizeMenu from "../menus/SizeMenu";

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
export default function LayoutTab({ prefs, marks = {}, onCommand }) {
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
          {item("Dividing line", () => onCommand("divider"))}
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
          {item("Picture on its own line", () => onCommand("wrapMode", null))}
          {item("Picture left, text beside it", () => onCommand("wrapMode", "left"))}
          {item("Picture right, text beside it", () => onCommand("wrapMode", "right"))}
        </RibbonMenu>
        <RibbonButton icon={ArrowUp} label="Move Up" onClick={() => onCommand("mediaMove", -1)} />
        <RibbonButton icon={ArrowDown} label="Move Down" onClick={() => onCommand("mediaMove", 1)} />
        <RibbonMenu icon={AlignCenter} label="Align">
          {item("Align left", () => onCommand("alignSelection", "left"))}
          {item("Center", () => onCommand("alignSelection", "center"))}
          {item("Align right", () => onCommand("alignSelection", "right"))}
          {item("Justify", () => onCommand("alignSelection", "justify"))}
        </RibbonMenu>
      </RibbonGroup>

      <RibbonGroup label="Background">
        <RibbonMenu icon={Droplets} label="Watermark">
          {WATERMARKS.map((mark) => item(mark, () => onCommand("prefs", { watermark: mark })))}
          <DropdownMenuSeparator className="bg-[#E4E4E4]" />
          {item("No watermark", () => onCommand("prefs", { watermark: "" }))}
        </RibbonMenu>
        <RibbonMenu icon={PaintBucket} label="Page Color">
          <RibbonSwatches colours={["#FFFFFF", "#FFFBEB", "#FEF3E7", "#FDF2F8", "#F5F3FF", "#EFF6FF", "#ECFDF5", "#F3F4F6"]} none="No colour" onPick={(pageColor) => onCommand("prefs", { pageColor })} />
        </RibbonMenu>
        <RibbonMenu icon={Frame} label="Borders">
          {item("No border", () => onCommand("prefs", { pageBorder: "" }))}
          {item("Thin line", () => onCommand("prefs", { pageBorder: "1px solid #6b7280" }))}
          {item("Thick line", () => onCommand("prefs", { pageBorder: "4px solid #1f2430" }))}
          {item("Double line", () => onCommand("prefs", { pageBorder: "5px double #1f2430" }))}
          {item("Blue line", () => onCommand("prefs", { pageBorder: "3px solid #2f5fb8" }))}
          {item("Dashed line", () => onCommand("prefs", { pageBorder: "2px dashed #6b7280" }))}
        </RibbonMenu>
        <RibbonButton icon={PilcrowLeft} label="Text Direction" active={marks.rtl} onClick={() => onCommand("textDirection")} />
      </RibbonGroup>
    </>
  );
}
