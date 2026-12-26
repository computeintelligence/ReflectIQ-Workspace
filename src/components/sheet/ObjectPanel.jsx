import { useState } from "react";
import { ArrowDownToLine, ArrowUpToLine, Copy, Download, Trash2 } from "lucide-react";
import SmartArtPanel from "@/components/composer/docs/panels/SmartArtPanel";
import { Num, Swatches, Tick, field, ghost } from "@/components/slides/studio/ui";
import { SMART_PALETTES, SMART_STYLES } from "@/lib/smart-art";
import { CHART_COLOURS, CHART_KINDS, chartData, chartSvg } from "@/lib/sheet/charts";
import { nameTarget } from "@/lib/sheet/model";
import { SHEET_SHAPES } from "@/lib/sheet/objects";
import { cn } from "@/lib/utils";

const Label = ({ text, children }) => <label className="block text-[12px] text-[#4b5262]">{text}<span className="mt-0.5 block text-[#262626]">{children}</span></label>;
const Dots = ({ colors }) => <span className="flex">{colors.slice(0, 5).map((color) => <i key={color} className="h-5 flex-1" style={{ background: color }} />)}</span>;

function ChartForm({ item, wb, set, onDownload }) {
  const { data } = item;
  const [source, setSource] = useState(null);
  const patch = (values, key) => set({ data: { ...data, ...values } }, key);
  const info = chartData(wb.calc, wb.index, data);
  const apply = () => { if (source !== null && source.trim()) patch({ source: source.trim().replace(/^=/, "") }); setSource(null); };
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-5 gap-1" role="group" aria-label="Chart type">
        {CHART_KINDS.map((kind) => (
          <button key={kind.id} type="button" aria-label={kind.name} title={kind.name} aria-pressed={data.type === kind.id} onClick={() => patch({ type: kind.id })} className={cn("flex h-11 items-center justify-center overflow-hidden rounded border [&>svg]:h-full [&>svg]:w-full", data.type === kind.id ? "border-2 border-[#217346]" : "border-[#e2e5ec] hover:border-[#217346]")} dangerouslySetInnerHTML={{ __html: chartSvg(info, { type: kind.id, palette: data.palette, legend: false }, 150, 100) }} />
        ))}
      </div>
      <Label text="Title"><input value={data.title || ""} maxLength={120} onChange={(event) => patch({ title: event.target.value }, "title")} className={field} /></Label>
      <Label text="Cells"><input value={source ?? data.source} spellCheck={false} onChange={(event) => setSource(event.target.value)} onBlur={apply} onKeyDown={(event) => { if (event.key === "Enter") apply(); }} className={cn(field, "font-mono text-[12px]")} /></Label>
      <button type="button" className={cn(ghost, "w-full")} onClick={() => patch({ source: nameTarget(wb.sheet, wb.area) })}>Use the selected cells</button>
      <div className="grid grid-cols-2 gap-x-2">
        <Tick label="Series in rows" checked={Boolean(data.byRow)} onChange={(byRow) => patch({ byRow })} />
        <Tick label="Heading row" checked={Boolean(info.head)} onChange={(header) => patch({ header })} />
        <Tick label="Label column" checked={Boolean(info.names)} onChange={(labels) => patch({ labels })} />
        <Tick label="Legend" checked={data.legend !== false} onChange={(legend) => patch({ legend })} />
        <Tick label="Show values" checked={Boolean(data.values)} onChange={(values) => patch({ values })} />
        <Tick label="Full numbers" checked={Boolean(data.fullLabels)} onChange={(fullLabels) => patch({ fullLabels })} />
      </div>
      <div className="grid grid-cols-5 gap-1" role="group" aria-label="Chart colours">
        {CHART_COLOURS.map((item2) => <button key={item2.id} type="button" aria-label={item2.name} title={item2.name} aria-pressed={!data.colors && data.palette === item2.id} onClick={() => patch({ palette: item2.id, colors: undefined })} className={cn("overflow-hidden rounded border-2", data.palette === item2.id ? "border-[#217346]" : "border-transparent")}><Dots colors={item2.colors} /></button>)}
      </div>
      <button type="button" className={cn(ghost, "w-full")} onClick={onDownload}><Download className="h-4 w-4" aria-hidden="true" />Download as a picture</button>
    </div>
  );
}

function ShapeForm({ item, set, locked }) {
  const { data } = item;
  const patch = (values, key) => set({ data: { ...data, ...values } }, key);
  return (
    <div className="space-y-3">
      <Label text="Words"><textarea disabled={locked} value={data.text || ""} rows={2} maxLength={400} onChange={(event) => patch({ text: event.target.value }, "text")} className={cn(field, "h-auto resize-y py-1.5")} /></Label>
      <Label text="Shape"><select value={data.shape} onChange={(event) => patch({ shape: event.target.value, merged: undefined })} className={field}>{SHEET_SHAPES.map((shape) => <option key={shape.id} value={shape.id}>{shape.name}</option>)}</select></Label>
      <div className="flex items-center justify-between text-[12px]">Text size<Num label="Text size" value={data.size || 16} min={8} max={96} onChange={(size) => patch({ size })} /></div>
      {[["fill", "Fill"], ["line", "Outline"], ["color", "Text"]].map(([key, name]) => <details key={key} className="rounded border border-[#e2e5ec]"><summary className="flex cursor-pointer items-center justify-between px-2 py-1.5 text-[12px]">{name}<i className="h-4 w-8 rounded-sm border border-black/15" style={{ background: data[key] }} /></summary><Swatches value={data[key]} none={key === "color" ? undefined : "None"} onPick={(colour) => patch({ [key]: colour }, key)} /></details>)}
    </div>
  );
}

// The side panel for whatever is selected on top of the cells.
export default function ObjectPanel({ item, wb, run, busy, onFill, onDownload }) {
  const set = (patch, key) => run("setObject", item.id, patch, key);
  const { data } = item;
  return (
    <div>
      {item.kind === "smartart" ? (
        <>
          <div className="space-y-2 px-3 pt-3">
            <div className="grid grid-cols-3 gap-1" role="group" aria-label="Diagram style">{SMART_STYLES.map((style) => <button key={style.id} type="button" aria-pressed={data.style === style.id} onClick={() => set({ data: { ...data, style: style.id } })} className={cn(ghost, "h-7 px-1", data.style === style.id && "border-[#217346] bg-[#e6f2ea]")}>{style.name}</button>)}</div>
            <div className="grid max-h-[92px] grid-cols-4 gap-1 overflow-y-auto" role="group" aria-label="Diagram colours">{SMART_PALETTES.map((palette) => <button key={palette.id} type="button" aria-label={palette.name} title={palette.name} aria-pressed={data.palette === palette.id} onClick={() => set({ data: { ...data, palette: palette.id } })} className={cn("overflow-hidden rounded border-2", data.palette === palette.id ? "border-[#217346]" : "border-transparent")}><Dots colors={palette.colors} /></button>)}</div>
          </div>
          <SmartArtPanel data={data} onChange={(next) => set({ data: next }, "smartart")} onFill={onFill} busy={busy} />
        </>
      ) : (
        <div className="p-3">
          {item.kind === "chart" && <ChartForm key={item.id} item={item} wb={wb} set={set} onDownload={onDownload} />}
          {item.kind === "shape" && <ShapeForm item={item} set={set} locked={Boolean(wb.sheet.locked && !item.textFree)} />}
          {item.kind === "ink" && <div className="space-y-2"><Label text="Colour"><input type="color" value={data.color} onChange={(event) => set({ data: { ...data, color: event.target.value } }, "ink")} className="h-8 w-14 rounded border border-[#d4d4d4] bg-white p-0.5" /></Label><div className="flex items-center justify-between text-[12px]">Thickness<Num label="Thickness" value={data.width} min={1} max={40} onChange={(width) => set({ data: { ...data, width } })} /></div></div>}
          {item.kind === "slicer" && <Label text="Title"><input value={data.title} maxLength={80} onChange={(event) => set({ data: { ...data, title: event.target.value } }, "title")} className={field} /></Label>}
          {item.kind === "image" && <Label text="Description, for people who can't see it"><textarea value={data.alt || ""} rows={2} maxLength={300} onChange={(event) => set({ data: { ...data, alt: event.target.value } }, "alt")} className={cn(field, "h-auto resize-y py-1.5")} /></Label>}
        </div>
      )}
      <div className="grid grid-cols-2 gap-1.5 border-t border-[#e7e9ee] p-3">
        <button type="button" className={ghost} onClick={() => run("copyObject", item.id)}><Copy className="h-4 w-4" aria-hidden="true" />Copy</button>
        <button type="button" className={ghost} onClick={() => run("removeObject", item.id)}><Trash2 className="h-4 w-4" aria-hidden="true" />Delete</button>
        <button type="button" className={cn(ghost, "px-1")} onClick={() => run("orderObject", { id: item.id, front: true })}><ArrowUpToLine className="h-4 w-4" aria-hidden="true" />To front</button>
        <button type="button" className={cn(ghost, "px-1")} onClick={() => run("orderObject", { id: item.id })}><ArrowDownToLine className="h-4 w-4" aria-hidden="true" />To back</button>
      </div>
    </div>
  );
}
