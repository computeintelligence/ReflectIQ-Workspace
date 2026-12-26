import { AlignCenter, AlignCenterHorizontal, AlignCenterVertical, AlignEndHorizontal, AlignEndVertical, AlignHorizontalSpaceBetween, AlignJustify, AlignLeft, AlignRight, AlignStartHorizontal, AlignStartVertical, AlignVerticalSpaceBetween, ArrowDownToLine, ArrowUpToLine, Award, Baseline, Bold, CalendarClock, ChartColumn, ChevronDown, ChevronUp, Clipboard, Copy, CopyCheck, Eraser, FileText, FoldVertical, GalleryHorizontalEnd, Group, Highlighter, History, Image as ImageIcon, IndentDecrease, IndentIncrease, Italic, Languages, LayoutGrid, LayoutPanelTop, Link as LinkIcon, List, ListOrdered, Maximize, MessageCircleMore, MessageSquarePlus, MessageSquareX, MousePointer2, MoveHorizontal, NotebookPen, Omega, PaintBucket, Paintbrush, Palette, PanelsTopLeft, PenLine, PenTool, Pencil, Play, Presentation, Puzzle, Radical, Redo2, RefreshCw, RotateCcw, Ruler, Scissors, Search, Shapes, SquarePlus, Strikethrough, Subscript, Superscript, Table as TableIcon, Timer, Trash2, Type, Underline, Undo2, Ungroup, UserPen, Users, Wand2, X, ZoomIn, ZoomOut, Video, ImagePlus, Quote, SlidersHorizontal, MessageSquareText, AudioLines, SquareSplitHorizontal, UnfoldVertical } from "lucide-react";
import AiMark from "@/components/reflectiq/AiMark";
import { ScaledSlide } from "@/components/slides/SlideView";
import { Big, BigMenu, Caption, Col, Item, Mini, MiniMenu, Num, Pop, Row, Sep, Swatches, Tick, miniClass } from "@/components/slides/studio/ui";
import { EffectArt, Picture, TransitionArt } from "@/components/slides/studio/art";
import { EQUATIONS, LANGUAGES, SMART_ART, SYMBOLS, TEXT_ART, newTable } from "@/components/slides/studio/presets";
import { SLIDE_SIZES, layoutOf, linesToHtml, resizeDeck, uid } from "@/lib/deck/model";
import { COLOR_SCHEMES, FONTS, THEMES, colorOf, fontStack, themeBackground } from "@/lib/deck/themes";
import { QUICK_SHAPES, SHAPES, SHAPE_GROUP_NAMES } from "@/lib/deck/shapes";
import { ALL_TRANSITIONS, TRANSITIONS } from "@/lib/deck/transitions";
import { ANIMATIONS, effectName } from "@/lib/deck/animations";
import { shiftLevel } from "@/components/slides/RichText";
import { PHOTOS } from "@/lib/design-kit";
import { cn } from "@/lib/utils";

const SIZES = [10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 44, 48, 54, 60, 66, 72, 80, 88, 96, 120];

/* ---------- shared pieces ---------- */

export function ClipGroup({ d }) {
  const none = !d.picked.length && d.kind !== "slide";
  return (
    <>
      <Col className="mx-1">
        <Row><Mini icon={Copy} label="Copy (Ctrl+C)" disabled={none} onClick={d.copy} /><Mini icon={Scissors} label="Cut (Ctrl+X)" disabled={none} onClick={d.cut} /></Row>
        <Row><Mini icon={Clipboard} label="Paste (Ctrl+V)" onClick={d.paste} /><Mini icon={Paintbrush} label="Copy style" disabled={!d.one} active={Boolean(d.painter)} onClick={() => (d.painter ? d.setPainter(null) : d.startPainter())} /></Row>
      </Col>
      <Sep />
    </>
  );
}

const PLACE_ART = { title: "bg-[#8fb0ee]", pic: "bg-[#c7dbff]" };
function LayoutTile({ d, layout }) {
  const { w, h } = d.deck.size;
  const master = d.deck.masters.find((item) => item.id === layout.master);
  return (
    <span className="relative block h-[58px] w-[103px] overflow-hidden rounded border border-[#cfcfcf] bg-white">
      {layout.elements.filter((el) => el.ph && !["date", "footer", "num"].includes(el.ph)).map((el) => {
        const spot = el.x === undefined ? master?.elements.find((item) => item.ph === el.ph) : el;
        return spot ? <span key={el.id} className={cn("absolute rounded-[1px] border border-dashed border-[#6b8fd8]", PLACE_ART[el.ph] || "bg-[#eaf1ff]")} style={{ left: `${(spot.x / w) * 100}%`, top: `${(spot.y / h) * 100}%`, width: `${(spot.w / w) * 100}%`, height: `${(spot.h / h) * 100}%` }} /> : null;
      })}
    </span>
  );
}

export function LayoutGallery({ d, onPick, current }) {
  return (
    <div className="w-[348px]">
      {d.deck.masters.map((master) => (
        <div key={master.id}>
          <Caption>{master.name}</Caption>
          <div className="grid grid-cols-3 gap-1.5 p-1">
            {d.deck.layouts.filter((item) => item.master === master.id).map((item) => (
              <button key={item.id} type="button" onClick={() => onPick(item.id)} aria-label={item.name} className={cn("rounded p-1 text-center text-[11px] leading-tight outline-none hover:bg-[#efefef] focus-visible:ring-2 focus-visible:ring-[#2b66d4]", current === item.id && "bg-[#e6edfb]")}>
                <LayoutTile d={d} layout={item} />
                <span className="mt-1 block">{item.name}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

const SlidePlus = () => <svg width="24" height="22" viewBox="0 0 24 22" fill="none" aria-hidden="true"><path d="M12 17H3.5V3.5h17V10" stroke="#333" strokeWidth="1.3" strokeLinejoin="round" /><circle cx="18" cy="16" r="5" fill="#3e6fce" /><path d="M18 13.4v5.2M15.4 16h5.2" stroke="#fff" strokeWidth="1.3" /></svg>;

function AddSlide({ d }) {
  return (
    <BigMenu art={<SlidePlus />} label="Add|Slide">
      {(close) => (
        <>
          <LayoutGallery d={d} onPick={(id) => { d.addSlide(id); close(); }} />
          <div className="mt-1 border-t border-[#ececec] pt-1"><Item icon={CopyCheck} onClick={() => { d.duplicateSlide(); close(); }} hint="Ctrl+D">Duplicate slide</Item></div>
        </>
      )}
    </BigMenu>
  );
}

function ShowMenu({ ui }) {
  return (
    <MiniMenu icon={Play} label="Start slide show">
      {(close) => (
        <>
          <Item icon={Play} hint="F5" onClick={() => { close(); ui.present(0); }}>Show from beginning</Item>
          <Item icon={Presentation} hint="Shift+F5" onClick={() => { close(); ui.present(); }}>Show from this slide</Item>
          <Item icon={NotebookPen} onClick={() => { close(); ui.present(undefined, true); }}>Presenter view with notes</Item>
        </>
      )}
    </MiniMenu>
  );
}

function SlideMinis({ d, ui }) {
  return (
    <Col>
      <MiniMenu icon={LayoutPanelTop} label="Change layout" disabled={d.kind !== "slide"}>
        {(close) => <LayoutGallery d={d} current={layoutOf(d.deck, d.slide).id} onPick={(id) => { d.setLayout(id); close(); }} />}
      </MiniMenu>
      <ShowMenu ui={ui} />
    </Col>
  );
}

const DROP = { shape: { w: 260, h: 180 }, line: { w: 320, h: 1 } };
export const makeShape = (id) => {
  const shape = SHAPES[id];
  if (shape.line) return { type: "shape", shape: id, ...DROP.line, ...(["curve", "elbow"].includes(id) ? { h: 160 } : {}), stroke: "a1", strokeW: 4 };
  const square = ["ellipse", "plus", "burst", "burst2", "star", "star4", "heart", "donut", "pentagon", "hexagon", "octagon", "diamond"].includes(id);
  return { type: "shape", shape: id, ...(square ? { w: 200, h: 200 } : id === "minus" ? { w: 260, h: 90 } : DROP.shape), fill: "a1", stroke: "none", strokeW: 0, html: "", size: 24, align: "center", valign: "middle", color: "#ffffff" };
};

const ShapeGlyph = ({ id, size = 18 }) => {
  const shape = SHAPES[id];
  return (
    <svg width={size} height={size} viewBox="-1.5 -1.5 21 21" fill="none" stroke="#333" strokeWidth="1.2" strokeLinejoin="round" aria-hidden="true">
      <path d={shape.line ? shape.d(18, 18) : shape.d(18, id === "minus" ? 18 : 15)} transform={shape.line ? undefined : "translate(0 1.5)"} />
      {shape.end && <path d="M18 18l-6 -1.6M18 18l-1.6 -6" />}
    </svg>
  );
};

export function ShapeGallery({ onPick }) {
  return (
    <div className="w-[284px]">
      {SHAPE_GROUP_NAMES.map((group) => (
        <div key={group}>
          <Caption>{group}</Caption>
          <div className="grid grid-cols-9 px-1">
            {Object.entries(SHAPES).filter(([, shape]) => shape.g === group).map(([id, shape]) => (
              <button key={id} type="button" aria-label={shape.name} title={shape.name} onClick={() => onPick(id)} className="flex h-[30px] items-center justify-center rounded outline-none hover:bg-[#e6edfb] focus-visible:ring-2 focus-visible:ring-[#2b66d4]"><ShapeGlyph id={id} size={20} /></button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function FontControls({ d }) {
  const el = d.one || d.picked[0];
  const off = !d.sel.length;
  const step = (by) => { const at = el?.size || 24; const next = by > 0 ? SIZES.find((n) => n > at) || at + 8 : [...SIZES].reverse().find((n) => n < at) || Math.max(6, at - 2); d.format("size", next); };
  return (
    <Col className="mx-1">
      <Row>
        <Pop className="w-[220px]" trigger={<button type="button" disabled={off} aria-label="Font" className="flex h-[26px] w-[122px] items-center justify-between rounded border border-[#d4d4d4] px-1.5 text-[12px] disabled:text-[#b3b3b3]"><span className="truncate" style={{ fontFamily: fontStack(el?.font) }}>{el?.font || "Font"}</span><ChevronDown className="h-2.5 w-2.5" /></button>}>
          {(close) => FONTS.map((name) => <Item key={name} active={el?.font === name} onClick={() => { d.format("font", name); close(); }}><span style={{ fontFamily: fontStack(name), fontSize: 14 }}>{name}</span></Item>)}
        </Pop>
        <Num label="Font size" value={el?.size || 0} min={6} max={400} disabled={off} onChange={(value) => d.format("size", value)} className="w-[52px]" />
        <Mini label="Larger text" disabled={off} onClick={() => step(1)}><span className="text-[14px]">A</span><ChevronUp className="h-2 w-2" /></Mini>
        <Mini label="Smaller text" disabled={off} onClick={() => step(-1)}><span className="text-[11px]">A</span><ChevronDown className="h-2 w-2" /></Mini>
      </Row>
      <Row>
        <Mini icon={Bold} label="Bold (Ctrl+B)" disabled={off} active={el?.bold} onClick={() => d.format("bold")} />
        <Mini icon={Italic} label="Italic (Ctrl+I)" disabled={off} active={el?.italic} onClick={() => d.format("italic")} />
        <Mini icon={Underline} label="Underline (Ctrl+U)" disabled={off} active={el?.underline} onClick={() => d.format("underline")} />
        <Mini icon={Strikethrough} label="Strikethrough" disabled={off} active={el?.strike} onClick={() => d.format("strike")} />
        <Mini icon={Superscript} label="Superscript" disabled={off} onClick={() => d.format("sup")} />
        <Mini icon={Subscript} label="Subscript" disabled={off} onClick={() => d.format("sub")} />
        <MiniMenu icon={Highlighter} label="Highlight colour" disabled={off}>
          {(close) => <div className="flex gap-1 p-1">{["#fff34d", "#a7f3a0", "#9be7ff", "#ffc2dd", "#ffd19a", ""].map((color) => <button key={color} type="button" aria-label={color || "No highlight"} onMouseDown={(e) => e.preventDefault()} onClick={() => { d.format("highlight", color); close(); }} className="flex h-7 w-7 items-center justify-center rounded border border-black/15" style={{ background: color || "#fff" }}>{!color && <X className="h-3.5 w-3.5" />}</button>)}</div>}
        </MiniMenu>
        <MiniMenu icon={Baseline} label="Text colour" disabled={off}>
          {() => <Swatches value={el?.color} theme={d.deck.theme} onPick={(color) => d.format("color", color)} />}
        </MiniMenu>
      </Row>
    </Col>
  );
}

function indent(d, by) {
  const spot = d.edit ? d.restore() : null;
  if (spot) { shiftLevel(spot.host, by); return; }
  d.mapEls(d.sel, (el) => {
    if (!el.html) return {};
    const doc = new DOMParser().parseFromString(el.html, "text/html");
    doc.body.querySelectorAll("p").forEach((line) => { const level = Math.max(0, Math.min(4, (Number(line.dataset.l) || 0) + by)); if (level) line.dataset.l = level; else delete line.dataset.l; });
    return { html: doc.body.innerHTML };
  });
}

const ALIGN = [["left", AlignLeft, "Align left"], ["center", AlignCenter, "Align centre"], ["right", AlignRight, "Align right"], ["justify", AlignJustify, "Justify"]];
const VERTICAL = [["top", ArrowUpToLine, "Align text to top"], ["middle", FoldVertical, "Align text to middle"], ["bottom", ArrowDownToLine, "Align text to bottom"]];

function ParagraphControls({ d }) {
  const el = d.one || d.picked[0];
  const off = !d.sel.length;
  const list = (kind) => d.patch({ list: el?.list === kind ? "none" : kind });
  return (
    <Col className="mx-1">
      <Row>
        <Mini icon={List} label="Bullets" disabled={off} active={el?.list === "bullet"} onClick={() => list("bullet")} />
        <Mini icon={ListOrdered} label="Numbering" disabled={off} active={el?.list === "number"} onClick={() => list("number")} />
        <Mini icon={IndentDecrease} label="Decrease indent" disabled={off} onClick={() => indent(d, -1)} />
        <Mini icon={IndentIncrease} label="Increase indent" disabled={off} onClick={() => indent(d, 1)} />
        <MiniMenu label="Line spacing" disabled={off} icon={UnfoldVertical}>
          {(close) => [1, 1.15, 1.2, 1.5, 2, 2.5].map((lh) => <Item key={lh} active={el?.lh === lh} onClick={() => { d.patch({ lh }); close(); }}>{lh.toFixed(2)}</Item>)}
        </MiniMenu>
      </Row>
      <Row>
        {ALIGN.map(([id, icon, label]) => <Mini key={id} icon={icon} label={label} disabled={off} active={!off && el?.align === id} onClick={() => d.patch({ align: id })} />)}
        <MiniMenu icon={FoldVertical} label="Vertical text alignment" disabled={off}>
          {(close) => VERTICAL.map(([id, icon, label]) => <Item key={id} icon={icon} active={el?.valign === id} onClick={() => { d.patch({ valign: id }); close(); }}>{label}</Item>)}
        </MiniMenu>
      </Row>
    </Col>
  );
}

const ARRANGE = [["front", "Bring to front"], ["forward", "Bring forward"], ["backward", "Send backward"], ["back", "Send to back"]];
const PLACE = [["left", AlignStartVertical, "Align left"], ["center", AlignCenterVertical, "Align centre"], ["right", AlignEndVertical, "Align right"], ["top", AlignStartHorizontal, "Align top"], ["middle", AlignCenterHorizontal, "Align middle"], ["bottom", AlignEndHorizontal, "Align bottom"], ["spreadX", AlignHorizontalSpaceBetween, "Distribute horizontally"], ["spreadY", AlignVerticalSpaceBetween, "Distribute vertically"]];

/* ---------- tabs ---------- */

export function HomeTab({ d, ui }) {
  const off = !d.sel.length;
  const shape = d.one?.type === "shape" || d.one?.type === "text" ? d.one : null;
  return (
    <>
      <Col className="mx-1"><Mini icon={Undo2} label="Undo (Ctrl+Z)" disabled={!d.history.undo} onClick={d.undo} /><Mini icon={Redo2} label="Redo (Ctrl+Y)" disabled={!d.history.redo} onClick={d.redo} /></Col>
      <Sep />
      <AddSlide d={d} />
      <SlideMinis d={d} ui={ui} />
      <Sep />
      <FontControls d={d} />
      <Sep />
      <ParagraphControls d={d} />
      <Sep />
      <BigMenu icon={Shapes} label="Shape">{(close) => <ShapeGallery onPick={(id) => { d.addElements([makeShape(id)]); close(); }} />}</BigMenu>
      <Col>
        <MiniMenu icon={PaintBucket} label="Fill colour" disabled={!shape}>{() => <Swatches value={shape?.fill} theme={d.deck.theme} none="No fill" onPick={(fill) => d.patch({ fill }, "fill")} />}</MiniMenu>
        <MiniMenu icon={PenLine} label="Outline colour" disabled={d.one?.type !== "shape"}>{() => <Swatches value={shape?.stroke} theme={d.deck.theme} none="No outline" onPick={(stroke) => d.patch({ stroke, strokeW: stroke === "none" ? 0 : d.one?.strokeW || 3 }, "stroke")} />}</MiniMenu>
      </Col>
      <Col>
        <MiniMenu icon={GalleryHorizontalEnd} label="Arrange" text="Arrange" disabled={off}>
          {(close) => (<>{ARRANGE.map(([id, label]) => <Item key={id} onClick={() => { d.order(id); close(); }}>{label}</Item>)}<Item icon={Group} hint="Ctrl+G" onClick={() => { d.group(); close(); }}>Group</Item><Item icon={Ungroup} onClick={() => { d.ungroup(); close(); }}>Ungroup</Item></>)}
        </MiniMenu>
        <MiniMenu icon={AlignCenterVertical} label="Align objects" text="Align" disabled={off}>
          {(close) => PLACE.map(([id, icon, label]) => <Item key={id} icon={icon} onClick={() => { d.alignObjects(id); close(); }}>{label}</Item>)}
        </MiniMenu>
      </Col>
      <Sep />
      <Big icon={Search} label="Find" onClick={() => ui.setPanel("search")} />
    </>
  );
}

function TableMenu({ d }) {
  return (
    <BigMenu icon={TableIcon} label="Table">
      {(close) => (
        <div className="p-1">
          <Caption>Insert table</Caption>
          <div className="grid grid-cols-8 gap-[3px]">
            {Array.from({ length: 48 }, (_, i) => {
              const cols = (i % 8) + 1;
              const rows = Math.floor(i / 8) + 1;
              return <button key={i} type="button" title={`${cols} × ${rows}`} aria-label={`${cols} columns by ${rows} rows`} onClick={() => { d.addElements([newTable(rows, cols, d.deck.size.w)]); close(); }} className="h-5 w-5 border border-[#bcbcbc] bg-white hover:border-[#2b66d4] hover:bg-[#dce7fb]" />;
            })}
          </div>
        </div>
      )}
    </BigMenu>
  );
}

export function InsertTab({ d, ui }) {
  const slideOnly = d.kind !== "slide";
  return (
    <>
      <AddSlide d={d} />
      <Sep />
      <TableMenu d={d} />
      <Sep />
      <BigMenu icon={ImageIcon} label="Image">
        {(close) => (
          <div className="w-[300px]">
            <Item icon={ImagePlus} onClick={() => { close(); ui.pickImage(); }}>From this device</Item>
            <Item icon={LinkIcon} onClick={() => { close(); ui.open("imageUrl"); }}>From a web address</Item>
            <Caption>Stock photos</Caption>
            <div className="grid grid-cols-4 gap-1 p-1">{PHOTOS.map((photo) => <button key={photo.id} type="button" aria-label={photo.label} title={photo.label} onClick={() => { d.placeImage({ url: photo.url, alt: photo.label }); close(); }} className="h-12 overflow-hidden rounded hover:ring-2 hover:ring-[#2b66d4]"><img src={photo.url.replace("w=1600", "w=160")} alt="" loading="lazy" className="h-full w-full object-cover" /></button>)}</div>
          </div>
        )}
      </BigMenu>
      <div className="mx-1 flex h-[46px] shrink-0 self-center overflow-hidden rounded border border-[#d4d4d4]">
        <div className="grid grid-cols-6 px-0.5">
          {QUICK_SHAPES.map((id) => <button key={id} type="button" aria-label={SHAPES[id].name} title={SHAPES[id].name} onClick={() => d.addElements([makeShape(id)])} className="flex h-[22px] w-[22px] items-center justify-center rounded outline-none hover:bg-[#e6edfb] focus-visible:ring-2 focus-visible:ring-[#2b66d4]"><ShapeGlyph id={id} size={17} /></button>)}
        </div>
        <Pop trigger={<button type="button" aria-label="More shapes" className="flex w-4 items-center justify-center border-l border-[#d4d4d4] hover:bg-[#efefef]"><ChevronDown className="h-2.5 w-2.5" /></button>}>
          {(close) => <ShapeGallery onPick={(id) => { d.addElements([makeShape(id)]); close(); }} />}
        </Pop>
      </div>
      <BigMenu art={<Picture id="smartArt" />} label="SmartArt">{(close) => <div className="grid w-[260px] grid-cols-2 gap-1">{SMART_ART.map((item) => <SmartTile key={item.id} d={d} item={item} onPick={() => { d.addElements(item.build()); close(); }} />)}</div>}</BigMenu>
      <BigMenu icon={ChartColumn} label="Chart">{(close) => ["column", "bar", "line", "area", "pie", "donut", "radar", "scatter"].map((type) => <Item key={type} onClick={() => { close(); ui.open("chart", { kind: type }); }}><span className="capitalize">{type}</span></Item>)}</BigMenu>
      <Sep />
      <Big icon={MessageSquarePlus} label="Comment" disabled={slideOnly} onClick={ui.comment} />
      <Big icon={LinkIcon} label="Link" disabled={!d.sel.length} onClick={() => ui.open("link")} />
      <Sep />
      <BigMenu art={<Picture id="textBox" />} label="Text|Box">
        {(close) => [["Text", { size: 28, w: 480, h: 70 }], ["Heading", { size: 56, bold: true, w: 760, h: 100 }], ["Bulleted list", { size: 28, list: "bullet", w: 560, h: 180 }], ["Quote", { size: 36, italic: true, align: "center", w: 720, h: 140 }]].map(([name, look]) => <Item key={name} icon={name === "Quote" ? Quote : Type} onClick={() => { const [el] = d.addElements([{ type: "text", html: "", ...look }]); d.setEdit({ id: el.id }); close(); }}>{name}</Item>)}
      </BigMenu>
      <BigMenu art={<Picture id="textArt" />} label="Text|Art">
        {(close) => (
          <div className="grid w-[270px] grid-cols-3 gap-1">
            {TEXT_ART.map((look, i) => (
              <button key={i} type="button" aria-label={`Text art ${i + 1}`} onClick={() => { d.addElements([{ type: "text", html: "<p>Your text here</p>", w: 820, h: 130, size: 88, align: "center", valign: "middle", ...look, fill: undefined }]); close(); }} className="rounded border border-[#e2e2e2] bg-[#f4f6fb] py-2 text-[26px] hover:border-[#2b66d4]"
                style={{ fontFamily: fontStack(look.font || d.deck.theme.head), color: colorOf(look.color, d.deck.theme), fontWeight: look.bold ? 700 : 400, fontStyle: look.italic ? "italic" : undefined, WebkitTextStroke: look.outline ? `1px ${colorOf(look.outline, d.deck.theme)}` : undefined, textShadow: look.glow ? `0 1px 5px ${colorOf(look.glow, d.deck.theme)}` : undefined }}>Abc</button>
            ))}
          </div>
        )}
      </BigMenu>
      <Big art={<Picture id="headerFooter" />} label="Header &|Footer" onClick={() => ui.open("footer")} />
      <Big icon={CalendarClock} label="Date &|Time" onClick={() => (d.edit ? ui.insertText(new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })) : ui.open("footer", { focus: "date" }))} />
      <Big art={<Picture id="slideNumber" />} label="Slide|Number" onClick={() => (d.edit ? ui.insertText(String(d.index + 1)) : ui.open("footer", { focus: "num" }))} />
      <Sep />
      <BigMenu icon={Radical} label="Equation">
        {(close) => <div className="w-[330px]">{EQUATIONS.map(([name, text]) => <Item key={name} hint={name} onClick={() => { if (d.edit) ui.insertText(text); else d.addElements([{ type: "text", html: linesToHtml([text]), font: "Times New Roman", size: 40, align: "center", valign: "middle", w: 760, h: 90 }]); close(); }}><span className="font-serif text-[15px]">{text}</span></Item>)}</div>}
      </BigMenu>
      <BigMenu icon={Omega} label="Symbol" disabled={!d.edit}>
        {() => <div className="grid w-[290px] grid-cols-10">{SYMBOLS.map((mark) => <button key={mark} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => ui.insertText(mark)} className="flex h-7 items-center justify-center rounded text-[15px] hover:bg-[#e6edfb]">{mark}</button>)}</div>}
      </BigMenu>
    </>
  );
}

function SmartTile({ d, item, onPick }) {
  const slide = { id: item.id, layout: d.deck.layouts.find((l) => l.id.endsWith(":blank"))?.id, bg: { color: "#ffffff" }, elements: item.build().map((el, i) => ({ ...el, id: `${item.id}${i}` })) };
  return <button type="button" aria-label={item.name} onClick={onPick} className="rounded p-1 text-[11px] hover:bg-[#efefef]"><ScaledSlide deck={{ ...d.deck, size: { w: 1280, h: 720 } }} slide={slide} width={112} className="rounded border border-[#dcdcdc]" />{item.name}</button>;
}

const PEN_COLORS = ["#000000", "#ffffff", "#d92d20", "#f79009", "#ffe600", "#2e8b3d", "#12b5cb", "#2b66d4", "#7a3ff2", "#e5358f"];
export function DrawTab({ d, ui }) {
  const pen = (id, icon, label, widths) => {
    const now = ui.pens[id];
    const Icon = icon;
    return (
      <div key={id} className="flex h-[66px] shrink-0 flex-col items-center self-center px-0.5">
        <button type="button" aria-label={label} title={label} aria-pressed={ui.tool === id} onClick={() => ui.setTool(ui.tool === id ? "select" : id)} className={cn("flex h-[42px] w-9 flex-col items-center justify-center gap-1 rounded-md outline-none hover:bg-[#ececec] focus-visible:ring-2 focus-visible:ring-[#2b66d4]", ui.tool === id && "bg-[#dcdcdc]")}>
          <Icon className="h-5 w-5" strokeWidth={1.35} aria-hidden="true" />
          <span className="h-1 w-[22px] border border-black/10" style={{ background: now.color }} />
        </button>
        <Pop trigger={<button type="button" aria-label={`${label} colour and width`} className={miniClass(false, "h-5")}><ChevronDown className="h-2.5 w-2.5" /></button>}>
          {() => (
            <div className="w-[188px] p-1">
              <Caption>Colour</Caption>
              <div className="grid grid-cols-5 gap-1.5 px-1">{PEN_COLORS.map((color) => <button key={color} type="button" aria-label={color} onClick={() => { ui.setPen(id, { color }); ui.setTool(id); }} className={cn("h-6 rounded border border-black/20", now.color === color && "ring-2 ring-[#2b66d4] ring-offset-1")} style={{ background: color }} />)}</div>
              <input type="color" aria-label="Custom ink colour" value={now.color} onChange={(event) => ui.setPen(id, { color: event.target.value })} className="mx-1 mt-2 h-7 w-[172px]" />
              <Caption>Width</Caption>
              {widths.map((width) => <Item key={width} active={now.width === width} onClick={() => { ui.setPen(id, { width }); ui.setTool(id); }}><span className="block rounded-full bg-[#333]" style={{ height: Math.min(14, width), width: 90 }} /></Item>)}
            </div>
          )}
        </Pop>
      </div>
    );
  };
  const slideOnly = d.kind !== "slide";
  return (
    <>
      <Big icon={MousePointer2} label="Select" active={ui.tool === "select"} onClick={() => ui.setTool("select")} />
      {!slideOnly && pen("pen", PenTool, "Green pen", [2, 4, 7, 11])}
      {!slideOnly && pen("pen2", Pencil, "Red pen", [2, 4, 7, 11])}
      {!slideOnly && pen("marker", Highlighter, "Highlighter", [14, 22, 32])}
      <Big icon={Eraser} label="Eraser" disabled={slideOnly} active={ui.tool === "eraser"} onClick={() => ui.setTool("eraser")} />
    </>
  );
}

/* The strip shows what fits; the arrow opens the whole gallery over it. */
function Strip({ children, all, label, className }) {
  return (
    <div className="mx-1 flex h-[56px] min-w-0 shrink-0 self-center rounded border border-[#d9d9d9] bg-white">
      <div className={cn("flex items-center overflow-x-auto px-0.5 [scrollbar-width:none]", className)}>{children}</div>
      <Pop align="end" className="max-w-[94vw]" trigger={<button type="button" aria-label={label} title={label} className="flex w-5 shrink-0 items-center justify-center border-l border-[#d9d9d9] hover:bg-[#efefef]"><ChevronDown className="h-3 w-3" /></button>}>{all}</Pop>
    </div>
  );
}

function ThemeTile({ theme, active, onPick }) {
  return (
    <button type="button" aria-label={`${theme.name} theme`} title={theme.name} onMouseDown={(e) => e.preventDefault()} onClick={onPick} className={cn("relative h-[42px] w-[70px] shrink-0 overflow-hidden rounded-[2px] border text-left outline-none focus-visible:ring-2 focus-visible:ring-[#2b66d4]", active ? "border-2 border-[#2b66d4]" : "border-[#d9d9d9] hover:border-[#2b66d4]")} style={{ backgroundColor: theme.surface, backgroundImage: themeBackground(theme).replace("w=1600", "w=240"), backgroundSize: "cover", backgroundPosition: "center" }}>
      <span className="absolute left-2 top-1 text-[21px] leading-none" style={{ color: theme.ink, fontFamily: fontStack(theme.head) }}>Aa</span>
      <span className="absolute bottom-[3px] left-1.5 flex gap-[2px]">{theme.accents.map((color, i) => <span key={i} className="h-[3px] w-[6px]" style={{ background: color }} />)}</span>
    </button>
  );
}

export function DesignTab({ d, ui }) {
  const { theme } = d.deck;
  const pick = (next) => d.commit((now) => ({ ...now, theme: JSON.parse(JSON.stringify(next)), slides: now.slides.map((slide) => (slide.bg?.color || slide.bg?.gradient || slide.bg?.uri || slide.bg?.url ? { ...slide, bg: undefined } : slide)) }));
  const lead = THEMES.filter((item) => item.id === theme.id);
  const strip = [...lead, ...THEMES.slice(-9).filter((item) => item.id !== theme.id)].slice(0, 9);
  return (
    <>
      <AddSlide d={d} />
      <SlideMinis d={d} ui={ui} />
      <Sep />
      <Strip label="All themes" className="max-w-[min(660px,calc(100vw-420px))] gap-[3px]" all={(close) => <div className="grid grid-cols-[repeat(5,70px)] gap-[3px] sm:grid-cols-[repeat(9,70px)]">{THEMES.map((item) => <ThemeTile key={item.id} theme={item} active={item.id === theme.id} onPick={() => { pick(item); close(); }} />)}</div>}>
        {strip.map((item) => <ThemeTile key={item.id} theme={item} active={item.id === theme.id} onPick={() => pick(item)} />)}
      </Strip>
      <Sep />
      <BigMenu icon={Palette} label="Colors">
        {(close) => COLOR_SCHEMES.map((scheme) => <Item key={scheme.id} active={scheme.accents.join() === theme.accents.join()} onClick={() => { d.commit((now) => ({ ...now, theme: { ...now.theme, accents: scheme.accents } })); close(); }}><span className="flex items-center gap-2"><span className="flex">{scheme.accents.map((color) => <span key={color} className="h-4 w-3.5" style={{ background: color }} />)}</span>{scheme.name}</span></Item>)}
      </BigMenu>
      <BigMenu icon={Ruler} label="Slide|size">
        {(close) => (<>{SLIDE_SIZES.map((size) => <Item key={size.id} active={size.w === d.deck.size.w && size.h === d.deck.size.h} onClick={() => { d.commit((now) => resizeDeck(now, size.w, size.h)); close(); }}>{size.name}</Item>)}<Item icon={SlidersHorizontal} onClick={() => { close(); ui.open("size"); }}>Custom size…</Item></>)}
      </BigMenu>
      <Big icon={PaintBucket} label="Slide|background" onClick={() => ui.setSide("slide")} />
    </>
  );
}

const Effect = ({ active, onClick, art, name, disabled }) => (
  <button type="button" disabled={disabled} aria-label={name} onMouseDown={(e) => e.preventDefault()} onClick={onClick} className={cn("flex h-[46px] w-[76px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-[2px] border-2 whitespace-nowrap text-[11.5px] leading-tight outline-none [&>svg]:shrink-0 hover:bg-[#f1f1f1] focus-visible:border-[#2b66d4] disabled:opacity-40", active ? "border-[#2b66d4]" : "border-transparent")}>{art}{name}</button>
);

export function TransitionsTab({ d, ui }) {
  const now = d.slide.transition || {};
  const set = (values, key) => d.updateSlide((slide) => ({ transition: { ...slide.transition, ...values } }), key);
  const effect = ALL_TRANSITIONS.find((item) => item.id === now.type) || ALL_TRANSITIONS[0];
  const pick = (item) => { set({ type: item.id, option: item.options[0], duration: item.id === "none" ? 0.5 : now.type === "none" || !now.type ? 1 : now.duration }); if (item.id !== "none") ui.previewTransition(); };
  const off = effect.id === "none";
  const tile = (item, after) => <Effect key={item.id} active={item.id === effect.id} name={item.name} art={<TransitionArt id={item.id} />} onClick={() => { pick(item); after?.(); }} />;
  const strip = ALL_TRANSITIONS.slice(0, 5).some((item) => item.id === effect.id) ? ALL_TRANSITIONS.slice(0, 6) : [effect, ...ALL_TRANSITIONS.slice(0, 5)];
  return (
    <>
      <Strip label="All transitions" className="max-w-[min(462px,calc(100vw-560px))] min-w-[156px]" all={(close) => <div className="max-w-[472px]">{TRANSITIONS.map((group) => <div key={group.group}><Caption>{group.group}</Caption><div className="flex flex-wrap">{group.items.map((item) => tile(item, close))}</div></div>)}</div>}>{strip.map((item) => tile(item))}</Strip>
      <BigMenu art={<TransitionArt id={effect.id} />} label="Options" disabled={!effect.options.length}>
        {(close) => effect.options.map((option) => <Item key={option} active={(now.option || effect.options[0]) === option} onClick={() => { set({ option }); ui.previewTransition(); close(); }}>{option}</Item>)}
      </BigMenu>
      <Sep />
      <Col className="mx-1">
        <Row className="gap-2 text-[12px]"><Timer className="h-4 w-4" strokeWidth={1.4} /><span className={off ? "text-[#b3b3b3]" : ""}>Duration</span><Num label="Transition duration" unit="s" value={now.duration ?? 0.5} min={0.1} max={10} step={0.1} disabled={off} onChange={(duration) => set({ duration }, "duration")} /></Row>
        <Mini icon={Play} label="Preview" disabled={off} onClick={ui.previewTransition} className="justify-start gap-2">Preview</Mini>
      </Col>
      <Sep />
      <Col className="mx-1">
        <Tick label="Start On Click" checked={now.onClick !== false} onChange={(onClick) => set({ onClick })} />
        <Row><Tick label="Delay" checked={Boolean(now.auto)} onChange={(auto) => set({ auto })} /><Num label="Advance after" unit="s" value={now.delay ?? 10} max={600} disabled={!now.auto} onChange={(delay) => set({ delay }, "delay")} /></Row>
      </Col>
      <Sep />
      <Mini icon={CopyCheck} label="Apply to All Slides" className="mt-2 self-start gap-2 px-2" onClick={() => { d.commit((deck) => ({ ...deck, slides: deck.slides.map((slide) => ({ ...slide, transition: { ...now } })) })); ui.say("Transition applied to every slide"); }}>Apply to All Slides</Mini>
    </>
  );
}

export function AnimationTab({ d, ui }) {
  const items = d.slide.animations || [];
  const el = d.one;
  const active = items.find((item) => item.id === ui.anim) || items.find((item) => item.el === el?.id);
  const set = (animations, key) => d.updateSlide({ animations }, key);
  const pick = (effect) => {
    const next = active && active.el === el.id ? items.map((item) => (item.id === active.id ? { ...item, kind: effect.kind, effect: effect.id } : item)) : [...items, { id: uid(), el: el.id, kind: effect.kind, effect: effect.id, start: "click", duration: 0.5, delay: 0 }];
    set(next);
    ui.previewAnimation(el.id, { kind: effect.kind, effect: effect.id, duration: active?.duration || 0.5 });
  };
  const patch = (values, key) => set(items.map((item) => (item.id === active.id ? { ...item, ...values } : item)), key);
  const shift = (by) => { const at = items.indexOf(active); const to = at + by; if (to < 0 || to >= items.length) return; const next = [...items]; next.splice(at, 1); next.splice(to, 0, active); set(next); };
  const tile = (item, after) => <Effect key={`${item.kind}${item.id}`} disabled={!el} active={Boolean(active) && active.el === el?.id && active.kind === item.kind && active.effect === item.id} name={item.name} art={<EffectArt kind={item.kind} />} onClick={() => { pick(item); after?.(); }} />;
  const first = ANIMATIONS[0].items.slice(0, 5);
  const current = active && active.el === el?.id && ANIMATIONS.flatMap((group) => group.items).find((item) => item.kind === active.kind && item.id === active.effect);
  const strip = current && !first.includes(current) ? [current, ...first.slice(0, 4)] : first;
  const none = (after) => <Effect key="none" disabled={!el} active={Boolean(el) && !items.some((item) => item.el === el.id)} name="None" art={<EffectArt />} onClick={() => { set(items.filter((item) => item.el !== el.id)); after?.(); }} />;
  return (
    <>
      <Strip label="All animations" className="max-w-[min(462px,calc(100vw-620px))] min-w-[156px]" all={(close) => <div className="max-w-[472px]">{none(close)}{ANIMATIONS.map((group) => <div key={group.group}><Caption>{group.group}</Caption><div className="flex flex-wrap">{group.items.map((item) => tile(item, close))}</div></div>)}</div>}>{none()}{strip.map((item) => tile(item))}</Strip>
      <Sep />
      <Big icon={Play} label="Preview" disabled={!items.length} onClick={() => ui.previewAnimation()} />
      <Big icon={GalleryHorizontalEnd} label="Animation|Pane" active={ui.side === "animation"} onClick={() => ui.setSide(ui.side === "animation" ? null : "animation")} />
      <Sep />
      <Col className="mx-1">
        <Row className="gap-1 text-[12px]">Start <MiniMenu label="Start animation" disabled={!active} text={{ click: "On click", with: "With previous", after: "After previous" }[active?.start || "click"]}>{(close) => [["click", "On click"], ["with", "With previous"], ["after", "After previous"]].map(([start, label]) => <Item key={start} active={active?.start === start} onClick={() => { patch({ start }); close(); }}>{label}</Item>)}</MiniMenu></Row>
        <Row className="gap-1"><Mini icon={ChevronUp} label="Move earlier" disabled={!active} onClick={() => shift(-1)} /><Mini icon={ChevronDown} label="Move later" disabled={!active} onClick={() => shift(1)} /><Mini icon={Trash2} label="Remove animation" disabled={!active} onClick={() => set(items.filter((item) => item !== active))} /></Row>
      </Col>
      <Col className="mx-1">
        <Row className="gap-2 text-[12px]"><span className="w-12">Duration</span><Num label="Animation duration" unit="s" value={active?.duration ?? 0.5} min={0.1} max={30} step={0.1} disabled={!active} onChange={(duration) => patch({ duration }, "anim")} /></Row>
        <Row className="gap-2 text-[12px]"><span className="w-12">Delay</span><Num label="Animation delay" unit="s" value={active?.delay ?? 0} max={60} step={0.1} disabled={!active} onChange={(delay) => patch({ delay }, "anim")} /></Row>
      </Col>
      {!el && <span className="shrink-0 self-center px-2 text-[12px] text-[#767676]">{active ? effectName(active) : "Select an object to animate it"}</span>}
    </>
  );
}

const Badge = ({ icon: Icon, color, mark: Mark }) => <span className="relative"><Icon className="h-[21px] w-[21px]" strokeWidth={1.35} /><span className="absolute -bottom-0.5 -right-1 flex h-2.5 w-2.5 items-center justify-center rounded-full text-white" style={{ background: color }}><Mark className="h-2 w-2" strokeWidth={3} /></span></span>;

export function CollaborationTab({ d, ui }) {
  const { room } = d;
  const notes = d.deck.comments;
  const me = d.user?.id;
  const comments = (next) => d.commit((now) => ({ ...now, comments: next(now.comments) }));
  const open = notes.find((note) => note.id === ui.note);
  return (
    <>
      <Big icon={Users} label="Sharing" onClick={() => ui.open("share")} />
      <BigMenu icon={UserPen} label="Co-editing|Mode">
        {(close) => (<><Item active={room.mode === "fast"} onClick={() => { room.setMode("fast"); close(); }}><b>Fast</b><br /><span className="text-[11px] text-[#666]">Changes appear for everyone as you work</span></Item><Item active={room.mode === "strict"} onClick={() => { room.setMode("strict"); close(); }}><b>Strict</b><br /><span className="text-[11px] text-[#666]">Changes wait until you press Sync</span></Item></>)}
      </BigMenu>
      {room.mode === "strict" && <Big icon={RefreshCw} label={room.waiting ? `Sync|(${room.waiting} new)` : "Sync|changes"} disabled={!room.waiting && !room.unsent} onClick={room.sync} />}
      <Sep />
      <Big icon={MessageSquarePlus} label="Add|Comment" disabled={d.kind !== "slide"} onClick={ui.comment} />
      <BigMenu art={<Badge icon={MessageSquareX} color="#e5484d" mark={X} />} label="Delete" disabled={!notes.length}>
        {(close) => (<><Item disabled={!open} onClick={() => { comments((list) => list.filter((note) => note.id !== ui.note)); close(); }}>Delete selected comment</Item><Item onClick={() => { comments((list) => list.filter((note) => note.userId !== me)); close(); }}>Delete my comments</Item><Item onClick={() => { comments((list) => list.filter((note) => note.slide !== d.slide.id)); close(); }}>Delete comments on this slide</Item><Item onClick={() => { comments(() => []); close(); }}>Delete all comments</Item></>)}
      </BigMenu>
      <BigMenu art={<Badge icon={MessageSquareText} color="#2e9e4f" mark={CopyCheck} />} label="Resolve" disabled={!notes.some((note) => !note.done)}>
        {(close) => (<><Item disabled={!open} onClick={() => { comments((list) => list.map((note) => (note.id === ui.note ? { ...note, done: true } : note))); close(); }}>Resolve selected comment</Item><Item onClick={() => { comments((list) => list.map((note) => (note.userId === me ? { ...note, done: true } : note))); close(); }}>Resolve my comments</Item><Item onClick={() => { comments((list) => list.map((note) => ({ ...note, done: true }))); close(); }}>Resolve all comments</Item></>)}
      </BigMenu>
      <Sep />
      <Big icon={MessageCircleMore} label="Chat" active={ui.panel === "chat"} onClick={() => ui.setPanel("chat")} />
      <Sep />
      <Big icon={History} label="Version|History" disabled={!d.owner} onClick={() => ui.open("versions")} />
    </>
  );
}

export function ViewTab({ d, ui }) {
  const { view } = ui;
  const set = (name) => (value) => ui.setView({ [name]: value });
  return (
    <>
      <Big icon={Presentation} label="Normal" active={!view.sorter && !d.scope} onClick={() => { ui.setView({ sorter: false }); d.setScope(null); }} />
      <Big icon={LayoutGrid} label="Slide|Sorter" active={view.sorter} onClick={() => { d.setScope(null); ui.setView({ sorter: true }); }} />
      <Big icon={PanelsTopLeft} label="Slide|Master" onClick={ui.openMaster} />
      <Big icon={NotebookPen} label="Notes" active={view.notes} onClick={() => ui.setView({ notes: !view.notes })} />
      <Sep />
      <Col className="mx-1"><Row><Mini icon={ZoomIn} label="Zoom in" onClick={() => ui.zoomBy(0.1)} /><Mini icon={ZoomOut} label="Zoom out" onClick={() => ui.zoomBy(-0.1)} /></Row><MiniMenu label="Zoom level" text={`${Math.round(ui.zoom * 100)}%`}>{(close) => [0.25, 0.5, 0.75, 1, 1.5, 2].map((value) => <Item key={value} onClick={() => { ui.setZoom(value); close(); }}>{value * 100}%</Item>)}</MiniMenu></Col>
      <Big icon={Maximize} label="Fit to|Slide" active={ui.fit === "slide"} onClick={() => ui.setFit("slide")} />
      <Big icon={MoveHorizontal} label="Fit to|Width" active={ui.fit === "width"} onClick={() => ui.setFit("width")} />
      <Sep />
      <Col className="mx-1"><Tick label="Gridlines" checked={view.grid} onChange={set("grid")} /><Tick label="Guides" checked={view.guides} onChange={set("guides")} /></Col>
      <Col className="mx-1"><Tick label="Snap to objects" checked={view.snap} onChange={set("snap")} /><Tick label="Comments" checked={view.comments} onChange={set("comments")} /></Col>
      <Col className="mx-1"><Tick label="Left Panel" checked={view.left} onChange={set("left")} /><Tick label="Right Panel" checked={view.right} onChange={set("right")} /></Col>
      <Col className="mx-1"><Tick label="Status Bar" checked={view.status} onChange={set("status")} /><Tick label="Compact toolbar" checked={view.compact} onChange={set("compact")} /></Col>
    </>
  );
}

const PlugMark = ({ children, className }) => <span className={cn("flex h-[21px] min-w-[21px] items-center justify-center rounded px-0.5 text-[13px] font-bold", className)}>{children}</span>;
export const PLUGINS = [
  { id: "jitsi", label: "Jitsi", about: "Start a video call about this presentation", art: <Video className="h-5 w-5 text-[#1f7fd1]" strokeWidth={1.6} /> },
  { id: "photo", label: "Photo|Editor", about: "Crop, turn and adjust the selected picture", art: <ImageIcon className="h-5 w-5" strokeWidth={1.4} /> },
  { id: "typograf", label: "Typograf", about: "Tidy quotes, dashes and spacing", art: <PlugMark className="bg-[#1093b8] text-white">«„</PlugMark> },
  { id: "languagetool", label: "LanguageTool", about: "Check grammar with LanguageTool", art: <PlugMark className="border-b-2 border-[#4a5cf0]">LT</PlugMark> },
  { id: "thesaurus", label: "Thesaurus", about: "Find a better word", art: <PlugMark>Th</PlugMark> },
  { id: "deepl", label: "DeepL", about: "Translate text with DeepL", art: <PlugMark className="rounded-full bg-[#0f2b46] text-white"><Languages className="h-3 w-3" /></PlugMark> },
];

export function PluginsTab({ ui }) {
  return (
    <>
      <Big icon={Puzzle} label="Plugin|Manager" onClick={() => ui.open("plugins")} />
      <BigMenu icon={SlidersHorizontal} label="Background|plugins">
        {() => (<div className="w-[250px] p-1"><Tick label="Tidy typography as I finish typing" checked={ui.background.typograf} onChange={(typograf) => ui.setBackground({ typograf })} /><Tick label="Proofread slides with AI while I work" checked={ui.proof.enabled} onChange={ui.proof.toggle} /></div>)}
      </BigMenu>
      <Sep />
      {PLUGINS.filter((item) => !ui.hidden.includes(item.id)).map((item) => <Big key={item.id} art={item.art} label={item.label} active={ui.side === item.id} onClick={() => ui.setSide(ui.side === item.id ? null : item.id)} />)}
    </>
  );
}

const ACTIONS = ["Make this slide more concise", "Turn this slide into bullet points", "Add a stronger call to action", "Use a more formal tone", "Use a friendlier tone", "Fix spelling and grammar", "Explain this for a beginner"];
export function AiTab({ ui }) {
  const busy = Boolean(ui.ai.busy);
  return (
    <>
      <Big art={<Picture id="chat" />} label="AI|Chat" onClick={ui.chatAi} />
      <Sep />
      <BigMenu icon={Wand2} label="Create Quick|AI Action" disabled={busy}>
        {(close) => (<div className="w-[270px]">{[...ui.actions, ...ACTIONS].map((text) => <Item key={text} icon={AiMark} onClick={() => { close(); ui.runAi("action", { request: text }); }}>{text}</Item>)}<Item icon={SquarePlus} onClick={() => { close(); ui.open("action"); }}>Create your own action…</Item></div>)}
      </BigMenu>
      <Big icon={FileText} label="Summarization" disabled={busy} onClick={() => ui.runAi("summary")} />
      <BigMenu icon={Languages} label="Translation" disabled={busy}>
        {(close) => LANGUAGES.map(([id, name]) => <Item key={id} onClick={() => { close(); ui.runAi("translate", { request: `Translate into ${name}`, lang: id }); }}>{name}</Item>)}
      </BigMenu>
      <Big icon={AiMark} label="Generate|Presentation" disabled={busy} onClick={() => ui.open("generate")} />
      <Big icon={RotateCcw} label="Rewrite|Slides" disabled={busy} onClick={() => ui.open("rewrite")} />
      <Big icon={AudioLines} label="Prepare|Talk" disabled={busy} onClick={() => ui.runAi("talk")} />
      <Big icon={Award} label="Check Before|Presenting" disabled={busy} onClick={() => ui.runAi("check")} />
      {busy && <span role="status" className="flex shrink-0 items-center gap-2 self-center px-3 text-[12px] text-[#555]"><RefreshCw className="h-3.5 w-3.5 animate-spin" />{ui.ai.busy}</span>}
    </>
  );
}

const HOLDERS = [["title", "Title"], ["sub", "Subtitle"], ["body", "Content"], ["body2", "Second content"], ["cap", "Text"], ["cap2", "Second text"], ["pic", "Picture"]];
export function MasterTab({ d, ui }) {
  const onLayout = d.kind === "layout";
  const has = (kind) => d.page.elements.some((el) => el.ph === kind);
  const toggle = (kinds, spots) => (on) => { d.updatePage((item) => ({ ...item, elements: on ? [...item.elements, ...kinds.filter((kind) => !has(kind)).map((kind, i) => ({ id: `ph-${kind}`, type: "text", ph: kind, ...(spots?.[i] || {}) }))] : item.elements.filter((el) => !kinds.includes(el.ph)) })); d.clear(); };
  return (
    <>
      <Big art={<SlidePlus />} label="Add Slide|Master" onClick={ui.addMaster} />
      <Big art={<SlidePlus />} label="Add|Layout" onClick={ui.addLayout} />
      <Sep />
      <BigMenu icon={SquareSplitHorizontal} label="Insert|Placeholder" disabled={!onLayout}>
        {(close) => HOLDERS.map(([kind, name]) => <Item key={kind} disabled={has(kind)} onClick={() => { d.updatePage((item) => ({ ...item, elements: [...item.elements, { id: `ph-${kind}`, type: kind === "pic" ? "image" : "text", ph: kind, x: 340, y: 230, w: 600, h: 300 }] })); d.setSel([`ph-${kind}`]); close(); }}>{name}</Item>)}
      </BigMenu>
      <Col className="mx-1"><Tick label="Title" disabled={!onLayout} checked={has("title")} onChange={toggle(["title"])} /><Tick label="Footers" disabled={!onLayout} checked={has("footer")} onChange={toggle(["date", "footer", "num"])} /></Col>
      <Big art={<span className="flex h-5 w-5 items-center justify-center border border-[#444]"><X className="h-3.5 w-3.5 text-[#e5484d]" /></span>} label="Close|Master" onClick={() => { d.setScope(null); ui.setTab("Home"); }} />
    </>
  );
}

