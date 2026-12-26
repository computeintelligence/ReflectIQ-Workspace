import { Num, Tick } from "@/components/slides/studio/ui";
import { colOf, rowOf } from "@/lib/sheet/model";
import { areaOf } from "@/lib/sheet/refs";
import { ThemeSwatches } from "../ribbon/shared";
import { Box, Label, Small, cn, field, ghost } from "./bits";

const Fold = ({ name, colour, children }) => <details className="rounded border border-[#e2e2e2]"><summary className="flex cursor-pointer items-center justify-between px-2 py-1.5">{name}<i className="h-4 w-8 rounded-sm border border-black/15" style={{ background: colour }} /></summary>{children}</details>;

// The right rail: what the selected cell looks like, all in one place.
export function CellPanel({ wb, run, s, theme }) {
  const { sheet, sel, area } = wb;
  return (
    <Box>
      <Small>{areaOf(area)}</Small>
      <Fold name="Fill" colour={s.bg || "#fff"}><ThemeSwatches theme={theme} value={s.bg} none="No fill" onPick={(bg) => run("style", { bg: bg === "none" ? undefined : bg })} /></Fold>
      <div><p className="mb-1 text-[12px] text-[#4b5262]">Borders</p><div className="grid grid-cols-4 gap-1">{[["all", "All"], ["outside", "Outside"], ["inside", "Inside"], ["none", "None"], ["top", "Top"], ["bottom", "Bottom"], ["left", "Left"], ["right", "Right"]].map(([where, name]) => <button key={where} type="button" className={cn(ghost, "px-0 text-[11.5px]")} onClick={() => run("borders", { where, line: "1px solid #000000" })}>{name}</button>)}</div></div>
      <div className="flex items-center justify-between">Text angle<Num label="Text angle" unit="°" min={-90} max={90} step={15} value={s.rot || 0} onChange={(rot) => run("style", { rot: rot || undefined })} /></div>
      <div className="flex items-center justify-between">Column width<Num label="Column width" min={6} max={1200} value={sheet.colW?.[sel.c] || colOf(sheet)} onChange={(size) => run("setSize", { axis: "col", size })} /></div>
      <div className="flex items-center justify-between">Row height<Num label="Row height" min={6} max={600} value={sheet.rowH?.[sel.r] || rowOf(sheet)} onChange={(size) => run("setSize", { axis: "row", size })} /></div>
      <Tick label="Wrap text" checked={Boolean(s.wrap)} onChange={() => run("toggle", "wrap")} />
      <button type="button" className={cn(ghost, "w-full")} onClick={() => run("panel", "rules")}>Conditional formatting</button>
    </Box>
  );
}
export function ParagraphPanel({ run, s }) {
  return (
    <Box>
      <Label text="Across"><select value={s.align || ""} onChange={(event) => (event.target.value === "justify" ? run("justifyWrap") : run("style", { align: event.target.value || undefined }))} className={field}><option value="">Automatic</option><option value="left">Left</option><option value="center">Centre</option><option value="right">Right</option><option value="justify">Justified</option></select></Label>
      <Label text="Up and down"><select value={s.va || "bottom"} onChange={(event) => run("style", { va: event.target.value === "bottom" ? undefined : event.target.value })} className={field}><option value="top">Top</option><option value="middle">Middle</option><option value="bottom">Bottom</option></select></Label>
      <div className="flex items-center justify-between">Indent<Num label="Indent" min={0} max={10} value={s.indent || 0} onChange={(indent) => run("style", { indent: indent || undefined })} /></div>
      <Label text="Reading direction"><select value={s.dir || ""} onChange={(event) => run("style", { dir: event.target.value || undefined })} className={field}><option value="">Automatic</option><option value="ltr">Left to right</option><option value="rtl">Right to left</option></select></Label>
    </Box>
  );
}

const KEYS = [["Ctrl+C, X, V", "Copy, cut, paste"], ["Ctrl+Z, Y", "Undo, redo"], ["F2", "Edit the cell"], ["Alt+Enter", "New line in a cell"], ["Ctrl+Arrow", "To the edge of the data"], ["Ctrl+Shift+Arrow", "Select to the edge"], ["Ctrl+D, R", "Fill down, right"], ["Alt+=", "AutoSum"], ["Ctrl+;", "Today's date"], ["Ctrl+1", "Number format"], ["Ctrl+Shift+L", "Filter"], ["Ctrl+F, H", "Find, replace"], ["Shift+F2", "Note"], ["F9", "Calculate"], ["Ctrl+PageUp, PageDown", "Change sheet"], ["Ctrl+K", "Search commands"]];
export const KeysPanel = () => <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 p-3 text-[12.5px]">{KEYS.map(([keys, does]) => [<dt key={keys} className="font-medium">{keys}</dt>, <dd key={does} className="text-[#4b5262]">{does}</dd>])}</dl>;
export function AboutPanel({ wb, title, file }) {
  const cells = wb.doc.sheets.reduce((sum, sheet) => sum + Object.keys(sheet.cells).length, 0);
  const formulas = wb.doc.sheets.reduce((sum, sheet) => sum + Object.values(sheet.cells).filter((cell) => typeof cell.v === "string" && cell.v[0] === "=").length, 0);
  return <dl className="space-y-2.5 p-3">{[["Name", title || "Untitled"], ["Sheets", wb.doc.sheets.length], ["Cells in use", cells.toLocaleString("en-GB")], ["Formulas", formulas.toLocaleString("en-GB")], ...(file.created_date ? [["Created", new Date(file.created_date).toLocaleDateString("en-GB", { dateStyle: "long" })]] : [])].map(([name, value]) => <div key={name}><dt className="text-[12px] text-[#5b6475]">{name}</dt><dd className="break-words font-medium">{value}</dd></div>)}</dl>;
}
