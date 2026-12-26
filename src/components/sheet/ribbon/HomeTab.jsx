import { AlignCenter, AlignJustify, AlignLeft, AlignRight, ArrowDownAZ, ArrowUpAZ, Baseline, Bold, ChevronDown, Eraser, FilterX, Filter, Grid2x2, Italic, PaintBucket, Percent, Pilcrow, Sigma, Strikethrough, Tag, Underline, WrapText } from "lucide-react";
import { BigMenu, Caption, Col, Item, Mini, MiniMenu, Pop, Row, Sep } from "@/components/slides/studio/ui";
import { FORMATS, formatName, regionOf } from "@/lib/sheet/format";
import { cellStyles, mix } from "@/lib/sheet/themes";
import { cn } from "@/lib/utils";
import { Sym } from "./art";
import { Borders, CellsMenu, Colour, FONTS, SIZES, SUMS, pick, select } from "./shared";

const VAlign = ({ at }) => <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><rect x="2.500" y="1.500" width="13" height="15" rx="1.500" /><path d={{ top: "M5 5h8M5 7.500h8", middle: "M5 7.800h8M5 10.300h8", bottom: "M5 10.500h8M5 13h8" }[at]} /></svg>;
const Money = () => <svg width="18" height="14" viewBox="0 0 18 14" fill="none" stroke="currentColor" strokeWidth="1.300" aria-hidden="true"><rect x="1" y="2" width="16" height="10" rx="1" /><circle cx="9" cy="7" r="2.300" /></svg>;

function StyleGallery({ x }) {
  const all = cellStyles(x.theme.colors);
  const chip = ([name, look], close) => (
    <button key={name} type="button" title={name} onMouseDown={(event) => event.preventDefault()} onClick={() => { x.run("look", name); close?.(); }} className="h-[21px] truncate border border-[#d9d9d9] px-1.5 text-left text-[13px] leading-[19px] hover:border-[#217346]" style={{ background: look.bg || "#fff", color: look.color || "#262626", fontWeight: look.b ? 700 : 400, fontStyle: look.i ? "italic" : undefined, borderBottom: look.bb }}>{name}</button>
  );
  const plain = !x.s.bg && !x.s.color && !x.s.b;
  return (
    <div className="mx-1 flex h-[52px] shrink-0 self-center rounded border border-[#d9d9d9] bg-white">
      <div className="flex w-[108px] flex-col justify-between p-[3px]">
        <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => x.run("look", "Normal")} className={cn("h-[23px] truncate px-1.5 text-left text-[13px]", plain ? "border-2 border-[#3b72d9]" : "border border-transparent hover:border-[#c9c9c9]")}>Normal</button>
        <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => x.run("look", "Neutral")} className="h-[20px] truncate bg-[#ffeb9c] px-1.5 text-left text-[13px] leading-[20px] text-[#9c5700]">Neutral</button>
      </div>
      <Pop align="end" trigger={<button type="button" aria-label="All cell styles" title="All cell styles" className="flex w-[26px] items-center justify-center border-l border-[#d9d9d9] hover:bg-[#f1f1f1]"><ChevronDown className="h-4 w-4" aria-hidden="true" /></button>}>
        {(close) => <div className="w-[min(640px,92vw)]">{all.map(([title, list]) => <div key={title}><Caption>{title}</Caption><div className="grid grid-cols-3 gap-1 px-1 sm:grid-cols-6">{list.map((item) => chip(item, close))}</div></div>)}</div>}
      </Pop>
    </div>
  );
}

function NamesMenu({ x, close }) {
  const names = Object.keys(x.doc.names);
  return <><Item onClick={() => { x.run("panel", "names"); close(); }}>Define a name…</Item><Item onClick={() => { x.run("panel", "names"); close(); }}>Name manager</Item>{names.length > 0 && <Caption>Use in formula</Caption>}{names.slice(0, 30).map((name) => <Item key={name} onClick={() => { x.useName(name); close(); }}>{name}</Item>)}</>;
}
export { NamesMenu };

export default function HomeTab({ x }) {
  const { run, s, format, region, sheet } = x;
  const money = regionOf(region).currency;
  return (
    <>
      <Col className="mx-1 gap-1">
        <Row className="gap-1">
          <select aria-label="Font" value={s.font || "Calibri"} onChange={(event) => run("style", { font: event.target.value === "Calibri" ? undefined : event.target.value })} className={cn(select, "w-[130px]")}>{[...new Set([...FONTS, s.font].filter(Boolean))].map((font) => <option key={font}>{font}</option>)}</select>
          <select aria-label="Font size" value={s.size || 11} onChange={(event) => run("style", { size: Number(event.target.value) === 11 ? undefined : Number(event.target.value) })} className={cn(select, "w-[46px]")}>{[...new Set([...SIZES, Number(s.size) || 11])].sort((a, b) => a - b).map((size) => <option key={size}>{size}</option>)}</select>
          <Mini label="Larger text" onClick={() => run("size", 1)}><span className="text-[16px]">A</span><sup className="text-[9px]">^</sup></Mini>
          <Mini label="Smaller text" onClick={() => run("size", -1)}><span className="text-[13px]">A</span><sup className="text-[8px]">⌄</sup></Mini>
          <MiniMenu label="Change case" art={<span className="text-[14px]">A<small className="text-[10px]">A</small></span>}>{(close) => [["sentence", "Sentence case."], ["lower", "lowercase"], ["upper", "UPPERCASE"], ["proper", "Capitalize Each Word"], ["toggle", "tOGGLE cASE"], ["trim", "Remove extra spaces"]].map(([how, name]) => <Item key={how} onClick={pick(close, run, "tidy", how)}>{name}</Item>)}</MiniMenu>
        </Row>
        <Row className="gap-1">
          <Mini icon={Bold} label="Bold (Ctrl+B)" active={Boolean(s.b)} onClick={() => run("toggle", "b")} />
          <Mini icon={Italic} label="Italic (Ctrl+I)" active={Boolean(s.i)} onClick={() => run("toggle", "i")} />
          <Mini icon={Underline} label="Underline (Ctrl+U)" active={Boolean(s.u)} onClick={() => run("toggle", "u")} />
          <Mini icon={Strikethrough} label="Strikethrough" active={Boolean(s.st)} onClick={() => run("toggle", "st")} />
          <MiniMenu label="Subscript or superscript" art={<span className="text-[14px]">A<sub className="text-[9px]">1</sub></span>}>{(close) => [["sup", "Superscript"], ["sub", "Subscript"]].map(([pos, name]) => <Item key={pos} active={s.pos === pos} onClick={pick(close, run, "style", { pos: s.pos === pos ? undefined : pos })}>{name}</Item>)}</MiniMenu>
          <Colour icon={Baseline} label="Font colour" value={s.color} bar="#e00000" none="Automatic" theme={x.theme} onPick={(color) => run("style", { color })} />
          <Colour icon={PaintBucket} label="Fill colour" value={s.bg} bar="#ffff00" none="No fill" theme={x.theme} onPick={(bg) => run("style", { bg })} />
          <Borders run={run} icon={Grid2x2} />
        </Row>
      </Col>
      <Sep />
      <Col className="mx-1 gap-1">
        <Row className="gap-1">
          {["top", "middle", "bottom"].map((va) => <Mini key={va} label={`Align ${va}`} active={(s.va || "bottom") === va} onClick={() => run("style", { va: va === "bottom" ? undefined : va })}><VAlign at={va} /></Mini>)}
          <Mini icon={WrapText} label="Wrap text" active={Boolean(s.wrap)} onClick={() => run("toggle", "wrap")} />
          <MiniMenu label="Text orientation" art={<Sym id="orientText" size={18} />}>{(close) => [[0, "Horizontal"], [45, "Angle up"], [-45, "Angle down"], [90, "Rotate up"], [-90, "Rotate down"]].map(([rot, name]) => <Item key={rot} active={(s.rot || 0) === rot} onClick={pick(close, run, "style", { rot: rot || undefined })}>{name}</Item>)}</MiniMenu>
        </Row>
        <Row className="gap-1">
          {[["left", AlignLeft], ["center", AlignCenter], ["right", AlignRight]].map(([align, icon]) => <Mini key={align} icon={icon} label={`Align ${align === "center" ? "centre" : align}`} active={s.align === align} onClick={() => run("hAlign", align)} />)}
          <Mini icon={AlignJustify} label="Justify" active={s.align === "justify"} onClick={() => run("justifyWrap")} />
          <MiniMenu label="Merge cells" art={<svg width="18" height="16" viewBox="0 0 18 16" fill="none" stroke="currentColor" strokeWidth="1.300" aria-hidden="true"><path d="M1.500 1.500h15v13h-15zM1.500 5h15M1.500 11h15" /><path d="M1.500 5h15v6h-15z" fill="#cfe0fb" /><path d="M4 8h10M5.500 6.500L4 8l1.500 1.500M12.500 6.500L14 8l-1.500 1.500" stroke="#3b72d9" /></svg>}>{(close) => [["toggle", "Merge and centre"], ["across", "Merge across"], ["all", "Merge cells"], ["none", "Unmerge cells"]].map(([mode, name]) => <Item key={mode} onClick={pick(close, run, "merge", mode)}>{name}</Item>)}</MiniMenu>
          <MiniMenu icon={Pilcrow} label="Text direction and indent">{(close) => <>{[[undefined, "Context"], ["ltr", "Left to right"], ["rtl", "Right to left"]].map(([dir, name]) => <Item key={name} active={s.dir === dir} onClick={pick(close, run, "style", { dir })}>{name}</Item>)}<Item onClick={() => run("indent", 1)}>More indent</Item><Item onClick={() => run("indent", -1)}>Less indent</Item></>}</MiniMenu>
        </Row>
      </Col>
      <Sep />
      <Col className="mx-1 gap-1">
        <Row className="gap-1">
          <MiniMenu icon={Sigma} label="AutoSum">{(close) => <>{SUMS.map(([fn, name]) => <Item key={fn} hint={fn === "SUM" ? "Alt+=" : undefined} onClick={pick(close, run, "autoSum", fn)}>{name}</Item>)}<Item onClick={pick(close, run, "panel", "functions")}>More functions…</Item></>}</MiniMenu>
          <MiniMenu label="Fill" art={<Sym id="fillDown" size={18} />}>{(close) => <><Item hint="Ctrl+D" onClick={pick(close, run, "fill", "down")}>Down</Item><Item hint="Ctrl+R" onClick={pick(close, run, "fill", "right")}>Right</Item><Item onClick={pick(close, run, "fillWay", "up")}>Up</Item><Item onClick={pick(close, run, "fillWay", "left")}>Left</Item><Item onClick={pick(close, run, "fillWay", "series")}>Series</Item></>}</MiniMenu>
        </Row>
        <Row className="gap-1">
          <MiniMenu icon={Tag} label="Named ranges">{(close) => <NamesMenu x={x} close={close} />}</MiniMenu>
          <MiniMenu icon={Eraser} label="Clear">{(close) => <>{[["all", "All"], ["values", "Text"], ["styles", "Format"]].map(([what, name]) => <Item key={what} onClick={pick(close, run, "clear", what)}>{name}</Item>)}<Item onClick={pick(close, run, "clearNotes")}>Comments and notes</Item><Item onClick={pick(close, run, "clearLinks")}>Links</Item><Item onClick={pick(close, run, "clearSparkline")}>Sparklines</Item></>}</MiniMenu>
        </Row>
      </Col>
      <Sep />
      <Col className="mx-1 gap-1">
        <Row className="gap-1"><Mini icon={ArrowDownAZ} label="Sort ascending" onClick={() => run("sort", false)} /><Mini icon={ArrowUpAZ} label="Sort descending" onClick={() => run("sort", true)} /></Row>
        <Row className="gap-1"><Mini icon={Filter} label="Filter (Ctrl+Shift+L)" active={Boolean(sheet.filter)} onClick={() => run("filter")} /><Mini icon={FilterX} label="Clear the filter" disabled={!sheet.filter} onClick={() => run("clearFilter")} /></Row>
      </Col>
      <Sep />
      <Col className="mx-1 gap-1">
        <select aria-label="Number format" value={formatName(format, region)} onChange={(event) => (event.target.value === "custom" ? run("dialog", "format") : run("format", event.target.value))} className={cn(select, "w-full min-w-[156px]")}>{FORMATS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}<option value="custom">More formats…</option></select>
        <Row className="gap-1">
          <MiniMenu label="Accounting style" art={<Money />}>{(close) => [[money, "accounting"], ["$ Dollar", '"$"#,##0.00'], ["€ Euro", '"€"#,##0.00'], ["£ Pound", '"£"#,##0.00'], ["₦ Naira", '"₦"#,##0.00'], ["R Rand", '"R" #,##0.00'], ["¥ Yen", '"¥"#,##0'], ["₹ Rupee", '"₹"#,##0.00']].map(([name, code]) => <Item key={name} onClick={pick(close, run, "format", code)}>{name}</Item>)}</MiniMenu>
          <Mini icon={Percent} label="Percent style" onClick={() => run("format", "percent")} />
          <Mini label="Comma style" onClick={() => run("format", "#,##0.00")}><b className="text-[17px] leading-none">,</b></Mini>
          <Mini label="Decrease decimal" onClick={() => run("decimals", -1)}><span className="text-center text-[9px] leading-[8px]">.0<br /><i className="not-italic text-[#3b72d9]">←</i></span></Mini>
          <Mini label="Increase decimal" onClick={() => run("decimals", 1)}><span className="text-center text-[9px] leading-[8px]">.00<br /><i className="not-italic text-[#3b72d9]">→</i></span></Mini>
        </Row>
      </Col>
      <Sep />
      <Col className="ml-1 gap-1">
        <MiniMenu label="Insert cells" art={<Sym id="insertCells" size={19} />}>{(close) => <><Item onClick={pick(close, run, "shiftCells", "right")}>Shift cells right</Item><Item onClick={pick(close, run, "shiftCells", "down")}>Shift cells down</Item><Item onClick={pick(close, run, "insert", { axis: "row" })}>Entire row</Item><Item onClick={pick(close, run, "insert", { axis: "col" })}>Entire column</Item></>}</MiniMenu>
        <MiniMenu label="Delete cells" art={<Sym id="deleteCells" size={19} />}>{(close) => <><Item onClick={pick(close, run, "shiftCells", "left")}>Shift cells left</Item><Item onClick={pick(close, run, "shiftCells", "up")}>Shift cells up</Item><Item onClick={pick(close, run, "remove", "row")}>Entire row</Item><Item onClick={pick(close, run, "remove", "col")}>Entire column</Item></>}</MiniMenu>
      </Col>
      <BigMenu art={<Sym id="format" />} label="Format">{(close) => <CellsMenu run={run} close={close} />}</BigMenu>
      <Sep />
      <Col className="ml-1 gap-1">
        <MiniMenu label="Conditional formatting" art={<Sym id="cond" size={19} />}>{(close) => <><Item onClick={pick(close, run, "panel", "rules")}>New rule…</Item><Item onClick={pick(close, run, "addRule", { type: "bar", color: x.theme.colors[0] })}>Data bars</Item><Item onClick={pick(close, run, "addRule", { type: "scale", scale: "rag" })}>Colour scale</Item><Item onClick={pick(close, run, "addRule", { type: "icons", icons: "arrows" })}>Icon set</Item><Item disabled={!sheet.rules.length} onClick={pick(close, run, "setRules", [])}>Clear rules from this sheet</Item><Item onClick={pick(close, run, "panel", "rules")}>Manage rules</Item></>}</MiniMenu>
        <MiniMenu label="Format as table" art={<Sym id="table" size={19} />}>{(close) => <TableStyles x={x} close={close} />}</MiniMenu>
      </Col>
      <StyleGallery x={x} />
      <Col className="ml-1 gap-1">
        <Mini label="Replace (Ctrl+H)" onClick={() => run("panel", "find")}><Sym id="replace" size={19} /></Mini>
        <Mini label="Select all (Ctrl+A)" onClick={() => run("selectAll")}><Sym id="selectAll" size={19} /></Mini>
      </Col>
    </>
  );
}

export function TableStyles({ x, close }) {
  return (
    <div className="grid w-[270px] grid-cols-3 gap-1.5 p-1">
      {[...x.theme.colors, "#217346", "#262626", "#6d28d9"].map((color) => (
        <button key={color} type="button" aria-label={`Table style ${color}`} onMouseDown={(event) => event.preventDefault()} onClick={pick(close, x.run, "table", color)} className="border border-[#d9d9d9] p-1 hover:border-[#217346]">
          {[0, 1, 2, 3].map((r) => <span key={r} className="flex h-[9px] gap-px" style={{ background: r ? (r % 2 ? mix(color, 0.85) : "#fff") : color }}>{[0, 1, 2, 3].map((c) => <i key={c} className="flex-1 self-center px-1"><b className="block h-px" style={{ background: r ? "#7f7f7f" : "#fff" }} /></i>)}</span>)}
        </button>
      ))}
    </div>
  );
}
