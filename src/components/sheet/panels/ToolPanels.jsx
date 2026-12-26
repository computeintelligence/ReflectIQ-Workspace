import { useMemo, useState } from "react";
import { Play, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Mini, Tick } from "@/components/slides/studio/ui";
import { chartData, chartSvg } from "@/lib/sheet/charts";
import { readTable } from "@/lib/sheet/data";
import { blankSheet, editText, freeName, nameTarget, newId, setCells, typed, withSheet } from "@/lib/sheet/model";
import { areaOf, parseArea, refOf } from "@/lib/sheet/refs";
import { goalSeek, solve } from "@/lib/sheet/solve";
import { SPARK_KINDS } from "@/lib/sheet/sparkline";
import { fetchTable } from "@/lib/sheet-share-fns";
import { themeOf } from "@/lib/sheet/themes";
import { Box, Label, Small, cn, field, ghost, main } from "./bits";

const areaIn = (text) => parseArea(String(text).trim().toUpperCase().replace(/\$/g, "").split("!").pop());
const cellIn = (text) => { const area = areaIn(text); return area && area.r1 === area.r2 && area.c1 === area.c2 ? { r: area.r1, c: area.c1 } : null; };

/* ---------- charts ---------- */

export function RecommendedPanel({ wb, act, run }) {
  const source = nameTarget(wb.sheet, act.rows());
  const area = act.rows();
  const [rows, cols] = [area.r2 - area.r1, area.c2 - area.c1];
  const info = chartData(wb.calc, wb.index, { source });
  const numbers = info.series?.some((item) => item.values?.some((value) => typeof value === "number"));
  if (!numbers) return <Box><Small>Click inside a table with numbers and this panel suggests charts that suit it.</Small></Box>;
  const kinds = [[rows > 7 ? "line" : "column", rows > 7 ? "Shows how the numbers move" : "Compares the rows side by side"], ["bar", "Easier to read when the labels are long"], ...(cols === 1 && rows <= 8 ? [["pie", "Shows each part of the whole"], ["donut", "Shows each part of the whole"]] : []), ...(cols > 1 ? [["stacked", "Shows the total and its parts"], ["area", "Shows how amounts build up"]] : []), [rows > 7 ? "column" : "line", rows > 7 ? "Compares the rows side by side" : "Shows how the numbers move"]];
  return (
    <Box>
      <Small>For {areaOf(area)}</Small>
      {kinds.map(([type, why]) => (
        <button key={type} type="button" onClick={() => run("chart", type)} className="block w-full rounded border border-[#d9d9d9] p-2 text-left hover:border-[#217346]">
          <span aria-hidden="true" className="block [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: chartSvg(info, { type, colors: themeOf(wb.doc).colors, palette: "blue", legend: cols > 1 }, 260, 150) }} />
          <span className="text-[12px]">{why}</span>
        </button>
      ))}
    </Box>
  );
}

export function SparkPanel({ wb, run, kind }) {
  const { sheet, sel, area } = wb;
  const now = sheet.cells[refOf(sel.r, sel.c)]?.sp;
  const [type, setType] = useState(kind || now?.type || "line");
  const [source, setSource] = useState(() => now?.source || (area.r1 !== area.r2 || area.c1 !== area.c2 ? areaOf(area) : ""));
  const [place, setPlace] = useState(() => {
    // The first column to the right with nothing in it.
    let free = area.c2 + 1;
    while (free < sheet.cols - 1 && Array.from({ length: area.r2 - area.r1 + 1 }, (_, i) => wb.calc.read(wb.index, area.r1 + i, free)).some((value) => value !== null)) free += 1;
    const at = refOf(area.r1, free); return now ? refOf(sel.r, sel.c) : areaOf(area.r2 > area.r1 && area.c2 > area.c1 ? { r1: area.r1, r2: area.r2, c1: free, c2: free } : parseArea(at));
  });
  const [color, setColor] = useState(now?.color || themeOf(wb.doc).colors[0]);
  const put = () => {
    const [from, to] = [areaIn(source), areaIn(place)];
    if (!from || !to) { toast("Write the data as a range such as B2:G2, and the place as a cell."); return; }
    const down = to.r2 > to.r1;
    const count = down ? to.r2 - to.r1 + 1 : to.c2 - to.c1 + 1;
    if (count > 1 && (down ? from.r2 - from.r1 : from.c2 - from.c1) + 1 !== count) { toast("Choose as many cells to draw in as there are rows of data."); return; }
    run("sparklines", Array.from({ length: count }, (_, i) => ({ r: to.r1 + (down ? i : 0), c: to.c1 + (down ? 0 : i), sp: { type, color, source: nameTarget(sheet, count === 1 ? from : down ? { ...from, r1: from.r1 + i, r2: from.r1 + i } : { ...from, c1: from.c1 + i, c2: from.c1 + i }) } })));
  };
  return (
    <Box>
      <div className="grid grid-cols-3 gap-1">{SPARK_KINDS.map(([id, name]) => <button key={id} type="button" aria-pressed={type === id} onClick={() => setType(id)} className={cn(ghost, "px-1 text-[12px]", type === id && "border-[#217346] bg-[#e6f2ea]")}>{name}</button>)}</div>
      <Label text="Data"><input value={source} placeholder="B2:G2" spellCheck={false} onChange={(event) => setSource(event.target.value)} className={field} /></Label>
      <button type="button" className={cn(ghost, "w-full")} onClick={() => setSource(areaOf(area))}>Use the selected cells</button>
      <Label text="Draw it in"><input value={place} spellCheck={false} onChange={(event) => setPlace(event.target.value)} className={field} /></Label>
      <Label text="Colour"><input type="color" value={color} onChange={(event) => setColor(event.target.value)} className="h-8 w-14 rounded border border-[#d4d4d4] bg-white p-0.5" /></Label>
      <button type="button" className={main} onClick={put}>Add sparkline</button>
      <button type="button" className={cn(ghost, "w-full")} onClick={() => run("clearSparkline")}>Remove from the selected cells</button>
    </Box>
  );
}

/* ---------- trying values ---------- */

export function GoalPanel({ wb, act }) {
  const { calc, index, sel, doc, commit } = wb;
  const [set, setSet] = useState(() => (String(calc.raw(index, sel.r, sel.c) ?? "")[0] === "=" ? refOf(sel.r, sel.c) : ""));
  const [to, setTo] = useState("");
  const [by, setBy] = useState("");
  const [out, setOut] = useState(null);
  const go = (event) => {
    event.preventDefault();
    const [goal, change] = [cellIn(set), cellIn(by)];
    if (!goal || String(calc.raw(index, goal.r, goal.c) ?? "")[0] !== "=") { toast("The first cell needs a formula."); return; }
    if (!change || String(calc.raw(index, change.r, change.c) ?? "")[0] === "=") { toast("The cell to change needs a plain number, not a formula."); return; }
    if (to.trim() === "" || !Number.isFinite(Number(to))) { toast("Write the value to reach as a number."); return; }
    setOut({ ...goalSeek(doc, index, { set: goal, to: Number(to), by: change }), change });
  };
  const keep = () => { const { r, c } = out.change; if (act.allowed([{ r1: r, c1: c, r2: r, c2: c }])) { commit((now) => withSheet(now, index, (sheet) => setCells(sheet, [[r, c, (cell) => ({ ...cell, v: out.x })]]))); setOut(null); toast.success("Value put in the sheet"); } };
  return (
    <form className="space-y-3 p-3" onSubmit={go}>
      <Label text="Set cell (it holds the formula)"><input value={set} spellCheck={false} placeholder="B5" onChange={(event) => setSet(event.target.value)} className={field} /></Label>
      <Label text="To value"><input value={to} inputMode="decimal" onChange={(event) => setTo(event.target.value)} className={field} /></Label>
      <Label text="By changing cell"><input value={by} spellCheck={false} placeholder="B2" onChange={(event) => setBy(event.target.value)} className={field} /></Label>
      <button type="submit" className={main}>Find the value</button>
      {out && <div role="status" className="space-y-2 rounded border border-[#d9d9d9] p-2"><p>{out.found ? "Found a solution." : "No exact solution was found. This is the closest."}</p><p>{refOf(out.change.r, out.change.c)} = <b>{Number(out.x.toPrecision(10))}</b><br />{set.toUpperCase()} becomes <b>{Number.isFinite(out.got) ? Number(out.got.toPrecision(10)) : "an error"}</b></p><div className="grid grid-cols-2 gap-1"><button type="button" className={ghost} onClick={() => setOut(null)}>Cancel</button><button type="button" className={main} onClick={keep}>Keep it</button></div></div>}
    </form>
  );
}

export function SolverPanel({ wb, act }) {
  const { calc, index, doc, area, commit } = wb;
  const [draft, setDraft] = useState({ goal: "", aim: "max", to: "0", vars: "", positive: true });
  const [limits, setLimits] = useState([]);
  const [out, setOut] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (patch) => setDraft({ ...draft, ...patch });
  const change = (i, patch) => setLimits(limits.map((item, at) => (at === i ? { ...item, ...patch } : item)));
  const go = () => {
    const goal = cellIn(draft.goal);
    if (!goal || String(calc.raw(index, goal.r, goal.c) ?? "")[0] !== "=") { toast("The objective needs to be a cell with a formula."); return; }
    const vars = draft.vars.split(/[,;\s]+/).filter(Boolean).flatMap((text) => { const found = areaIn(text); return found ? Array.from({ length: found.r2 - found.r1 + 1 }, (_, i) => Array.from({ length: found.c2 - found.c1 + 1 }, (__, j) => [found.r1 + i, found.c1 + j])).flat() : []; });
    if (!vars.length || vars.length > 100) { toast("Choose from 1 to 100 cells to change."); return; }
    if (vars.some(([r, c]) => String(calc.raw(index, r, c) ?? "")[0] === "=")) { toast("The cells to change need plain numbers, not formulas."); return; }
    const all = [];
    for (const limit of limits) {
      const cells = areaIn(limit.cells);
      const other = areaIn(limit.value);
      if (!cells) { toast("One of the constraints has no cell."); return; }
      for (let r = cells.r1; r <= cells.r2; r += 1) for (let c = cells.c1; c <= cells.c2; c += 1) {
        const value = limit.op === "int" ? 0 : other ? calc.read(index, Math.min(other.r2, other.r1 + r - cells.r1), Math.min(other.c2, other.c1 + c - cells.c1)) : Number(limit.value);
        if (typeof value !== "number" || !Number.isFinite(value) || limit.value === "") { if (limit.op !== "int") { toast("One of the constraints has no number."); return; } }
        all.push({ r, c, op: limit.op, value });
      }
    }
    setBusy(true);
    setTimeout(() => { try { setOut({ ...solve(doc, index, { goal, aim: draft.aim, to: Number(draft.to) || 0, vars, limits: all, positive: draft.positive }), vars }); } catch { toast.error("The solver couldn't work with those cells."); } finally { setBusy(false); } }, 20);
  };
  const keep = () => { if (!act.allowed(out.vars.map(([r, c]) => ({ r1: r, c1: c, r2: r, c2: c })))) return; commit((now) => withSheet(now, index, (sheet) => setCells(sheet, out.vars.map(([r, c], i) => [r, c, (cell) => ({ ...cell, v: out.x[i] })])))); setOut(null); toast.success("Solution put in the sheet"); };
  return (
    <Box>
      <Label text="Objective cell"><input value={draft.goal} spellCheck={false} placeholder="D10" onChange={(event) => set({ goal: event.target.value })} className={field} /></Label>
      <div className="flex gap-1.5"><select aria-label="Aim" value={draft.aim} onChange={(event) => set({ aim: event.target.value })} className={field}><option value="max">As large as possible</option><option value="min">As small as possible</option><option value="value">Exactly</option></select>{draft.aim === "value" && <input aria-label="Target value" value={draft.to} onChange={(event) => set({ to: event.target.value })} className={cn(field, "w-24")} />}</div>
      <Label text="By changing cells"><input value={draft.vars} spellCheck={false} placeholder="B2:B5" onChange={(event) => set({ vars: event.target.value })} className={field} /></Label>
      <button type="button" className={cn(ghost, "w-full")} onClick={() => set({ vars: areaOf(area) })}>Use the selected cells</button>
      <h3 className="text-[12px] font-semibold">Constraints</h3>
      {limits.map((limit, i) => <div key={i} className="flex items-center gap-1"><input aria-label="Cells" placeholder="C2:C5" value={limit.cells} onChange={(event) => change(i, { cells: event.target.value })} className={field} /><select aria-label="Rule" value={limit.op} onChange={(event) => change(i, { op: event.target.value })} className={cn(field, "w-[62px] shrink-0 px-1")}><option value="le">≤</option><option value="ge">≥</option><option value="eq">=</option><option value="int">whole</option></select>{limit.op !== "int" && <input aria-label="Limit" placeholder="100 or D2" value={limit.value} onChange={(event) => change(i, { value: event.target.value })} className={field} />}<Mini icon={Trash2} label="Remove constraint" onClick={() => setLimits(limits.filter((_, at) => at !== i))} /></div>)}
      <button type="button" className={cn(ghost, "w-full")} onClick={() => setLimits([...limits, { cells: "", op: "le", value: "" }])}><Plus className="h-4 w-4" aria-hidden="true" />Add constraint</button>
      <Tick label="Keep the changed cells at 0 or more" checked={draft.positive} onChange={(positive) => set({ positive })} />
      <button type="button" className={main} disabled={busy} onClick={go}>{busy ? "Solving…" : "Solve"}</button>
      {out && <div role="status" className="space-y-2 rounded border border-[#d9d9d9] p-2">{out.found ? <><p>{out.straight ? "Best solution found." : "Good solution found. A curved problem can have more than one."}</p><p>{draft.goal.toUpperCase()} = <b>{Number(out.got.toPrecision(8))}</b></p><ul>{out.vars.slice(0, 20).map(([r, c], i) => <li key={`${r}:${c}`}>{refOf(r, c)} = {Number(out.x[i].toPrecision(8))}</li>)}</ul><div className="grid grid-cols-2 gap-1"><button type="button" className={ghost} onClick={() => setOut(null)}>Cancel</button><button type="button" className={main} onClick={keep}>Keep it</button></div></> : <p className="text-[#b42318]">{out.why}</p>}</div>}
    </Box>
  );
}

/* ---------- data in ---------- */

export function ColumnsPanel({ wb, run }) {
  const [by, setBy] = useState(",");
  const [other, setOther] = useState("");
  const { calc, index, area } = wb;
  const sign = by === "other" ? other : by;
  const rows = Array.from({ length: Math.min(6, area.r2 - area.r1 + 1) }, (_, i) => { const text = calc.text(index, area.r1 + i, area.c1); return sign ? (sign === " " ? text.trim().split(/\s+/) : text.split(sign)) : [text]; });
  return (
    <Box>
      <Small>Splits {areaOf(area)} into the empty columns to its right.</Small>
      <div className="grid grid-cols-2 gap-1">{[[",", "Comma"], [";", "Semicolon"], [" ", "Space"], ["\t", "Tab"], [":", "Colon"], ["\n", "Line break"], ["other", "Other"]].map(([id, name]) => <button key={name} type="button" aria-pressed={by === id} onClick={() => setBy(id)} className={cn(ghost, by === id && "border-[#217346] bg-[#e6f2ea]")}>{name}</button>)}</div>
      {by === "other" && <input aria-label="Separator" autoFocus value={other} maxLength={5} onChange={(event) => setOther(event.target.value)} className={field} />}
      <div className="overflow-x-auto rounded border border-[#d9d9d9]"><table className="text-[12px]"><tbody>{rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j} className="whitespace-nowrap border border-[#e4e4e4] px-1.5 py-0.5">{cell || "\u00a0"}</td>)}</tr>)}</tbody></table></div>
      <button type="button" className={main} disabled={!sign} onClick={() => run("split", sign)}>Split into columns</button>
    </Box>
  );
}

export function LinksPanel({ wb, run }) {
  const get = useServerFn(fetchTable);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState("");
  const { doc, commit } = wb;
  const links = doc.links || [];
  const cellsOf = (text, tabs) => readTable(text, tabs ? "\t" : undefined).slice(0, 50000).flatMap((row, r) => row.slice(0, 500).map((value, c) => [r, c, value === "" ? {} : typed({}, value.length > 1 && /^0\d+$/.test(value) ? `'${value}` : value, doc.region)]));
  const load = async (link) => {
    setBusy(link?.id || "new");
    try {
      const { text, tabs } = await get({ data: { url: link?.url || url.trim() } });
      const cells = cellsOf(text, tabs);
      // Text from outside never arrives as a working formula.
      const safe = cells.map(([r, c, cell]) => [r, c, typeof cell.v === "string" && cell.v[0] === "=" ? { ...cell, v: `'${cell.v}` } : cell]);
      const at = new Date().toISOString();
      if (link) commit((now) => ({ ...now, sheets: now.sheets.map((sheet) => (sheet.id === link.sheet ? setCells({ ...sheet, cells: {} }, safe) : sheet)), links: (now.links || []).map((item) => (item.id === link.id ? { ...item, at } : item)) }));
      else commit((now) => { const sheet = setCells(blankSheet(freeName(now, "Web data")), safe); return { ...now, sheets: [...now.sheets, sheet], active: now.sheets.length, links: [...(now.links || []), { id: newId("l"), url: url.trim(), sheet: sheet.id, at }] }; });
      setUrl("");
      toast.success(link ? "Updated" : "Data added on a new sheet");
    } catch (error) { toast.error(error?.message || "That address couldn't be read."); } finally { setBusy(""); }
  };
  return (
    <Box>
      <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); load(); }}>
        <Label text="Address of a CSV or TSV file, or of a Google Sheet anyone can view"><input value={url} type="url" placeholder="https://…" onChange={(event) => setUrl(event.target.value)} className={field} /></Label>
        <button type="submit" className={main} disabled={!url.trim() || Boolean(busy)}>{busy === "new" ? "Reading…" : "Get data"}</button>
      </form>
      {links.length > 0 && <h3 className="text-[12px] font-semibold">Linked sheets</h3>}
      {links.map((link) => { const sheet = doc.sheets.find((item) => item.id === link.sheet); return <div key={link.id} className="flex items-center gap-1 rounded border border-[#e2e2e2] p-1.5"><span className="min-w-0 flex-1"><b className="block truncate">{sheet?.name || "Sheet deleted"}</b><span className="block truncate text-[11px] text-[#5b6475]">{link.url}</span></span><Mini icon={RefreshCw} label="Update the data" disabled={!sheet || Boolean(busy)} onClick={() => load(link)} /><Mini icon={Trash2} label="Break the link, keep the data" onClick={() => run("setLinks", links.filter((item) => item.id !== link.id))} /></div>; })}
      <Small>Updating replaces everything on the linked sheet, so keep your own work on another one.</Small>
    </Box>
  );
}

/* ---------- watching and repeating ---------- */

export function WatchPanel({ wb, run, onJump }) {
  const list = wb.doc.watch || [];
  return (
    <Box>
      <button type="button" className={main} onClick={() => run("watch")}>Watch {refOf(wb.sel.r, wb.sel.c)}</button>
      {!list.length && <Small>Watched cells show their value here while you work somewhere else.</Small>}
      {list.map((target) => { let [value, raw] = ["#REF!", ""]; try { const ref = wb.calc.refFrom(target, 0); value = wb.calc.text(ref.sheet, ref.r1, ref.c1); raw = editText(wb.doc.sheets[ref.sheet].cells[refOf(ref.r1, ref.c1)], wb.doc.region); } catch { /* shown as an error */ } return <div key={target} className="flex items-center gap-1 rounded border border-[#e2e2e2] p-1.5"><button type="button" className="min-w-0 flex-1 text-left" onClick={() => onJump(target)}><span className="block text-[11px] text-[#5b6475]">{target.replace(/\$/g, "")}</span><b className="block truncate text-[14px]">{value || "(empty)"}</b>{raw[0] === "=" && <span className="block truncate font-mono text-[11px]">{raw}</span>}</button><Mini icon={Trash2} label="Stop watching" onClick={() => run("unwatch", target)} /></div>; })}
    </Box>
  );
}

export function MacrosPanel({ wb, run, macros }) {
  const list = wb.doc.macros || [];
  const [relative, setRelative] = useState(true);
  const rename = (id, name) => run("setMacros", list.map((item) => (item.id === id ? { ...item, name } : item)));
  return (
    <Box>
      <button type="button" className={main} onClick={macros.record}>{macros.recording ? "Stop recording" : "Record a macro"}</button>
      <Tick label="Play from the selected cell" checked={relative} onChange={setRelative} />
      {!list.length && <Small>A macro repeats what you type and the ribbon commands you use. Pasting, drawing and dragging aren&apos;t recorded.</Small>}
      {list.map((item) => <div key={item.id} className="flex items-center gap-1 rounded border border-[#e2e2e2] p-1.5"><span className="min-w-0 flex-1"><input aria-label="Macro name" defaultValue={item.name} maxLength={60} onBlur={(event) => { const name = event.target.value.trim(); if (name && name !== item.name) rename(item.id, name); }} className="w-full rounded border border-transparent bg-transparent font-semibold hover:border-[#d4d4d4]" /><span className="block text-[11px] text-[#5b6475]">{item.steps.length} {item.steps.length === 1 ? "step" : "steps"}</span></span><Mini icon={Play} label={`Play ${item.name}`} disabled={macros.playing || macros.recording} onClick={() => macros.play(item, relative)} /><Mini icon={Trash2} label={`Delete ${item.name}`} onClick={() => run("setMacros", list.filter((one) => one.id !== item.id))} /></div>)}
    </Box>
  );
}

export function ImageUrlPanel({ onAdd }) {
  const [url, setUrl] = useState("");
  return <form className="space-y-3 p-3" onSubmit={(event) => { event.preventDefault(); onAdd(url.trim()); }}><Label text="Picture address"><input autoFocus type="url" value={url} placeholder="https://…" onChange={(event) => setUrl(event.target.value)} className={field} /></Label><button type="submit" className={main} disabled={!/^https:\/\//.test(url.trim())}>Add picture</button><Small>Some websites don&apos;t let their pictures be used elsewhere. Save the picture and add it from your device instead.</Small></form>;
}

/* ---------- headers and footers ---------- */

const CODES = [["&[Page]", "Page"], ["&[Pages]", "Pages"], ["&[Date]", "Date"], ["&[Time]", "Time"], ["&[File]", "File"], ["&[Tab]", "Sheet"]];
export function HeadersPanel({ wb, run }) {
  const { print = {} } = wb.sheet;
  const [at, setAt] = useState(["header", "c"]);
  const value = (part, side) => print[part]?.[side] || "";
  const set = (part, side, text) => run("print", { [part]: { ...print[part], [side]: text } });
  const presets = useMemo(() => [["None", undefined], ["Page 1", { c: "&[Page]" }], ["Page 1 of 3", { c: "Page &[Page] of &[Pages]" }], ["File name", { c: "&[File]" }], ["Sheet name", { c: "&[Tab]" }], ["File, date, page", { l: "&[File]", c: "&[Date]", r: "&[Page]" }]], []);
  return (
    <Box>
      {[["header", "Header"], ["footer", "Footer"]].map(([part, name]) => (
        <fieldset key={part} className="space-y-1.5">
          <legend className="mb-1 text-[12px] font-semibold">{name}</legend>
          <select aria-label={`${name} preset`} value="" onChange={(event) => run("print", { [part]: presets[Number(event.target.value)][1] })} className={field}><option value="">Presets…</option>{presets.map(([label], i) => <option key={label} value={i}>{label}</option>)}</select>
          {[["l", "Left"], ["c", "Centre"], ["r", "Right"]].map(([side, label]) => <Label key={side} text={label}><input value={value(part, side)} maxLength={200} onFocus={() => setAt([part, side])} onChange={(event) => set(part, side, event.target.value)} className={field} /></Label>)}
        </fieldset>
      ))}
      <div><Small>Add to the box you were last in:</Small><div className="mt-1 flex flex-wrap gap-1">{CODES.map(([code, name]) => <button key={code} type="button" className={cn(ghost, "h-7 px-2 text-[12px]")} onClick={() => set(at[0], at[1], `${value(...at)}${code}`)}>{name}</button>)}</div></div>
      <Small>They show on the printed page and in the PDF.</Small>
    </Box>
  );
}
