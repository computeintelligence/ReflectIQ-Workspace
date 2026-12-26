import { Big, BigMenu, Caption, Col, Item, Num, Sep, Tick } from "@/components/slides/studio/ui";
import { MARGINS, PAPERS } from "@/lib/sheet/pages";
import { THEMES } from "@/lib/sheet/themes";
import { Sym } from "./art";
import { pick } from "./shared";

const PLACES = [["left", "Align left"], ["center", "Align centre"], ["right", "Align right"], ["top", "Align top"], ["middle", "Align middle"], ["bottom", "Align bottom"], ["across", "Distribute horizontally"], ["down", "Distribute vertically"]];

export default function LayoutTab({ x }) {
  const { run, sheet, picked } = x;
  const { print = {}, breaks } = sheet;
  const none = !picked.length;
  const many = picked.length > 1;
  const set = (patch) => run("print", patch);
  const fit = { w: 1, h: 0, ...print.fit };
  return (
    <>
      <BigMenu art={<Sym id="margins" />} label="Margins">{(close) => <>{Object.entries(MARGINS).map(([id, [name, mm]]) => <Item key={id} active={(print.margins || "normal") === id} hint={`${mm[0]} / ${mm[1]} mm`} onClick={() => { set({ margins: id }); close(); }}>{name}</Item>)}<Item active={Array.isArray(print.margins)} onClick={pick(close, run, "panel", "print")}>Custom margins…</Item></>}</BigMenu>
      <BigMenu art={<Sym id="orient" />} label="Orientation">{(close) => [[true, "Portrait"], [false, "Landscape"]].map(([portrait, name]) => <Item key={name} active={Boolean(print.portrait) === portrait} onClick={() => { set({ portrait }); close(); }}>{name}</Item>)}</BigMenu>
      <BigMenu art={<Sym id="size" />} label="Size">{(close) => PAPERS.map(([id, name, w, h]) => <Item key={id} active={(print.size || "A4") === id} hint={`${w} × ${h} mm`} onClick={() => { set({ size: id }); close(); }}>{name}</Item>)}</BigMenu>
      <BigMenu art={<Sym id="printArea" />} label="Print|Area">{(close) => <><Item onClick={pick(close, run, "printArea", "set")}>Set print area</Item><Item disabled={!print.area} onClick={pick(close, run, "printArea", "add")}>Add to print area</Item><Item disabled={!print.area} onClick={pick(close, run, "printArea", "clear")}>Clear print area</Item></>}</BigMenu>
      <BigMenu art={<Sym id="breaks" />} label="Breaks">{(close) => <><Item onClick={pick(close, run, "pageBreak", "cols")}>Insert column break</Item><Item onClick={pick(close, run, "pageBreak", "rows")}>Insert row break</Item><Item disabled={!breaks} onClick={pick(close, run, "pageBreak", "remove")}>Remove break here</Item><Item disabled={!breaks} onClick={pick(close, run, "pageBreak", "clear")}>Reset all breaks</Item></>}</BigMenu>
      <Big art={<Sym id="headFoot" />} label="Header &|Footer" onClick={() => run("panel", "headers")} />
      <BigMenu art={<Sym id="scale" />} label="Scale to|Fit">
        {() => (
          <div className="w-[230px] space-y-1 p-1 text-[12.5px]">
            <Caption>Pages</Caption>
            {[["w", "Width"], ["h", "Height"]].map(([key, name]) => <div key={key} className="flex items-center justify-between px-2">{name}<select aria-label={`${name} in pages`} disabled={Boolean(print.scale)} value={fit[key]} onChange={(event) => set({ fit: { ...fit, [key]: Number(event.target.value) } })} className="h-7 rounded border border-[#d4d4d4] bg-white px-1"><option value={0}>Automatic</option>{[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} {n === 1 ? "page" : "pages"}</option>)}</select></div>)}
            <div className="flex items-center justify-between px-2"><Tick label="Scale" checked={Boolean(print.scale)} onChange={(on) => set({ scale: on ? 100 : undefined })} /><Num label="Scale" unit="%" value={print.scale || 100} min={10} max={400} step={5} disabled={!print.scale} onChange={(scale) => set({ scale })} /></div>
          </div>
        )}
      </BigMenu>
      <BigMenu art={<Sym id="titles" />} label="Print|Titles">{(close) => <><Item active={Boolean(print.titles?.rows)} onClick={pick(close, run, "printTitles", "rows")}>Repeat the selected rows at the top</Item><Item active={Boolean(print.titles?.cols)} onClick={pick(close, run, "printTitles", "cols")}>Repeat the selected columns at the left</Item><Item disabled={!print.titles} onClick={pick(close, run, "printTitles", "clear")}>Don&apos;t repeat</Item></>}</BigMenu>
      <Sep />
      <Big art={<Sym id="rtl" />} label="Sheet|right-to-left" active={Boolean(sheet.rtl)} onClick={() => run("rtl")} />
      <Col className="mx-1"><Tick label="Print Gridlines" checked={Boolean(print.lines)} onChange={(lines) => set({ lines })} /><Tick label="Print Headings" checked={Boolean(print.heads)} onChange={(heads) => set({ heads })} /></Col>
      <Sep />
      <BigMenu art={<Sym id="forward" />} label="Bring|Forward" disabled={none}>{(close) => <><Item onClick={pick(close, run, "orderObject", { id: x.chosen, front: true })}>Bring to front</Item><Item onClick={pick(close, run, "stepObject", 1)}>Bring forward</Item></>}</BigMenu>
      <BigMenu art={<Sym id="backward" />} label="Send|Backward" disabled={none}>{(close) => <><Item onClick={pick(close, run, "orderObject", { id: x.chosen })}>Send to back</Item><Item onClick={pick(close, run, "stepObject", -1)}>Send backward</Item></>}</BigMenu>
      <BigMenu art={<Sym id="align" />} label="Align" disabled={!many}>{(close) => PLACES.map(([how, name]) => <Item key={how} onClick={pick(close, run, "alignObjects", how)}>{name}</Item>)}</BigMenu>
      <BigMenu art={<Sym id="group" />} label="Group" disabled={none}>{(close) => <><Item disabled={!many} onClick={pick(close, run, "groupObjects", true)}>Group</Item><Item onClick={pick(close, run, "groupObjects", false)}>Ungroup</Item></>}</BigMenu>
      <BigMenu art={<Sym id="merge" />} label="Merge|Shapes" disabled={!many}>{(close) => [["union", "Union"], ["combine", "Combine"], ["subtract", "Subtract"], ["intersect", "Intersect"]].map(([op, name]) => <Item key={op} onClick={pick(close, run, "mergeShapes", op)}>{name}</Item>)}</BigMenu>
      <Sep />
      <BigMenu art={<Sym id="colors" />} label="Colors">{(close) => THEMES.map((theme) => <Item key={theme.id} active={x.theme.id === theme.id} onClick={pick(close, run, "theme", theme.id)}><span className="flex items-center gap-2"><span className="flex">{theme.colors.map((color) => <i key={color} className="h-4 w-3.5" style={{ background: color }} />)}</span>{theme.name}</span></Item>)}</BigMenu>
    </>
  );
}
