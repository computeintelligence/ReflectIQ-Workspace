import { useState } from "react";
import {
  AlignCenter, AlignHorizontalSpaceAround, AlignLeft, AlignRight, AlignVerticalJustifyCenter, AlignVerticalJustifyEnd, AlignVerticalJustifyStart, ArrowDownAZ, ArrowDownZA, BarChart3, Bold, Bot, Brush, Calculator, CalendarDays, CheckSquare, ClipboardPaste, Copy, DollarSign, Eraser, FileInput, FilePlus2, FileSpreadsheet, FileText, Filter, FilterX, FlaskConical, Grid2x2, Grid3x3, Heading, Image as ImageIcon, IndentDecrease, IndentIncrease, Italic, Lightbulb, Link2, ListChecks, ListTree, Lock, LockOpen, MessageSquareText, Network, Paintbrush, PaintBucket, Percent, Printer, Redo2, RefreshCw, Rows3, Scissors, Search, Shapes, Sigma, Snowflake, SplitSquareHorizontal, Strikethrough, Table2, TableProperties, Tags, TextCursorInput, TextSearch, Trash2, Type, Underline, Undo2, WandSparkles, WrapText,
} from "lucide-react";
import { Big, BigMenu, Caption, Col, Item, Mini, MiniMenu, Row, Sep, Swatches } from "@/components/slides/studio/ui";
import { SMART_GROUPS, SMART_LAYOUTS, newSmartArt, smartArtSvg } from "@/lib/smart-art";
import { CHART_KINDS } from "@/lib/sheet/charts";
import { FORMATS, REGIONS, formatName, formatValue } from "@/lib/sheet/format";
import { CATEGORIES, FUNCTIONS } from "@/lib/sheet/functions";
import { SHEET_SHAPES } from "@/lib/sheet/objects";
import { SHAPES } from "@/lib/deck/shapes";
import { CELL_LOOKS } from "./useSheetActions";
import { cn } from "@/lib/utils";

const TABS = ["File", "Home", "Insert", "Formulas", "Data", "View", "AI Tools"];
const FONTS = ["Arial", "Calibri", "Cambria", "Courier New", "DM Sans", "Georgia", "Inter", "Tahoma", "Times New Roman", "Trebuchet MS", "Verdana"];
const SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36, 48];
const LINES = [["Thin", "1px solid"], ["Thick", "2px solid"], ["Dashed", "1px dashed"], ["Dotted", "1px dotted"], ["Double", "3px double"]];
const EDGES = [["all", "All borders"], ["outside", "Outside"], ["inside", "Inside"], ["top", "Top"], ["bottom", "Bottom"], ["left", "Left"], ["right", "Right"], ["none", "No border"]];
const select = "h-[26px] rounded border border-[#d4d4d4] bg-white px-1 text-[12px] text-[#262626] outline-none focus-visible:ring-2 focus-visible:ring-[#2b66d4]";
const SMART_TILES = SMART_LAYOUTS.map((layout) => ({ ...layout, svg: smartArtSvg(newSmartArt(layout.id)) }));

const Colour = ({ icon: Icon, label, value, bar, onPick, none }) => (
  <MiniMenu label={label} art={<span className="flex flex-col items-center"><Icon className="h-[15px] w-[15px]" strokeWidth={1.5} aria-hidden="true" /><i className="mt-px h-[3px] w-4 rounded-sm border border-black/10" style={{ background: value || bar }} /></span>}>
    {(close) => <Swatches value={value} none={none} onPick={(color) => { onPick(color === "none" ? undefined : color); if (!/^#/.test(color) || color.length !== 7) close(); }} />}
  </MiniMenu>
);

function Borders({ run }) {
  const [line, setLine] = useState("1px solid");
  const [colour, setColour] = useState("#1f2430");
  return (
    <MiniMenu icon={Grid2x2} label="Borders">
      {(close) => (
        <div className="w-[220px]">
          <Caption>Line</Caption>
          <div className="flex items-center gap-1 px-2 pb-1">
            <select aria-label="Line style" value={line} onChange={(event) => setLine(event.target.value)} className={cn(select, "flex-1")}>{LINES.map(([name, css]) => <option key={css} value={css}>{name}</option>)}</select>
            <input type="color" aria-label="Line colour" value={colour} onChange={(event) => setColour(event.target.value)} className="h-[26px] w-9 rounded border border-[#d4d4d4] bg-white p-0.5" />
          </div>
          {EDGES.map(([where, name]) => <Item key={where} onClick={() => { run("borders", { where, line: `${line} ${colour}` }); close(); }}>{name}</Item>)}
        </div>
      )}
    </MiniMenu>
  );
}

function SmartArtGallery({ onPick }) {
  const [group, setGroup] = useState("All");
  return (
    <div className="w-[min(540px,92vw)]">
      <div className="flex gap-1 overflow-x-auto border-b border-[#e4e4e4] pb-1.5 no-scrollbar" role="group" aria-label="SmartArt type">
        {["All", ...SMART_GROUPS].map((name) => <button key={name} type="button" aria-pressed={group === name} onClick={() => setGroup(name)} className={cn("h-7 shrink-0 rounded-md px-2.5 text-[12px]", group === name ? "bg-[#eaf0fb] font-semibold text-[#264e9b]" : "hover:bg-[#f1f3f7]")}>{name}</button>)}
      </div>
      <div className="grid grid-cols-2 gap-1.5 pt-1.5 sm:grid-cols-4">
        {SMART_TILES.filter((tile) => group === "All" || tile.group === group).map((tile) => (
          <button key={tile.id} type="button" onClick={() => onPick(tile.id)} className="flex flex-col items-center gap-1 rounded-md border border-[#e4e7ee] p-1.5 hover:border-[#2f5fb8] hover:bg-[#eaf0fb]">
            <span aria-hidden="true" className="flex h-[60px] w-full items-center justify-center overflow-hidden bg-white [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: tile.svg }} />
            <span className="text-center text-[11px] leading-tight">{tile.name}</span>
          </button>
        ))}
      </div>
      <p className="px-1 pt-2 text-[11px] text-[#5b6475]">Select cells with text first to turn them into the diagram.</p>
    </div>
  );
}

const pick = (close, run, name, arg) => () => { run(name, arg); close(); };

/* ---------- the tabs ---------- */

function FileTab({ run, onNew, onOpen, onExcel, onCsv, onPrint, region }) {
  return (
    <>
      <Big icon={FilePlus2} label="New from|template" onClick={onNew} />
      <Big icon={FileInput} label="Open Excel|or CSV" onClick={onOpen} />
      <Sep />
      <Big icon={FileSpreadsheet} label="Download|Excel" onClick={onExcel} />
      <Big icon={FileText} label="Download|CSV" onClick={onCsv} />
      <Big icon={Printer} label="Print|or PDF" onClick={onPrint} />
      <Sep />
      <Col className="justify-center gap-1">
        <label className="flex items-center gap-2 text-[12px] text-[#333]">Dates and currency
          <select value={region} onChange={(event) => run("region", event.target.value)} className={cn(select, "w-[150px]")}>{REGIONS.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
        </label>
      </Col>
    </>
  );
}

function HomeTab({ run, s, format, region, canUndo, canRedo, painting, onCopy, onCut, onPaste, hasFilter, sample }) {
  const shown = formatName(format, region);
  return (
    <>
      <Col><Mini icon={Undo2} label="Undo (Ctrl+Z)" disabled={!canUndo} onClick={() => run("undo")} /><Mini icon={Redo2} label="Redo (Ctrl+Y)" disabled={!canRedo} onClick={() => run("redo")} /></Col>
      <Sep />
      <BigMenu icon={ClipboardPaste} label="Paste">
        {(close) => [["all", "Paste"], ["values", "Values only"], ["formulas", "Formulas only"], ["formats", "Formatting only"], ["turned", "Swap rows and columns"]].map(([mode, name]) => <Item key={mode} onClick={() => { onPaste(mode); close(); }}>{name}</Item>)}
      </BigMenu>
      <Col><Row><Mini icon={Scissors} label="Cut (Ctrl+X)" onClick={onCut} /><Mini icon={Copy} label="Copy (Ctrl+C)" onClick={onCopy} /></Row><Row><Mini icon={Paintbrush} label="Copy formatting to the next selection" active={painting} onClick={() => run("paint")} />
        <MiniMenu icon={Eraser} label="Clear">{(close) => [["values", "Contents"], ["styles", "Formatting"], ["all", "Everything"]].map(([what, name]) => <Item key={what} onClick={pick(close, run, "clear", what)}>{name}</Item>)}</MiniMenu></Row></Col>
      <Sep />
      <Col>
        <Row>
          <select aria-label="Font" value={s.font || "Arial"} onChange={(event) => run("style", { font: event.target.value === "Arial" ? undefined : event.target.value })} className={cn(select, "w-[112px]")}>{[...new Set([...FONTS, s.font].filter(Boolean))].map((font) => <option key={font}>{font}</option>)}</select>
          <select aria-label="Font size" value={s.size || 10} onChange={(event) => run("style", { size: Number(event.target.value) === 10 ? undefined : Number(event.target.value) })} className={cn(select, "w-[52px]")}>{[...new Set([...SIZES, Number(s.size) || 10])].sort((a, b) => a - b).map((size) => <option key={size}>{size}</option>)}</select>
          <Mini label="Larger text" onClick={() => run("size", 1)}><Type className="h-4 w-4" aria-hidden="true" />+</Mini>
          <Mini label="Smaller text" onClick={() => run("size", -1)}><Type className="h-3 w-3" aria-hidden="true" />−</Mini>
        </Row>
        <Row>
          <Mini icon={Bold} label="Bold (Ctrl+B)" active={Boolean(s.b)} onClick={() => run("toggle", "b")} />
          <Mini icon={Italic} label="Italic (Ctrl+I)" active={Boolean(s.i)} onClick={() => run("toggle", "i")} />
          <Mini icon={Underline} label="Underline (Ctrl+U)" active={Boolean(s.u)} onClick={() => run("toggle", "u")} />
          <Mini icon={Strikethrough} label="Strikethrough" active={Boolean(s.st)} onClick={() => run("toggle", "st")} />
          <Borders run={run} />
          <Colour icon={PaintBucket} label="Fill colour" value={s.bg} bar="#ffffff" none="No fill" onPick={(bg) => run("style", { bg })} />
          <Colour icon={Type} label="Text colour" value={s.color} bar="#1f2430" none="Automatic" onPick={(color) => run("style", { color })} />
        </Row>
      </Col>
      <Sep />
      <Col>
        <Row>
          {[["top", AlignVerticalJustifyStart, "Align top"], ["middle", AlignVerticalJustifyCenter, "Align middle"], ["bottom", AlignVerticalJustifyEnd, "Align bottom"]].map(([va, icon, label]) => <Mini key={va} icon={icon} label={label} active={(s.va || "bottom") === va} onClick={() => run("style", { va: va === "bottom" ? undefined : va })} />)}
          <Mini icon={WrapText} label="Wrap text" active={Boolean(s.wrap)} onClick={() => run("toggle", "wrap")} />
          <MiniMenu label="Turn text" text="⟳">{(close) => [[0, "Level"], [45, "Tilt up"], [-45, "Tilt down"], [90, "Straight up"], [-90, "Straight down"]].map(([rot, name]) => <Item key={rot} active={(s.rot || 0) === rot} onClick={pick(close, run, "style", { rot: rot || undefined })}>{name}</Item>)}</MiniMenu>
        </Row>
        <Row>
          {[["left", AlignLeft], ["center", AlignCenter], ["right", AlignRight]].map(([align, icon]) => <Mini key={align} icon={icon} label={`Align ${align === "center" ? "centre" : align}`} active={s.align === align} onClick={() => run("style", { align: s.align === align ? undefined : align })} />)}
          <Mini icon={IndentDecrease} label="Less indent" onClick={() => run("indent", -1)} />
          <Mini icon={IndentIncrease} label="More indent" onClick={() => run("indent", 1)} />
        </Row>
      </Col>
      <BigMenu icon={AlignHorizontalSpaceAround} label="Merge">
        {(close) => [["toggle", "Merge and centre"], ["all", "Merge"], ["across", "Merge each row"], ["none", "Unmerge"]].map(([mode, name]) => <Item key={mode} onClick={pick(close, run, "merge", mode)}>{name}</Item>)}
      </BigMenu>
      <Sep />
      <Col>
        <select aria-label="Number format" value={shown} onChange={(event) => (event.target.value === "custom" ? run("dialog", "format") : run("format", event.target.value))} className={cn(select, "w-[136px]")}>
          {FORMATS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          <option value="custom">Custom…</option>
        </select>
        <Row>
          <Mini icon={DollarSign} label="Currency" onClick={() => run("format", "currency")} />
          <Mini icon={Percent} label="Percent" onClick={() => run("format", "percent")} />
          <Mini label="Thousands separator" onClick={() => run("format", "#,##0")}><b className="text-[13px]">,</b></Mini>
          <Mini label="Fewer decimal places" onClick={() => run("decimals", -1)}><span className="text-[11px]">.0←</span></Mini>
          <Mini label="More decimal places" onClick={() => run("decimals", 1)}><span className="text-[11px]">.00→</span></Mini>
        </Row>
      </Col>
      <span className="hidden max-w-[110px] truncate self-center px-1 text-[11px] text-[#5b6475] 2xl:block">{typeof sample === "number" ? formatValue(sample, format, region).text : ""}</span>
      <Sep />
      <Big icon={Paintbrush} label="Colour|rules" onClick={() => run("panel", "rules")} />
      <BigMenu icon={Table2} label="Table|style">
        {(close) => [["blue", "Blue", "#2f5fb8"], ["green", "Green", "#15803d"], ["violet", "Violet", "#6d28d9"], ["amber", "Amber", "#b45309"], ["grey", "Grey", "#374151"]].map(([id, name, colour]) => <Item key={id} onClick={pick(close, run, "table", id)}><span className="flex items-center gap-2"><i className="h-4 w-7 rounded-sm" style={{ background: colour }} />{name}</span></Item>)}
      </BigMenu>
      <BigMenu icon={Brush} label="Cell|styles" className="w-[220px]">
        {(close) => <div className="grid grid-cols-2 gap-1">{Object.entries(CELL_LOOKS).map(([id, look]) => <button key={id} type="button" onClick={pick(close, run, "look", id)} className="h-8 truncate rounded border border-[#e2e5ec] px-2 text-[12px] capitalize hover:border-[#2f5fb8]" style={{ background: look.bg, color: look.color, fontWeight: look.b ? 700 : 400, fontStyle: look.i ? "italic" : undefined, borderBottom: look.bb }}>{id}</button>)}</div>}
      </BigMenu>
      <Sep />
      <BigMenu icon={Rows3} label="Rows &|columns">
        {(close) => <CellsMenu run={run} close={close} />}
      </BigMenu>
      <BigMenu icon={Sigma} label="Sum">
        {(close) => [["SUM", "Sum"], ["AVERAGE", "Average"], ["COUNT", "Count numbers"], ["MAX", "Largest"], ["MIN", "Smallest"]].map(([fn, name]) => <Item key={fn} hint={fn === "SUM" ? "Alt+=" : undefined} onClick={pick(close, run, "autoSum", fn)}>{name}</Item>)}
      </BigMenu>
      <Col><Row><Mini icon={ArrowDownAZ} label="Sort smallest first" onClick={() => run("sort", false)} /><Mini icon={ArrowDownZA} label="Sort largest first" onClick={() => run("sort", true)} /></Row><Row><Mini icon={Filter} label="Filter" active={hasFilter} onClick={() => run("filter")} /><Mini icon={Search} label="Find and replace (Ctrl+F)" onClick={() => run("panel", "find")} /></Row></Col>
    </>
  );
}

function CellsMenu({ run, close }) {
  const go = (name, arg) => pick(close, run, name, arg);
  return (
    <div className="grid grid-cols-2 gap-x-1">
      {[["row", "Rows", "above", "below"], ["col", "Columns", "left", "right"]].map(([axis, name, before, after]) => (
        <div key={axis}>
          <Caption>{name}</Caption>
          <Item onClick={go("insert", { axis })}>Insert {before}</Item>
          <Item onClick={go("insert", { axis, side: "after" })}>Insert {after}</Item>
          <Item onClick={go("remove", axis)}>Delete</Item>
          <Item onClick={go("hide", axis)}>Hide</Item>
          <Item onClick={go("unhide", axis)}>Unhide nearby</Item>
          <Item onClick={go("fit", { axis })}>Fit to contents</Item>
          <Item onClick={go("dialog", axis === "row" ? "height" : "width")}>{axis === "row" ? "Set height…" : "Set width…"}</Item>
        </div>
      ))}
    </div>
  );
}

function InsertTab({ run, onPicture }) {
  return (
    <>
      <Big icon={TableProperties} label="Summary|table" onClick={() => run("panel", "newPivot")} />
      <Sep />
      <BigMenu icon={BarChart3} label="Chart" className="w-[230px]">
        {(close) => <><Caption>Chart the table you are in</Caption>{CHART_KINDS.map((kind) => <Item key={kind.id} onClick={pick(close, run, "chart", kind.id)}>{kind.name}</Item>)}</>}
      </BigMenu>
      <BigMenu icon={Network} label="SmartArt">{(close) => <SmartArtGallery onPick={(id) => { run("smartart", id); close(); }} />}</BigMenu>
      <BigMenu icon={Shapes} label="Shapes">
        {(close) => (
          <div className="w-[290px]">
            {[...new Set(SHEET_SHAPES.map((shape) => shape.group))].map((group) => (
              <div key={group}>
                <Caption>{group}</Caption>
                <div className="grid grid-cols-7 gap-1 px-1">{SHEET_SHAPES.filter((shape) => shape.group === group).map((shape) => <button key={shape.id} type="button" aria-label={shape.name} title={shape.name} onClick={pick(close, run, "shape", shape.id)} className="flex h-9 items-center justify-center rounded hover:bg-[#ececec]"><svg width="24" height="20" viewBox="-1 -1 26 22" aria-hidden="true"><path d={SHAPES[shape.id].d(24, 20)} fill="#eaf0fb" stroke="#2f5fb8" strokeWidth="1.3" /></svg></button>)}</div>
              </div>
            ))}
          </div>
        )}
      </BigMenu>
      <Big icon={ImageIcon} label="Picture" onClick={onPicture} />
      <Sep />
      <Big icon={Link2} label="Link" onClick={() => run("dialog", "link")} />
      <Big icon={MessageSquareText} label="Note" onClick={() => run("dialog", "note")} />
      <Big icon={CheckSquare} label="Checkbox" onClick={() => run("addCheck", { type: "checkbox" })} />
      <Big icon={ListChecks} label="Dropdown" onClick={() => run("panel", "checks")} />
      <BigMenu icon={CalendarDays} label="Date|and time">{(close) => <><Item hint="Ctrl+;" onClick={pick(close, run, "stamp", "date")}>Today&apos;s date</Item><Item hint="Ctrl+Shift+;" onClick={pick(close, run, "stamp", "time")}>The time now</Item></>}</BigMenu>
    </>
  );
}

function FormulasTab({ run, onFunction, view, errors }) {
  return (
    <>
      <Big icon={Calculator} label="All|functions" onClick={() => run("panel", "functions")} />
      <BigMenu icon={Sigma} label="Sum">{(close) => [["SUM", "Sum"], ["AVERAGE", "Average"], ["COUNT", "Count numbers"], ["MAX", "Largest"], ["MIN", "Smallest"]].map(([fn, name]) => <Item key={fn} onClick={pick(close, run, "autoSum", fn)}>{name}</Item>)}</BigMenu>
      <Sep />
      {CATEGORIES.map((category) => (
        <BigMenu key={category} icon={{ Maths: FlaskConical, Logic: ListTree, Text: TextCursorInput, Dates: CalendarDays, Lookup: TextSearch, Finance: DollarSign, Statistics: BarChart3, Checks: CheckSquare }[category]} label={category} className="w-[280px]">
          {(close) => FUNCTIONS.filter((item) => item.category === category).map((item) => <Item key={item.name} title={item.hint} onClick={() => { onFunction(item.name); close(); }}><b className="font-semibold">{item.name}</b><span className="block text-[11px] leading-snug text-[#5b6475]">{item.hint}</span></Item>)}
        </BigMenu>
      ))}
      <Sep />
      <Big icon={Tags} label="Named|ranges" onClick={() => run("panel", "names")} />
      <Big icon={TextSearch} label="Show|formulas" active={view.formulas} onClick={() => run("formulas")} />
      <Big icon={Lightbulb} label={`Check for|errors${errors ? ` (${errors})` : ""}`} onClick={() => run("panel", "errors")} />
    </>
  );
}

function DataTab({ run, hasFilter }) {
  return (
    <>
      <Big icon={ArrowDownAZ} label="Smallest|first" onClick={() => run("sort", false)} />
      <Big icon={ArrowDownZA} label="Largest|first" onClick={() => run("sort", true)} />
      <Big icon={ListTree} label="Custom|sort" onClick={() => run("panel", "sort")} />
      <Sep />
      <Big icon={Filter} label="Filter" active={hasFilter} onClick={() => run("filter")} />
      <Col><Mini icon={RefreshCw} label="Apply the filter again" disabled={!hasFilter} onClick={() => run("refilter")} /><Mini icon={FilterX} label="Clear the filter" disabled={!hasFilter} onClick={() => run("clearFilter")} /></Col>
      <Sep />
      <Big icon={ListChecks} label="Entry|rules" onClick={() => run("panel", "checks")} />
      <Big icon={Trash2} label="Remove|repeats" onClick={() => run("dedupe")} />
      <BigMenu icon={SplitSquareHorizontal} label="Split|text">{(close) => [[",", "At commas"], [" ", "At spaces"], [";", "At semicolons"], ["-", "At dashes"], ["/", "At slashes"], ["\n", "At line breaks"]].map(([by, name]) => <Item key={name} onClick={pick(close, run, "split", by)}>{name}</Item>)}</BigMenu>
      <BigMenu icon={WandSparkles} label="Tidy|text">{(close) => [["trim", "Remove extra spaces"], ["proper", "Capitalise Each Word"], ["upper", "UPPERCASE"], ["lower", "lowercase"]].map(([how, name]) => <Item key={how} onClick={pick(close, run, "tidy", how)}>{name}</Item>)}</BigMenu>
      <Sep />
      <Big icon={TableProperties} label="Summary|table" onClick={() => run("panel", "newPivot")} />
      <Big icon={Paintbrush} label="Colour|rules" onClick={() => run("panel", "rules")} />
    </>
  );
}

function ViewTab({ run, view, sheet, s }) {
  return (
    <>
      <BigMenu icon={Snowflake} label="Freeze">
        {(close) => [["row", "Top row"], ["col", "First column"], ["here", "Above and left of this cell"], ["none", "Unfreeze"]].map(([kind, name]) => <Item key={kind} onClick={pick(close, run, "freeze", kind)}>{name}</Item>)}
      </BigMenu>
      <Sep />
      <Big icon={Grid3x3} label="Gridlines" active={sheet.gridlines !== false} onClick={() => run("gridlines")} />
      <Big icon={Heading} label="Headings" active={view.headings} onClick={() => run("headings")} />
      <Big icon={TextSearch} label="Show|formulas" active={view.formulas} onClick={() => run("formulas")} />
      <Sep />
      <BigMenu icon={Search} label={`Zoom|${Math.round(view.zoom * 100)}%`}>{(close) => [0.5, 0.75, 0.9, 1, 1.25, 1.5, 2].map((zoom) => <Item key={zoom} active={view.zoom === zoom} onClick={pick(close, run, "zoom", zoom)}>{zoom * 100}%</Item>)}</BigMenu>
      <Sep />
      <Big icon={sheet.locked ? Lock : LockOpen} label={sheet.locked ? "Unprotect|sheet" : "Protect|sheet"} active={Boolean(sheet.locked)} onClick={() => run("protect")} />
      <Big icon={LockOpen} label="Can be|edited" active={Boolean(s.open)} title="Cells marked this way stay editable on a protected sheet" onClick={() => run("openCells")} />
    </>
  );
}

function AiTab({ run, onAsk, busy }) {
  return (
    <>
      <Big icon={Bot} label="Ask about|this sheet" onClick={() => run("panel", "ai")} />
      <Sep />
      {[["formula", Calculator, "Write a|formula"], ["explain", Lightbulb, "Explain|formula"], ["insights", BarChart3, "Find|insights"], ["fix", WandSparkles, "Clean up|data"], ["table", Table2, "Make a|table"], ["smartart", Network, "SmartArt|from cells"]].map(([task, icon, label]) => <Big key={task} icon={icon} label={label} disabled={busy} onClick={() => onAsk(task)} />)}
    </>
  );
}

const BODIES = { File: FileTab, Home: HomeTab, Insert: InsertTab, Formulas: FormulasTab, Data: DataTab, View: ViewTab, "AI Tools": AiTab };

export default function SheetRibbon({ left, right, ...rest }) {
  const [tab, setTab] = useState("Home");
  const Body = BODIES[tab];
  return (
    <div className="shrink-0 select-none bg-white text-[#262626]">
      <div className="flex min-h-11 items-center gap-1 border-b border-[#e7e9ee] px-2 max-lg:flex-wrap max-lg:py-1">
        {left}
        <div role="tablist" aria-label="Tools" className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto no-scrollbar max-lg:order-last max-lg:basis-full">
          {TABS.map((name) => (
            <button key={name} type="button" role="tab" aria-selected={tab === name} onMouseDown={(event) => event.preventDefault()} onClick={() => setTab(name)} className={cn("h-7 shrink-0 whitespace-nowrap rounded-md px-2.5 text-[12.5px] transition-colors", tab === name ? "bg-[#eaf0fb] font-semibold text-[#264e9b]" : "text-[#4b5262] hover:bg-[#f1f3f7]")}>{name}</button>
          ))}
        </div>
        {right}
      </div>
      <div role="tabpanel" aria-label={tab} className="flex h-[76px] items-stretch gap-0.5 overflow-x-auto overflow-y-hidden border-b border-[#dfe3ea] px-2">
        <Body {...rest} />
      </div>
    </div>
  );
}
