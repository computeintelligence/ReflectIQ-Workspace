import { ArrowDown, ArrowUp, Columns3, FlipVertical2, Play, Rows3, Trash2, X } from "lucide-react";
import { Item, Mini, MiniMenu, Num, Swatches, Tick, field, ghost } from "@/components/slides/studio/ui";
import { PLUGIN_PANELS } from "@/components/slides/studio/PluginPanels";
import { effectName } from "@/lib/deck/animations";
import { htmlToText, layoutOf } from "@/lib/deck/model";
import { colorOf, fontStack } from "@/lib/deck/themes";
import { SHAPES } from "@/lib/deck/shapes";
import { cn } from "@/lib/utils";

const Line = ({ label, children }) => <div className="flex min-h-[30px] items-center justify-between gap-2"><span className="text-[#555]">{label}</span><span className="flex items-center gap-1">{children}</span></div>;
const Part = ({ title, children }) => <section className="space-y-1.5 border-b border-[#ececec] px-3 py-3 last:border-0"><h3 className="text-[12px] font-semibold">{title}</h3>{children}</section>;
const Slide = ({ label, value, min, max, step = 1, onChange }) => <label className="block"><span className="flex justify-between text-[#555]"><span>{label}</span><span>{value}</span></span><input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} className="w-full accent-[#2b66d4]" /></label>;

function Colour({ label, value, theme, onPick, none, disabled }) {
  return <Line label={label}><MiniMenu label={label} disabled={disabled} art={<span className="h-4 w-7 rounded-sm border border-black/20" style={{ background: value && value !== "none" ? colorOf(value, theme) : "linear-gradient(to top right, #fff 46%, #e5484d 48%, #e5484d 52%, #fff 54%)" }} />}>{() => <Swatches value={value} theme={theme} none={none} onPick={onPick} />}</MiniMenu></Line>;
}

function Place({ d, el }) {
  const set = (name) => (value) => d.mapEls([el.id], (_, now) => ({ x: now.x, y: now.y, w: now.w, h: now.h, [name]: value }), `size-${name}`);
  return (
    <Part title="Size and position">
      <div className="grid grid-cols-2 gap-1.5">{[["x", "X"], ["y", "Y"], ["w", "Width"], ["h", "Height"]].map(([name, label]) => <label key={name} className="text-[#555]">{label}<Num label={label} value={el[name]} min={name === "w" || name === "h" ? 1 : -4000} max={6000} onChange={set(name)} className="w-full" /></label>)}</div>
      {!SHAPES[el.shape]?.line && <Line label="Rotation"><Num label="Rotation" value={el.rot || 0} min={0} max={359} step={15} unit="°" onChange={(rot) => d.patch({ rot }, "rot")} /></Line>}
      <Slide label="Opacity" value={Math.round((el.opacity ?? 1) * 100)} min={5} max={100} onChange={(value) => d.patch({ opacity: value / 100 }, "opacity")} />
      <Tick label="Shadow" checked={Boolean(el.shadow)} onChange={(shadow) => d.patch({ shadow })} />
      {d.kind === "slide" && el.ph && d.page.elements.find((item) => item.id === el.id)?.x !== undefined && <button type="button" className={cn(ghost, "w-full")} onClick={() => d.mapEls([el.id], () => ({ x: undefined, y: undefined, w: undefined, h: undefined, rot: undefined }))}>Reset to layout</button>}
    </Part>
  );
}

function SlidePart({ d, ui }) {
  const { page } = d;
  const { theme } = d.deck;
  const bg = page.bg || {};
  const set = (value, key) => d.updatePage((item) => ({ ...item, bg: value }), key);
  return (
    <>
      <Part title={d.kind === "slide" ? "Slide background" : "Background"}>
        <Colour label="Solid colour" value={bg.color} theme={theme} onPick={(color) => set({ color }, "bg")} />
        <Line label="Gradient"><MiniMenu label="Gradient" text="Choose">{(close) => [["a1", "a2"], ["a1", "a5"], ["a3", "a1"], ["a4", "a2"], ["a6", "a5"], ["ink", "a1"], ["paper", "a1"]].map((pair) => <Item key={pair.join()} onClick={() => { set({ gradient: pair }); close(); }}><span className="block h-6 rounded" style={{ background: `linear-gradient(135deg, ${colorOf(pair[0], theme)}, ${colorOf(pair[1], theme)})` }} /></Item>)}</MiniMenu></Line>
        <div className="flex gap-1.5"><button type="button" className={cn(ghost, "flex-1 px-1")} onClick={() => ui.pickImage("bg")}>Picture…</button><button type="button" className={cn(ghost, "flex-1 px-1")} disabled={!page.bg} onClick={() => set(undefined)}>Use theme</button></div>
        {d.kind === "slide" && <button type="button" className={cn(ghost, "w-full")} disabled={!page.bg} onClick={() => d.commit((now) => ({ ...now, slides: now.slides.map((slide) => ({ ...slide, bg: page.bg })) }))}>Apply to all slides</button>}
      </Part>
      {d.kind === "slide" ? (
        <Part title="This slide">
          <Line label="Layout"><span>{layoutOf(d.deck, page).name}</span></Line>
          <Tick label="Hide during the show" checked={Boolean(page.hidden)} onChange={(hidden) => d.updateSlide({ hidden })} />
        </Part>
      ) : (
        <Part title={d.kind === "master" ? "Slide master" : "Layout"}>
          <input aria-label="Name" value={page.name} onChange={(event) => { const name = event.target.value; d.updatePage((item) => ({ ...item, name }), "name"); }} className={field} />
          <button type="button" className={cn(ghost, "w-full")} onClick={ui.deleteMasterPage}><Trash2 className="h-4 w-4" />Delete</button>
        </Part>
      )}
      {d.kind === "slide" && <Part title="Speaker notes"><textarea aria-label="Speaker notes" rows={5} value={page.notes || ""} onChange={(event) => d.updateSlide({ notes: event.target.value }, "notes")} className={cn(field, "h-auto py-1.5")} /></Part>}
    </>
  );
}

function ShapePart({ d, el, ui }) {
  const { theme } = d.deck;
  const line = SHAPES[el.shape]?.line;
  return (
    <Part title={SHAPES[el.shape]?.name || "Shape"}>
      {!line && <Colour label="Fill" value={el.fill} theme={theme} none="No fill" onPick={(fill) => d.patch({ fill }, "fill")} />}
      <Colour label={line ? "Colour" : "Outline"} value={el.stroke} theme={theme} none={line ? undefined : "No outline"} onPick={(stroke) => d.patch({ stroke, strokeW: stroke === "none" ? 0 : el.strokeW || 3 }, "stroke")} />
      <Line label="Line width"><Num label="Line width" value={el.strokeW || 0} max={60} onChange={(strokeW) => d.patch({ strokeW, ...(strokeW && (!el.stroke || el.stroke === "none") ? { stroke: "ink" } : {}) }, "strokeW")} /></Line>
      <Line label="Style"><MiniMenu label="Line style" text={{ dash: "Dashed", dot: "Dotted" }[el.dash] || "Solid"}>{(close) => [["", "Solid"], ["dash", "Dashed"], ["dot", "Dotted"]].map(([dash, name]) => <Item key={name} active={(el.dash || "") === dash} onClick={() => { d.patch({ dash }); close(); }}>{name}</Item>)}</MiniMenu></Line>
      <button type="button" className={cn(ghost, "w-full")} onClick={() => d.patch({ flip: !el.flip })}><FlipVertical2 className="h-4 w-4" />Flip vertically</button>
      {!line && <button type="button" className={cn(ghost, "w-full")} onClick={() => ui.open("changeShape")}>Change shape…</button>}
    </Part>
  );
}

function ImagePart({ d, el, ui }) {
  return (
    <Part title={el.type === "chart" ? "Chart" : "Picture"}>
      {el.type === "chart" ? <button type="button" className={cn(ghost, "w-full")} onClick={() => ui.open("chart", { id: el.id, chart: el.chart })}>Edit data and style</button> : (
        <>
          <button type="button" className={cn(ghost, "w-full")} onClick={() => ui.pickImage()}>{el.uri || el.url ? "Replace picture" : "Add picture"}</button>
          {(el.uri || el.url) && <button type="button" className={cn(ghost, "w-full")} onClick={() => ui.setSide("photo")}>Edit picture</button>}
          <Line label="Fit"><MiniMenu label="Picture fit" text={{ contain: "Whole", stretch: "Stretch" }[el.fit] || "Fill"}>{(close) => [["cover", "Fill the frame"], ["contain", "Show the whole picture"], ["stretch", "Stretch"]].map(([fit, name]) => <Item key={fit} active={(el.fit || "cover") === fit} onClick={() => { d.patch({ fit }); close(); }}>{name}</Item>)}</MiniMenu></Line>
          <Slide label="Rounded corners" value={el.radius || 0} min={0} max={200} onChange={(radius) => d.patch({ radius }, "radius")} />
          <Colour label="Border" value={el.stroke} theme={d.deck.theme} none="No border" onPick={(stroke) => d.patch({ stroke, strokeW: stroke === "none" ? 0 : el.strokeW || 4 }, "stroke")} />
        </>
      )}
      <label className="block text-[#555]">Description for screen readers<input aria-label="Picture description" value={el.alt || ""} onChange={(event) => d.patch({ alt: event.target.value }, "alt")} className={cn(field, "mt-1")} /></label>
    </Part>
  );
}

function TextPart({ d, el }) {
  return (
    <Part title="Paragraph">
      <Line label="Line spacing"><Num label="Line spacing" value={el.lh} min={0.7} max={4} step={0.1} onChange={(lh) => d.patch({ lh }, "lh")} /></Line>
      <Line label="Letter spacing"><Num label="Letter spacing" value={el.track || 0} min={-5} max={40} onChange={(track) => d.patch({ track }, "track")} /></Line>
      <Line label="Inner margin"><Num label="Inner margin" value={el.pad} max={120} onChange={(pad) => d.patch({ pad }, "pad")} /></Line>
      <Tick label="All capitals" checked={Boolean(el.caps)} onChange={(caps) => d.patch({ caps })} />
      {el.type === "text" && <Colour label="Box fill" value={el.fill} theme={d.deck.theme} none="No fill" onPick={(fill) => d.patch({ fill: fill === "none" ? undefined : fill }, "fill")} />}
    </Part>
  );
}

function ArtPart({ d, el }) {
  const { theme } = d.deck;
  return (
    <Part title="Text art">
      <p className="truncate rounded bg-[#f4f6fb] py-3 text-center text-[24px]" style={{ fontFamily: fontStack(el.font), color: colorOf(el.color, theme), WebkitTextStroke: el.outline ? `1px ${colorOf(el.outline, theme)}` : undefined, textShadow: el.glow ? `0 1px 5px ${colorOf(el.glow, theme)}` : undefined }}>{htmlToText(el.html) || "Text"}</p>
      <Colour label="Colour" value={el.color} theme={theme} onPick={(color) => d.format("color", color)} />
      <Colour label="Outline" value={el.outline} theme={theme} none="None" onPick={(outline) => d.patch({ outline: outline === "none" ? "" : outline }, "outline")} />
      <Colour label="Glow" value={el.glow} theme={theme} none="None" onPick={(glow) => d.patch({ glow: glow === "none" ? "" : glow }, "glow")} />
    </Part>
  );
}

function TablePart({ d, el }) {
  const look = { head: "a1", line: "#d4d4d8", band: true, header: true, ...el.look };
  const set = (values) => d.patch({ look: { ...look, ...values } }, "look");
  const [r, c] = d.edit?.cell || [el.rows.length - 1, el.rows[0].length - 1];
  const rows = (change) => { d.setEdit(null); d.patch(change(el.rows)); };
  const blank = () => el.rows[0].map(() => "");
  return (
    <Part title="Table">
      <p className="text-[11.5px] text-[#666]">Works on the cell you are in, or the last one.</p>
      <div className="grid grid-cols-2 gap-1.5">
        <button type="button" className={cn(ghost, "px-1")} onClick={() => rows((all) => ({ rows: [...all.slice(0, r + 1), blank(), ...all.slice(r + 1)], h: el.h + el.h / all.length }))}><Rows3 className="h-4 w-4" />Add row</button>
        <button type="button" className={cn(ghost, "px-1")} onClick={() => rows((all) => ({ rows: all.map((row) => [...row.slice(0, c + 1), "", ...row.slice(c + 1)]) }))}><Columns3 className="h-4 w-4" />Add col</button>
        <button type="button" className={cn(ghost, "px-1")} disabled={el.rows.length < 2} onClick={() => rows((all) => ({ rows: all.filter((_, i) => i !== r), h: el.h - el.h / all.length }))}>Delete row</button>
        <button type="button" className={cn(ghost, "px-1")} disabled={el.rows[0].length < 2} onClick={() => rows((all) => ({ rows: all.map((row) => row.filter((_, i) => i !== c)) }))}>Delete col</button>
      </div>
      <Tick label="Header row" checked={look.header} onChange={(header) => set({ header })} />
      <Tick label="Banded rows" checked={look.band} onChange={(band) => set({ band })} />
      <Colour label="Header colour" value={look.head} theme={d.deck.theme} onPick={(head) => set({ head })} />
      <Colour label="Borders" value={look.line} theme={d.deck.theme} none="No borders" onPick={(line) => set({ line })} />
    </Part>
  );
}

function AnimationPart({ d, ui }) {
  const items = d.slide.animations || [];
  const move = (i, by) => { const next = [...items]; const [item] = next.splice(i, 1); next.splice(i + by, 0, item); d.updateSlide({ animations: next }); };
  return (
    <Part title="Animation order">
      {!items.length && <p className="text-[#767676]">Select an object, then pick an effect.</p>}
      {items.map((item, i) => {
        const el = d.scene.elements.find((one) => one.id === item.el);
        return (
          <div key={item.id} className={cn("flex items-center gap-1 rounded border px-1.5 py-1", ui.anim === item.id ? "border-[#2b66d4] bg-[#eef3fd]" : "border-[#e2e2e2]")}>
            <button type="button" className="min-w-0 flex-1 text-left" onClick={() => { ui.setAnim(item.id); d.setSel([item.el]); }}><span className="block truncate font-medium">{i + 1}. {effectName(item)}</span><span className="block truncate text-[11px] text-[#666]">{htmlToText(el?.html) || SHAPES[el?.shape]?.name || el?.type || "Object"}</span></button>
            <Mini icon={ArrowUp} label="Move earlier" disabled={!i} onClick={() => move(i, -1)} /><Mini icon={ArrowDown} label="Move later" disabled={i === items.length - 1} onClick={() => move(i, 1)} /><Mini icon={X} label="Remove" onClick={() => d.updateSlide({ animations: items.filter((one) => one !== item) })} />
          </div>
        );
      })}
      <button type="button" className={cn(ghost, "w-full")} disabled={!items.length} onClick={() => ui.previewAnimation()}><Play className="h-4 w-4" />Play all</button>
    </Part>
  );
}

const TITLES = { slide: "Slide settings", shape: "Shape settings", image: "Picture settings", text: "Paragraph settings", table: "Table settings", art: "Text art settings", animation: "Animation pane" };

export const sideFits = (side, el) => ({ slide: true, shape: el?.type === "shape", image: ["image", "chart"].includes(el?.type), text: ["text", "shape", "table"].includes(el?.type) && !SHAPES[el.shape]?.line, table: el?.type === "table", art: ["text", "shape"].includes(el?.type) && !SHAPES[el.shape]?.line })[side] ?? true;

export default function RightPanel({ d, ui }) {
  const { side } = ui;
  if (!side) return null;
  const Plugin = PLUGIN_PANELS[side];
  const el = d.one;
  const fits = sideFits(side, el);
  return (
    <aside className="flex w-[236px] shrink-0 flex-col border-l border-[#d4d4d4] bg-white text-[12.5px]" aria-label={Plugin?.title || TITLES[side]}>
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-[#ececec] px-3"><h2 className="text-[13px] font-semibold">{Plugin?.title || TITLES[side]}</h2><Mini icon={X} label="Close panel" onClick={() => ui.setSide(null)} /></div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {Plugin ? <Plugin.Body d={d} ui={ui} /> : !fits ? <p className="p-4 text-[#767676]">Select something on the slide to change it here.</p> : (
          <>
            {side === "slide" && <SlidePart d={d} ui={ui} />}
            {side === "shape" && <ShapePart d={d} el={el} ui={ui} />}
            {side === "image" && <ImagePart d={d} el={el} ui={ui} />}
            {side === "text" && <TextPart d={d} el={el} />}
            {side === "table" && <TablePart d={d} el={el} />}
            {side === "art" && <ArtPart d={d} el={el} />}
            {side === "animation" && <AnimationPart d={d} ui={ui} />}
            {["shape", "image", "text", "table", "art"].includes(side) && el && <Place d={d} el={el} />}
          </>
        )}
      </div>
    </aside>
  );
}
