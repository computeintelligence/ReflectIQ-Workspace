import { ChevronDown, Eraser, Highlighter, MousePointer2, PenLine } from "lucide-react";
import { Big, Caption, Item, Pop, miniClass } from "@/components/slides/studio/ui";
import { cn } from "@/lib/utils";

const COLORS = ["#000000", "#ffffff", "#d92d20", "#f79009", "#ffff4d", "#2e8b3d", "#12b5cb", "#2b66d4", "#7a3ff2", "#e5358f"];
export const PENS = { pen: { color: "#3f8f46", width: 3 }, pen2: { color: "#d32f2f", width: 3 }, marker: { color: "#ffff4d", width: 16, opacity: 0.5 } };

export default function DrawTab({ x }) {
  const { tool, pens } = x.ink;
  const pen = (id, Icon, label, widths) => (
    <div key={id} className="flex h-[66px] w-[44px] shrink-0 flex-col items-center self-center">
      <button type="button" aria-label={label} title={label} aria-pressed={tool === id} onClick={() => x.setTool(tool === id ? "select" : id)} className={cn("flex h-[46px] w-10 flex-col items-center justify-center gap-1.5 rounded-md outline-none hover:bg-[#ececec] focus-visible:ring-2 focus-visible:ring-[#217346]", tool === id && "bg-[#dcdcdc]")}>
        <Icon className="h-[21px] w-[21px]" strokeWidth={1.35} aria-hidden="true" />
        <span className="h-[6px] w-[28px]" style={{ background: pens[id].color }} />
      </button>
      <Pop trigger={<button type="button" aria-label={`${label} colour and size`} className={miniClass(false, "h-5")}><ChevronDown className="h-2.5 w-2.5" aria-hidden="true" /></button>}>
        <div className="w-[188px] p-1">
          <div className="grid grid-cols-5 gap-1.5 px-1">{COLORS.map((color) => <button key={color} type="button" aria-label={`Colour ${color}`} onClick={() => x.setPen(id, { color })} className={cn("h-6 rounded border border-black/20", pens[id].color === color && "ring-2 ring-[#217346] ring-offset-1")} style={{ background: color }} />)}</div>
          <input type="color" aria-label="Custom ink colour" value={pens[id].color} onChange={(event) => x.setPen(id, { color: event.target.value })} className="mx-1 mt-2 h-7 w-[172px]" />
          <Caption>Size</Caption>
          {widths.map((width) => <Item key={width} active={pens[id].width === width} onClick={() => x.setPen(id, { width })}><span className="block w-[90px] rounded-full bg-[#333]" style={{ height: Math.min(14, width) }} /></Item>)}
        </div>
      </Pop>
    </div>
  );
  return (
    <>
      <Big icon={MousePointer2} label="Select" active={tool === "select"} onClick={() => x.setTool("select")} />
      {pen("pen", PenLine, "Green pen", [1, 2, 3, 5, 8])}
      {pen("pen2", PenLine, "Red pen", [1, 2, 3, 5, 8])}
      {pen("marker", Highlighter, "Highlighter", [10, 16, 24])}
      <Big icon={Eraser} label="Eraser" active={tool === "eraser"} onClick={() => x.setTool("eraser")} />
    </>
  );
}
