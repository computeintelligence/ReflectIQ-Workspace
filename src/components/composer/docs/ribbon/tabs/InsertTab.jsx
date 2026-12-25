import {
  Braces,
  CalendarClock,
  ChartColumn,
  ClipboardPaste,
  Copy,
  FilePlus,
  FileUp,
  Hash,
  ImagePlus,
  LayoutPanelTop,
  Link2,
  ListChecks,
  MessageSquarePlus,
  Paintbrush,
  Scissors,
  SeparatorHorizontal,
  Shapes,
  Sigma,
  Sparkles,
  Table2,
  TextCursorInput,
  Workflow,
  ALargeSmall,
  LayoutTemplate,
  Smile,
} from "lucide-react";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { RibbonButton, RibbonGroup, RibbonMenu, RibbonStack } from "../RibbonParts";
import TableMenu from "../menus/TableMenu";
import ShapeMenu from "../menus/ShapeMenu";
import SmartArtMenu from "../menus/SmartArtMenu";
import ChartMenu from "../menus/ChartMenu";
import AssetsMenu from "../menus/AssetsMenu";

const item = (label, onSelect) => (
  <DropdownMenuItem
    key={label}
    onSelect={onSelect}
    className="rounded-none px-3 py-[5px] text-[12px] text-[#333] focus:bg-[#F0F0F0]"
  >
    {label}
  </DropdownMenuItem>
);

const SYMBOLS = ["©", "®", "™", "§", "¶", "†", "‡", "•", "…", "–", "—", "€", "£", "¥", "±", "×", "÷", "≈", "≠", "≤", "≥", "°", "∞", "µ"];

const EQUATIONS = [
  { label: "Area of a circle", value: "A = πr²" },
  { label: "Quadratic formula", value: "x = (−b ± √(b² − 4ac)) / 2a" },
  { label: "Pythagorean theorem", value: "a² + b² = c²" },
  { label: "Compound interest", value: "A = P(1 + r/n)^(nt)" },
];

// The Insert tab: pages, tables, the illustration galleries, links, headers and
// footers, the text blocks, symbols and content controls.
export default function InsertTab({ onCommand }) {
  return (
    <>
      <RibbonGroup label="Clipboard">
        <RibbonButton icon={ClipboardPaste} label="Paste" onClick={() => onCommand("paste")} />
        <RibbonStack>
          <RibbonButton variant="small" icon={Scissors} label="Cut" onClick={() => onCommand("cut")} />
          <RibbonButton variant="small" icon={Copy} label="Copy" onClick={() => onCommand("copy")} />
          <RibbonButton variant="small" icon={Paintbrush} label="Format Painter" onClick={() => onCommand("paint")} />
        </RibbonStack>
      </RibbonGroup>

      <RibbonGroup label="Page">
        <RibbonButton icon={FilePlus} label="Blank Page" caret onClick={() => onCommand("blankPage")} />
        <RibbonMenu icon={SeparatorHorizontal} label="Breaks">
          {item("Page break", () => onCommand("blankPage"))}
          {item("Line break", () => onCommand("lineBreak"))}
          {item("Section break", () => onCommand("sectionBreak"))}
        </RibbonMenu>
      </RibbonGroup>

      <RibbonGroup label="Tables">
        <RibbonMenu icon={Table2} label="Table" panelClassName="rounded-[4px]">
          <TableMenu
            onPick={(rows, cols) => onCommand("table", { rows, cols })}
            onAction={(action) => onCommand(`table-${action}`)}
          />
        </RibbonMenu>
      </RibbonGroup>

      <RibbonGroup label="Illustrations">
        <RibbonButton icon={ImagePlus} label="Image" caret onClick={() => onCommand("image")} />
        <RibbonMenu icon={Shapes} label="Shape">
          <ShapeMenu onPick={(kind) => onCommand("shape", kind)} onSymbol={(symbol) => onCommand("insertText", symbol)} />
        </RibbonMenu>
        <RibbonMenu icon={Workflow} label="SmartArt">
          <SmartArtMenu onPick={(layout) => onCommand("smartart", layout)} />
        </RibbonMenu>
        <RibbonMenu icon={ChartColumn} label="Chart">
          <ChartMenu onPick={(kind) => onCommand("chart", kind)} />
        </RibbonMenu>
      </RibbonGroup>

      <RibbonGroup label="Assets">
        <RibbonMenu icon={Smile} label="Icons & Emoji" panelClassName="rounded-xl">
          <AssetsMenu onIcon={(url, name) => onCommand("insertIcon", { url, name })} onText={(text) => onCommand("insertText", text)} />
        </RibbonMenu>
      </RibbonGroup>

      <RibbonGroup label="Templates">
        <RibbonMenu icon={LayoutTemplate} label="Templates">
          {item("Document templates…", () => onCommand("docTemplates"))}
          {item("Page designs…", () => onCommand("templates"))}
        </RibbonMenu>
      </RibbonGroup>

      <RibbonGroup label="Links">
        <RibbonButton icon={MessageSquarePlus} label="Comment" onClick={() => onCommand("comment")} />
        <RibbonButton icon={Link2} label="Link" onClick={() => onCommand("link")} />
      </RibbonGroup>

      <RibbonGroup label="Header & Footer">
        <RibbonMenu icon={LayoutPanelTop} label="Header & Footer">
          {item("Edit the header", () => onCommand("headerFooter", "header"))}
          {item("Edit the footer", () => onCommand("headerFooter", "footer"))}
        </RibbonMenu>
        <RibbonMenu icon={Hash} label="Page Number">
          {item("Add page numbers", () => onCommand("pageNumber", true))}
          {item("Remove page numbers", () => onCommand("pageNumber", false))}
        </RibbonMenu>
      </RibbonGroup>

      <RibbonGroup label="Text">
        <RibbonButton icon={TextCursorInput} label="Text Box" onClick={() => onCommand("textbox")} />
        <RibbonMenu icon={Sparkles} label="Text Art">
          {item("Filled art", () => onCommand("textart", "filled"))}
          {item("Outline art", () => onCommand("textart", "outline"))}
          {item("Shadow art", () => onCommand("textart", "shadow"))}
        </RibbonMenu>
        <RibbonButton icon={ALargeSmall} label="Drop Cap" onClick={() => onCommand("dropcap")} />
        <RibbonButton icon={CalendarClock} label="Date & Time" onClick={() => onCommand("datetime")} />
        <RibbonButton icon={FileUp} label="Text from File" onClick={() => onCommand("textFromFile")} />
        <RibbonMenu icon={Braces} label="Field">
          {item("Current date", () => onCommand("field", "date"))}
          {item("Page number", () => onCommand("field", "page"))}
          {item("File name", () => onCommand("field", "file"))}
          {item("Author", () => onCommand("field", "author"))}
        </RibbonMenu>
      </RibbonGroup>

      <RibbonGroup label="Symbols">
        <RibbonMenu icon={Sigma} label="Equation" panelClassName="w-[236px]">
          {EQUATIONS.map((equation) => item(equation.label, () => onCommand("insertText", equation.value)))}
        </RibbonMenu>
        <RibbonMenu icon={Sparkles} label="Symbol" panelClassName="w-[212px]">
          <div className="grid grid-cols-8 gap-0.5 p-1.5">
            {SYMBOLS.map((symbol) => (
              <DropdownMenuItem
                key={symbol}
                onSelect={() => onCommand("insertText", symbol)}
                className="flex h-6 w-6 items-center justify-center rounded-[2px] p-0 text-[13px] focus:bg-[#EAF2FA]"
              >
                {symbol}
              </DropdownMenuItem>
            ))}
          </div>
          <DropdownMenuSeparator className="bg-[#E4E4E4]" />
          {item("More symbols…", () => onCommand("symbols"))}
        </RibbonMenu>
      </RibbonGroup>

      <RibbonGroup label="Controls">
        <RibbonMenu icon={ListChecks} label="Content Controls">
          {item("Plain text field", () => onCommand("contentControl", "text"))}
          {item("Check box", () => onCommand("contentControl", "check"))}
          {item("Date picker", () => onCommand("contentControl", "date"))}
          {item("Drop-down list", () => onCommand("contentControl", "list"))}
        </RibbonMenu>
      </RibbonGroup>
    </>
  );
}
