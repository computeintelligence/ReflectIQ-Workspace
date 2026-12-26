import { useState } from "react";
import { Image as ImageIcon, Link2, Omega, Radical, Shapes } from "lucide-react";
import { Big, BigMenu, Caption, Item, Sep } from "@/components/slides/studio/ui";
import { EQUATIONS, SYMBOLS } from "@/components/slides/studio/presets";
import { SMART_GROUPS, SMART_LAYOUTS, newSmartArt, smartArtSvg } from "@/lib/smart-art";
import { SHAPES } from "@/lib/deck/shapes";
import { PHOTOS } from "@/lib/design-kit";
import { CHART_KINDS } from "@/lib/sheet/charts";
import { SHEET_SHAPES } from "@/lib/sheet/objects";
import { SPARK_KINDS } from "@/lib/sheet/sparkline";
import { cn } from "@/lib/utils";
import { Sym } from "./art";
import { TableStyles } from "./HomeTab";
import { pick } from "./shared";

const TILES = SMART_LAYOUTS.map((layout) => ({ ...layout, svg: smartArtSvg(newSmartArt(layout.id)) }));

function SmartArtGallery({ onPick }) {
  const [group, setGroup] = useState("All");
  return (
    <div className="w-[min(540px,92vw)]">
      <div className="flex gap-1 overflow-x-auto border-b border-[#e4e4e4] pb-1.5 no-scrollbar" role="group" aria-label="SmartArt type">
        {["All", ...SMART_GROUPS].map((name) => <button key={name} type="button" aria-pressed={group === name} onClick={() => setGroup(name)} className={cn("h-7 shrink-0 rounded-md px-2.5 text-[12px]", group === name ? "bg-[#e6f2ea] font-semibold text-[#1a5c38]" : "hover:bg-[#f1f1f1]")}>{name}</button>)}
      </div>
      <div className="grid grid-cols-2 gap-1.5 pt-1.5 sm:grid-cols-4">
        {TILES.filter((tile) => group === "All" || tile.group === group).map((tile) => (
          <button key={tile.id} type="button" onClick={() => onPick(tile.id)} className="flex flex-col items-center gap-1 rounded-md border border-[#e4e7ee] p-1.5 hover:border-[#217346] hover:bg-[#e6f2ea]">
            <span aria-hidden="true" className="flex h-[60px] w-full items-center justify-center overflow-hidden bg-white [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: tile.svg }} />
            <span className="text-center text-[11px] leading-tight">{tile.name}</span>
          </button>
        ))}
      </div>
      <p className="px-1 pt-2 text-[11px] text-[#5b6475]">Select cells with text first to turn them into the diagram.</p>
    </div>
  );
}

export default function InsertTab({ x }) {
  const { run, sheet, theme } = x;
  const [a, b] = theme.colors;
  const looks = [{ color: a }, { color: b }, { color: "#ffffff", outline: a }, { color: a, outline: "#262626" }, { color: b, glow: "#00000088" }, { color: "#262626", glow: a }, { color: a, i: true, font: "Georgia" }, { color: "#ffffff", outline: b, glow: b }, { color: theme.colors[4], font: "Impact" }];
  const slices = sheet.filter ? Array.from({ length: sheet.filter.area.c2 - sheet.filter.area.c1 + 1 }, (_, i) => sheet.filter.area.c1 + i) : [];
  return (
    <>
      <Big art={<Sym id="pivot" />} label="PivotTable" onClick={() => run("panel", "newPivot")} />
      <BigMenu art={<Sym id="table" />} label="Table">{(close) => <TableStyles x={x} close={close} />}</BigMenu>
      <Sep />
      <BigMenu icon={ImageIcon} label="Image">
        {(close) => (
          <div className="w-[300px]">
            <Item onClick={() => { close(); x.pickImage(); }}>Image from file</Item>
            <Item onClick={pick(close, run, "panel", "imageUrl")}>Image from web address</Item>
            <Caption>Stock photos</Caption>
            <div className="grid grid-cols-4 gap-1 p-1">{PHOTOS.map((photo) => <button key={photo.id} type="button" aria-label={photo.label} title={photo.label} onClick={() => { close(); x.imageFrom(photo.url, photo.label); }} className="h-12 overflow-hidden rounded hover:ring-2 hover:ring-[#217346]"><img src={photo.url.replace("w=1600", "w=160")} alt="" loading="lazy" className="h-full w-full object-cover" /></button>)}</div>
          </div>
        )}
      </BigMenu>
      <BigMenu icon={Shapes} label="Shape">
        {(close) => (
          <div className="w-[290px]">
            {[...new Set(SHEET_SHAPES.map((shape) => shape.group))].map((group) => (
              <div key={group}>
                <Caption>{group}</Caption>
                <div className="grid grid-cols-7 gap-1 px-1">{SHEET_SHAPES.filter((shape) => shape.group === group).map((shape) => <button key={shape.id} type="button" aria-label={shape.name} title={shape.name} onClick={pick(close, run, "shape", shape.id)} className="flex h-9 items-center justify-center rounded hover:bg-[#e6f2ea]"><svg width="24" height="20" viewBox="-1 -1 26 22" aria-hidden="true"><path d={SHAPES[shape.id].d(24, 20)} fill="none" stroke="#333" strokeWidth="1.300" /></svg></button>)}</div>
              </div>
            ))}
          </div>
        )}
      </BigMenu>
      <BigMenu art={<Sym id="smart" />} label="SmartArt">{(close) => <SmartArtGallery onPick={(id) => { close(); run("smartart", id); }} />}</BigMenu>
      <Sep />
      <Big art={<Sym id="recChart" />} label="Recommended|Chart" onClick={() => run("panel", "recommended")} />
      <BigMenu art={<Sym id="chart" />} label="Chart" className="w-[230px]">{(close) => CHART_KINDS.map((kind) => <Item key={kind.id} onClick={pick(close, run, "chart", kind.id)}>{kind.name}</Item>)}</BigMenu>
      <BigMenu art={<Sym id="spark" />} label="Sparkline">{(close) => SPARK_KINDS.map(([id, name]) => <Item key={id} onClick={pick(close, run, "panel", `spark:${id}`)}>{name}</Item>)}</BigMenu>
      <Sep />
      <Big art={<Sym id="comment" />} label="Comment" onClick={() => x.comment()} />
      <Big icon={Link2} label="Link" onClick={() => run("dialog", "link")} />
      <Sep />
      <BigMenu art={<Sym id="slicer" />} label="Slicer" disabled={!sheet.filter}>{(close) => <><Caption>Filter by</Caption>{slices.map((c) => <Item key={c} onClick={pick(close, run, "slicer", c)}>{x.calc.text(x.index, sheet.filter.area.r1, c) || "Column"}</Item>)}</>}</BigMenu>
      <Sep />
      <BigMenu art={<Sym id="textBox" />} label="Text|Box">{(close) => <><Item onClick={pick(close, run, "textBox")}>Horizontal text box</Item><Item onClick={() => { close(); run("shape", "round"); }}>Box with a fill</Item></>}</BigMenu>
      <BigMenu art={<Sym id="textArt" />} label="Text|Art">{(close) => <div className="grid w-[250px] grid-cols-3 gap-1">{looks.map((look, i) => <button key={i} type="button" aria-label={`Text art ${i + 1}`} onClick={pick(close, run, "textArt", look)} className="rounded border border-[#e2e2e2] bg-[#f6f6f6] py-2 text-[26px] font-bold hover:border-[#217346]" style={{ fontFamily: look.font, color: look.color, fontStyle: look.i ? "italic" : undefined, WebkitTextStroke: look.outline ? `1px ${look.outline}` : undefined, textShadow: look.glow ? `0 1px 5px ${look.glow}` : undefined }}>Ab</button>)}</div>}</BigMenu>
      <Big art={<Sym id="headFoot" />} label="Header &|Footer" onClick={() => run("panel", "headers")} />
      <Sep />
      <BigMenu icon={Radical} label="Equation">{(close) => <div className="w-[320px]">{EQUATIONS.map(([name, text]) => <Item key={name} hint={name} onClick={pick(close, run, "equation", text)}><span className="font-serif text-[15px]">{text}</span></Item>)}</div>}</BigMenu>
      <BigMenu icon={Omega} label="Symbol">{() => <div className="grid w-[290px] grid-cols-10">{SYMBOLS.map((mark) => <button key={mark} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => x.symbol(mark)} className="flex h-7 items-center justify-center rounded text-[15px] hover:bg-[#e6f2ea]">{mark}</button>)}</div>}</BigMenu>
    </>
  );
}
