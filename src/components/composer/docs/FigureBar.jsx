import { AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowUp, ChartColumn, Copy, ListTree, Trash2 } from "lucide-react";
import { SMART_PALETTES, SMART_STYLES } from "@/lib/smart-art";
import { FIGURE_NAMES } from "@/lib/doc-figures";
import { cn } from "@/lib/utils";

function Btn({ label, active, danger, onClick, children }) {
  return (
    <button type="button" title={label} aria-label={label} aria-pressed={active} onMouseDown={(event) => event.preventDefault()} onClick={onClick} className={cn("inline-flex h-7 min-w-7 shrink-0 items-center justify-center gap-1 rounded-md px-1.5 text-[11px] font-semibold", active ? "bg-brand-violet/15 text-brand-violet" : "text-ink-muted hover:bg-muted hover:text-ink", danger && "text-destructive hover:bg-destructive/10 hover:text-destructive")}>
      {children}
    </button>
  );
}
const Rule = () => <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden="true" />;
const Icon = ({ as: Glyph }) => <Glyph className="h-3.5 w-3.5" aria-hidden="true" />;

// The bar for the selected SmartArt, chart or drawing.
export default function FigureBar({ figure, panelOpen, onCommand }) {
  const { kind, data, width, align } = figure;
  const set = (patch) => onCommand("figureUpdate", patch);
  const restyle = (patch) => set({ data: { ...data, ...patch } });

  return (
    <div className="flex items-center gap-1 overflow-x-auto border-b border-line bg-brand-violet/[0.07] px-2 py-1 no-scrollbar">
      <span className="mr-1 shrink-0 rounded bg-brand-violet/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-violet">{FIGURE_NAMES[kind]}</span>

      {kind === "smartart" && (
        <>
          <Btn label="Edit text and layout" active={panelOpen} onClick={() => onCommand("smartartPanel")}><Icon as={ListTree} />Edit text</Btn>
          <Rule />
          {SMART_PALETTES.map((palette) => (
            <button key={palette.id} type="button" title={`${palette.name} colours`} aria-label={`${palette.name} colours`} aria-pressed={data.palette === palette.id} onMouseDown={(event) => event.preventDefault()} onClick={() => restyle({ palette: palette.id })} className={cn("flex shrink-0 overflow-hidden rounded border-2", data.palette === palette.id ? "border-brand-violet" : "border-transparent hover:border-line")}>
              {palette.colors.slice(0, 4).map((color) => <span key={color} className="h-4 w-2" style={{ background: color }} />)}
            </button>
          ))}
          <Rule />
          {SMART_STYLES.map((style) => <Btn key={style.id} label={`${style.name} style`} active={data.style === style.id} onClick={() => restyle({ style: style.id })}>{style.name}</Btn>)}
        </>
      )}
      {kind === "chart" && <Btn label="Edit chart data" onClick={() => onCommand("chartEdit")}><Icon as={ChartColumn} />Edit data</Btn>}
      {kind === "drawing" && (
        <>
          <span className="shrink-0 text-[11px] text-ink-muted">Pick a pen in the Draw tab, then draw here</span>
          <Btn label="Taller drawing" onClick={() => restyle({ h: Math.min(1400, data.h + 120) })}>Taller</Btn>
          <Btn label="Shorter drawing" onClick={() => restyle({ h: Math.max(120, data.h - 120) })}>Shorter</Btn>
          <Btn label="Clear drawing" onClick={() => restyle({ strokes: [] })}>Clear</Btn>
        </>
      )}

      <Rule />
      {[25, 50, 75, 100].map((value) => <Btn key={value} label={`${value}% of the page width`} active={width === value} onClick={() => set({ width: value })}>{value}%</Btn>)}
      <Rule />
      {[["left", AlignLeft], ["center", AlignCenter], ["right", AlignRight]].map(([value, glyph]) => <Btn key={value} label={`Place ${value === "center" ? "in the centre" : `on the ${value}`}`} active={align === value} onClick={() => set({ align: value })}><Icon as={glyph} /></Btn>)}
      <Rule />
      <Btn label="Move up" onClick={() => onCommand("figureMove", -1)}><Icon as={ArrowUp} /></Btn>
      <Btn label="Move down" onClick={() => onCommand("figureMove", 1)}><Icon as={ArrowDown} /></Btn>
      <Btn label="Duplicate" onClick={() => onCommand("figureDuplicate")}><Icon as={Copy} /></Btn>
      <Btn label={`Delete ${FIGURE_NAMES[kind]}`} danger onClick={() => onCommand("figureDelete")}><Icon as={Trash2} /></Btn>
    </div>
  );
}
