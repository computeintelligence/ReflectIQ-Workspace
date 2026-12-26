import { useState } from "react";
import { Clipboard, Copy, Paintbrush, Scissors } from "lucide-react";
import { Caption, Col, Item, Mini, MiniMenu, Row, Sep, Swatches } from "@/components/slides/studio/ui";
import { mix } from "@/lib/sheet/themes";
import { cn } from "@/lib/utils";

export const FONTS = ["Arial", "Calibri", "Cambria", "Courier New", "DM Sans", "Georgia", "Inter", "Tahoma", "Times New Roman", "Trebuchet MS", "Verdana"];
export const SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];
export const SUMS = [["SUM", "Sum"], ["AVERAGE", "Average"], ["COUNT", "Count numbers"], ["MAX", "Max"], ["MIN", "Min"]];
export const select = "h-[26px] rounded border border-[#d4d4d4] bg-white px-1.5 text-[13px] text-[#262626] outline-none focus-visible:ring-2 focus-visible:ring-[#217346]";
export const pick = (close, run, name, arg) => () => { close(); run(name, arg); };

// The four clipboard buttons that open every tab.
export function ClipGroup({ x }) {
  return (
    <>
      <Col className="mx-1.5 gap-1">
        <Row className="gap-1.5"><Mini icon={Copy} label="Copy (Ctrl+C)" onClick={() => x.copy(false)} /><Mini icon={Scissors} label="Cut (Ctrl+X)" onClick={() => x.copy(true)} /></Row>
        <Row className="gap-1.5"><Mini icon={Clipboard} label="Paste (Ctrl+V)" onClick={() => x.paste("all")} onContextMenu={(event) => { event.preventDefault(); x.pasteMenu(event); }} /><Mini icon={Paintbrush} label="Copy style" active={x.painting} onClick={() => x.run("paint")} /></Row>
      </Col>
      <Sep />
    </>
  );
}

export function ThemeSwatches({ theme, value, none, onPick }) {
  return (
    <div>
      <Caption>Theme colours</Caption>
      <div className="grid grid-cols-8 gap-1 px-2">
        {[0, 0.8, 0.6, 0.4].flatMap((share) => ["#ffffff", "#000000", ...theme.colors].map((color, i) => { const shade = i === 0 ? ["#ffffff", "#f2f2f2", "#d9d9d9", "#bfbfbf"][[0, 0.8, 0.6, 0.4].indexOf(share)] : i === 1 ? ["#000000", "#7f7f7f", "#595959", "#3f3f3f"][[0, 0.8, 0.6, 0.4].indexOf(share)] : mix(color, share); return <button key={`${share}${i}`} type="button" aria-label={`Theme colour ${shade}`} onMouseDown={(event) => event.preventDefault()} onClick={() => onPick(shade)} className={cn("h-5 rounded-sm border border-black/15 hover:scale-110", value === shade && "ring-2 ring-[#217346]")} style={{ background: shade }} />; }))}
      </div>
      <Swatches value={value} none={none} onPick={onPick} />
    </div>
  );
}

export const Colour = ({ icon: Icon, label, value, bar, onPick, none, theme }) => (
  <MiniMenu label={label} art={<span className="flex flex-col items-center"><Icon className="h-[15px] w-[15px]" strokeWidth={1.5} aria-hidden="true" /><i className="mt-px h-[3px] w-4" style={{ background: value || bar }} /></span>}>
    {(close) => <ThemeSwatches theme={theme} value={value} none={none} onPick={(color) => { onPick(color === "none" ? undefined : color); if (color === "none") close(); }} />}
  </MiniMenu>
);

const LINES = [["Thin", "1px solid"], ["Medium", "2px solid"], ["Thick", "3px solid"], ["Dashed", "1px dashed"], ["Dotted", "1px dotted"], ["Double", "3px double"]];
const EDGES = [["bottom", "Bottom borders"], ["top", "Top borders"], ["left", "Left borders"], ["right", "Right borders"], ["none", "No borders"], ["all", "All borders"], ["outside", "Outside borders"], ["inside", "Inside borders"]];
export function Borders({ run, icon }) {
  const [line, setLine] = useState("1px solid");
  const [colour, setColour] = useState("#000000");
  return (
    <MiniMenu icon={icon} label="Borders">
      {(close) => (
        <div className="w-[220px]">
          {EDGES.map(([where, name]) => <Item key={where} onClick={() => { run("borders", { where, line: `${line} ${colour}` }); close(); }}>{name}</Item>)}
          <Caption>Line</Caption>
          <div className="flex items-center gap-1 px-2 pb-1">
            <select aria-label="Line style" value={line} onChange={(event) => setLine(event.target.value)} className={cn(select, "flex-1")}>{LINES.map(([name, css]) => <option key={css} value={css}>{name}</option>)}</select>
            <input type="color" aria-label="Line colour" value={colour} onChange={(event) => setColour(event.target.value)} className="h-[26px] w-9 rounded border border-[#d4d4d4] bg-white p-0.5" />
          </div>
        </div>
      )}
    </MiniMenu>
  );
}

export function CellsMenu({ run, close }) {
  const go = (name, arg) => pick(close, run, name, arg);
  return (
    <div className="grid grid-cols-2 gap-x-1">
      {[["row", "Rows"], ["col", "Columns"]].map(([axis, name]) => (
        <div key={axis}>
          <Caption>{name}</Caption>
          <Item onClick={go("dialog", axis === "row" ? "height" : "width")}>{axis === "row" ? "Row height…" : "Column width…"}</Item>
          <Item onClick={go("fit", { axis })}>{axis === "row" ? "Autofit height" : "Autofit width"}</Item>
          <Item onClick={go("hide", axis)}>Hide</Item>
          <Item onClick={go("unhide", axis)}>Unhide nearby</Item>
        </div>
      ))}
    </div>
  );
}
