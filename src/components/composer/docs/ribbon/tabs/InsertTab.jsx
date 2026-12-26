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
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { EQUATIONS, SYMBOLS } from "@/components/slides/studio/presets";
import { PHOTOS } from "@/lib/design-kit";
import { BOX_LOOKS, LOOK_CSS, TEXT_ART_LOOKS } from "@/lib/doc-looks";
import { RibbonButton, RibbonGroup, RibbonMenu, RibbonStack, menuItem as item } from "../RibbonParts";
import TableMenu from "../menus/TableMenu";
import ShapeMenu from "../menus/ShapeMenu";
import SmartArtMenu from "../menus/SmartArtMenu";
import ChartMenu from "../menus/ChartMenu";
import AssetsMenu from "../menus/AssetsMenu";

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
        <RibbonButton icon={FilePlus} label="Page Break" onClick={() => onCommand("blankPage")} />
        <RibbonMenu icon={SeparatorHorizontal} label="Breaks">
          {item("Page break", () => onCommand("blankPage"))}
          {item("Line break", () => onCommand("lineBreak"))}
          {item("Dividing line", () => onCommand("divider"))}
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
        <RibbonMenu icon={ImagePlus} label="Image" panelClassName="w-[300px]">
          {item("From this device or a web address…", () => onCommand("image"))}
          <p className="px-3 pb-1 pt-2 text-[11px] font-semibold">Stock photos</p>
          <div className="grid max-h-[220px] grid-cols-4 gap-1 overflow-y-auto p-2 pt-0">
            {PHOTOS.map((photo) => (
              <DropdownMenuItem key={photo.id} onSelect={() => onCommand("insertIcon", { url: photo.url, name: photo.label, photo: true })} title={photo.label} aria-label={photo.label} className="h-12 cursor-pointer overflow-hidden rounded p-0 focus:ring-2 focus:ring-[#2F5FB8]">
                <img src={photo.url.replace("w=1600", "w=160")} alt="" loading="lazy" className="h-full w-full object-cover" />
              </DropdownMenuItem>
            ))}
          </div>
        </RibbonMenu>
        <RibbonMenu icon={Shapes} label="Shape">
          <ShapeMenu onPick={(kind) => onCommand("shape", kind)} onSymbol={(symbol) => onCommand("insertText", symbol)} />
        </RibbonMenu>
        <RibbonMenu icon={Workflow} label="SmartArt" panelClassName="max-w-[96vw]">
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
        <RibbonMenu icon={TextCursorInput} label="Text Box">
          {BOX_LOOKS.map((look) => item(look.name, () => onCommand("look", { id: look.id, sample: "Type your note here" })))}
        </RibbonMenu>
        <RibbonMenu icon={Sparkles} label="Text Art">
          <style>{LOOK_CSS}</style>
          <div className="grid w-[276px] grid-cols-3 gap-1 p-2">
            {TEXT_ART_LOOKS.map((look) => (
              <DropdownMenuItem key={look.id} title={look.name} aria-label={`${look.name} text art`} onSelect={() => onCommand("look", { id: look.id, sample: "Your text here" })} className="flex h-14 cursor-pointer items-center justify-center overflow-hidden rounded-md border border-[#E4E7EE] bg-[#F4F6FB] p-0 text-[10px] focus:border-[#2F5FB8]">
                <span data-look={look.id}>Abc</span>
              </DropdownMenuItem>
            ))}
          </div>
        </RibbonMenu>
        <RibbonButton icon={ALargeSmall} label="Drop Cap" onClick={() => onCommand("dropcap")} />
        <RibbonButton icon={CalendarClock} label="Date & Time" onClick={() => onCommand("datetime")} />
        <RibbonButton icon={FileUp} label="Text from File" onClick={() => onCommand("textFromFile")} />
        <RibbonMenu icon={Braces} label="Field">
          {item("Current date", () => onCommand("field", "date"))}
          {item("File name", () => onCommand("field", "file"))}
          {item("Author", () => onCommand("field", "author"))}
        </RibbonMenu>
      </RibbonGroup>

      <RibbonGroup label="Symbols">
        <RibbonMenu icon={Sigma} label="Equation" panelClassName="max-h-[60vh] w-[340px] overflow-y-auto py-1">
          {EQUATIONS.map(([name, text]) => (
            <DropdownMenuItem key={name} onSelect={() => onCommand("insertText", text)} className="flex justify-between gap-3 rounded-none px-3 py-[5px] focus:bg-[#F0F0F0]">
              <span className="font-serif text-[14px]">{text}</span>
              <span className="shrink-0 text-[11px] text-[#6B6B6B]">{name}</span>
            </DropdownMenuItem>
          ))}
        </RibbonMenu>
        <RibbonMenu icon={Sparkles} label="Symbol" panelClassName="w-[300px]">
          <div className="grid max-h-[50vh] grid-cols-10 gap-0.5 overflow-y-auto p-1.5">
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
        </RibbonMenu>
      </RibbonGroup>

      <RibbonGroup label="Lists">
        <RibbonButton icon={ListChecks} label="Checklist" onClick={() => onCommand("checklist")} />
      </RibbonGroup>
    </>
  );
}
