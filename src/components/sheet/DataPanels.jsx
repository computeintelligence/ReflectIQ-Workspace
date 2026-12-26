import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Num, Tick, field, ghost, solid } from "@/components/slides/studio/ui";
import { CHECK_TESTS, CHECK_TYPES, ICON_SETS, LOOKS, PIVOT_SUMS, RULE_TYPES, SCALES, checkAt, findCells, hasHeader, pivotColumns, replaceIn } from "@/lib/sheet/data";
import { CATEGORIES, FUNCTIONS } from "@/lib/sheet/functions";
import { nameError, nameTarget, setCells, typed, withSheet } from "@/lib/sheet/model";
import { PAPERS, pageOf } from "@/lib/sheet/pages";
import { areaOf, colName, refOf } from "@/lib/sheet/refs";
import { cn } from "@/lib/utils";

const main = cn(solid, "w-full bg-[#217346] hover:bg-[#1a5c38]");
const Label = ({ text, children }) => <label className="block text-[12px] text-[#4b5262]">{text}<span className="mt-0.5 block text-[#262626]">{children}</span></label>;
const Select = ({ label, value, onChange, options }) => <Label text={label}><select value={value} onChange={(event) => onChange(event.target.value)} className={field}>{options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></Label>;
const Small = ({ label, icon: Icon, ...rest }) => <button type="button" aria-label={label} title={label} className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-[#555] hover:bg-[#f1f3f7] disabled:opacity-30" {...rest}><Icon className="h-3.5 w-3.5" aria-hidden="true" /></button>;

/* ---------- sorting ---------- */

export function SortPanel({ wb, act, onDone }) {
  const [area] = useState(() => act.rows());
  const [header, setHeader] = useState(() => hasHeader(wb.calc, wb.index, area));
  const [keys, setKeys] = useState([{ col: Math.min(area.c2, Math.max(area.c1, wb.sel.c)), down: false }]);
  const columns = Array.from({ length: area.c2 - area.c1 + 1 }, (_, i) => [area.c1 + i, (header && wb.calc.text(wb.index, area.r1, area.c1 + i)) || `Column ${colName(area.c1 + i)}`]);
  const set = (i, patch) => setKeys(keys.map((key, at) => (at === i ? { ...key, ...patch } : key)));
  return (
    <div className="space-y-3 p-3">
      <p className="text-[12px] text-[#4b5262]">Sorting {areaOf(area)}. Whole rows move together.</p>
      <Tick label="First row is headings" checked={header} onChange={setHeader} />
      {keys.map((key, i) => (
        <div key={i} className="flex items-end gap-1">
          <div className="flex-1"><Select label={i ? "Then by" : "Sort by"} value={key.col} onChange={(col) => set(i, { col: Number(col) })} options={columns} /></div>
          <select aria-label="Direction" value={key.down ? "down" : "up"} onChange={(event) => set(i, { down: event.target.value === "down" })} className={cn(field, "w-[104px]")}><option value="up">A to Z, 1 to 9</option><option value="down">Z to A, 9 to 1</option></select>
          <Small label="Remove" icon={Trash2} disabled={keys.length === 1} onClick={() => setKeys(keys.filter((_, at) => at !== i))} />
        </div>
      ))}
      <button type="button" className={cn(ghost, "w-full")} disabled={keys.length >= Math.min(5, columns.length)} onClick={() => setKeys([...keys, { col: columns.find(([col]) => !keys.some((key) => key.col === col))?.[0] ?? area.c1, down: false }])}><Plus className="h-4 w-4" aria-hidden="true" />Add another level</button>
      <button type="button" className={main} onClick={() => { if (act.actions.sortBy(keys, area, header)) onDone(); }}>Sort</button>
    </div>
  );
}

/* ---------- colouring rules ---------- */

export function RulesPanel({ wb, run }) {
  const { sheet, area } = wb;
  const [draft, setDraft] = useState({ type: "gt", a: "", b: "", look: "green", scale: "rag", icons: "arrows", formula: "" });
  const kind = RULE_TYPES.find((item) => item.id === draft.type);
  const set = (patch) => setDraft({ ...draft, ...patch });
  const add = () => {
    if (kind.inputs && !draft.a.trim()) { toast("Fill in the value to compare with."); return; }
    if (kind.id === "formula" && draft.formula.trim().length < 2) { toast("Write the formula first."); return; }
    run("addRule", { type: draft.type, look: draft.look, ...(kind.inputs ? { a: draft.a.trim() } : {}), ...(kind.inputs === 2 ? { b: draft.b.trim() } : {}), ...(kind.id === "scale" ? { scale: draft.scale } : {}), ...(kind.id === "icons" ? { icons: draft.icons } : {}), ...(kind.id === "formula" ? { formula: draft.formula.trim().replace(/^=?/, "=") } : {}) });
  };
  const say = (rule) => { const found = RULE_TYPES.find((item) => item.id === rule.type); return `${found.name}${rule.formula ? `: ${rule.formula}` : found.inputs ? ` ${rule.a}${found.inputs === 2 ? ` and ${rule.b}` : ""}` : ""}`; };
  return (
    <div className="space-y-3 p-3">
      <Select label={`Colour ${areaOf(area)} when`} value={draft.type} onChange={(type) => set({ type })} options={RULE_TYPES.map((item) => [item.id, item.name])} />
      {kind.inputs > 0 && <div className="grid grid-cols-2 gap-1.5"><Label text={kind.label || "Value"}><input value={draft.a} placeholder={kind.id === "contains" ? "late" : "100 or =B1"} onChange={(event) => set({ a: event.target.value })} className={field} /></Label>{kind.inputs === 2 && <Label text="And"><input value={draft.b} onChange={(event) => set({ b: event.target.value })} className={field} /></Label>}</div>}
      {kind.id === "formula" && <Label text={`Formula, written for ${refOf(area.r1, area.c1)}`}><input value={draft.formula} placeholder={`=$${colName(area.c1)}${area.r1 + 1}>10`} spellCheck={false} onChange={(event) => set({ formula: event.target.value })} className={cn(field, "font-mono text-[12px]")} /></Label>}
      {kind.id === "scale" && <Select label="Colours" value={draft.scale} onChange={(scale) => set({ scale })} options={SCALES.map((item) => [item.id, item.name])} />}
      {kind.id === "icons" && <Select label="Icons" value={draft.icons} onChange={(icons) => set({ icons })} options={ICON_SETS} />}
      {!kind.visual && <div className="grid grid-cols-3 gap-1" role="group" aria-label="Look">{LOOKS.map((look) => <button key={look.id} type="button" aria-pressed={draft.look === look.id} onClick={() => set({ look: look.id })} className={cn("h-8 rounded border-2 text-[12px]", draft.look === look.id ? "border-[#217346]" : "border-[#e2e5ec]")} style={{ background: look.bg, color: look.color, fontWeight: look.b ? 700 : 400 }}>{look.name}</button>)}</div>}
      <button type="button" className={main} onClick={add}>Add rule</button>
      {sheet.rules.length > 0 && <h3 className="pt-1 text-[12px] font-semibold">Rules on this sheet</h3>}
      <ul className="space-y-1">
        {[...sheet.rules].map((rule, i) => ({ rule, i })).reverse().map(({ rule, i }, at) => (
          <li key={rule.id || i} className="flex items-center gap-1 rounded border border-[#e2e5ec] py-1 pl-2 pr-1 text-[12px]">
            <span className="min-w-0 flex-1"><span className="block break-words">{say(rule)}</span><span className="text-[11px] text-[#5b6475]">{areaOf(rule.area)}</span></span>
            <Small label="Move up" icon={ArrowUp} disabled={at === 0} onClick={() => { const next = [...sheet.rules]; next.splice(i + 1, 0, next.splice(i, 1)[0]); run("setRules", next); }} />
            <Small label="Move down" icon={ArrowDown} disabled={i === 0} onClick={() => { const next = [...sheet.rules]; next.splice(i - 1, 0, next.splice(i, 1)[0]); run("setRules", next); }} />
            <Small label="Delete rule" icon={Trash2} onClick={() => run("setRules", sheet.rules.filter((_, j) => j !== i))} />
          </li>
        ))}
      </ul>
      {sheet.rules.length > 1 && <p className="text-[11px] text-[#5b6475]">When two rules match a cell, the higher one wins.</p>}
    </div>
  );
}

/* ---------- what may be typed ---------- */

export function ChecksPanel({ wb, run }) {
  const { sheet, sel, area } = wb;
  const now = checkAt(sheet, sel.r, sel.c);
  const [draft, setDraft] = useState(() => ({ type: "list", choices: "", op: "between", a: "", b: "", formula: "", message: "", warn: false, ...now, choices2: undefined, ...(now?.source ? { choices: now.source } : now?.list ? { choices: now.list.join("\n") } : {}) }));
  const set = (patch) => setDraft({ ...draft, ...patch });
  const { type } = draft;
  const ranged = ["number", "whole", "date", "length"].includes(type);
  const save = () => {
    const check = { type, ...(draft.message.trim() ? { message: draft.message.trim() } : {}), ...(draft.warn ? { warn: true } : {}) };
    if (type === "list") {
      const text = draft.choices.trim();
      if (!text) { toast("Write the choices, or a range such as =Lists!A2:A20."); return; }
      if (text[0] === "=") check.source = text; else check.list = [...new Set(text.split(/\n|,/).map((item) => item.trim()).filter(Boolean))];
    } else if (type === "formula") {
      if (draft.formula.trim().length < 2) { toast("Write the formula first."); return; }
      check.formula = draft.formula.trim().replace(/^=?/, "=");
    } else if (ranged) Object.assign(check, { op: draft.op, a: String(draft.a).trim(), b: String(draft.b).trim() });
    run("addCheck", check);
    toast.success(`Rule set for ${areaOf(area)}`);
  };
  return (
    <div className="space-y-3 p-3">
      <Select label={`${areaOf(area)} accepts`} value={type} onChange={(next) => set({ type: next })} options={CHECK_TYPES} />
      {type === "list" && <Label text="Choices, one per line, or a range such as =Lists!A2:A20"><textarea rows={5} value={draft.choices} placeholder={"Not started\nIn progress\nDone"} onChange={(event) => set({ choices: event.target.value })} className={cn(field, "h-auto resize-y py-1.5")} /></Label>}
      {ranged && <><Select label={type === "length" ? "Number of characters" : "Value"} value={draft.op} onChange={(op) => set({ op })} options={CHECK_TESTS} /><div className="grid grid-cols-2 gap-1.5"><input aria-label="Value" type={type === "date" ? "date" : "text"} value={draft.a} onChange={(event) => set({ a: event.target.value })} className={field} />{draft.op === "between" && <input aria-label="And" type={type === "date" ? "date" : "text"} value={draft.b} onChange={(event) => set({ b: event.target.value })} className={field} />}</div></>}
      {type === "formula" && <Label text={`Formula, written for ${refOf(area.r1, area.c1)}`}><input value={draft.formula} spellCheck={false} placeholder={`=LEN(${refOf(area.r1, area.c1)})<20`} onChange={(event) => set({ formula: event.target.value })} className={cn(field, "font-mono text-[12px]")} /></Label>}
      {type !== "checkbox" && <><Label text="Message when it is wrong (optional)"><input value={draft.message} maxLength={200} onChange={(event) => set({ message: event.target.value })} className={field} /></Label><Tick label="Only warn, still accept it" checked={Boolean(draft.warn)} onChange={(warn) => set({ warn })} /></>}
      <button type="button" className={main} onClick={save}>Set rule</button>
      <button type="button" className={cn(ghost, "w-full")} disabled={!now} onClick={() => run("removeCheck")}>Remove from these cells</button>
    </div>
  );
}

/* ---------- summary tables ---------- */

export function PivotPanel({ wb, act, run, fresh }) {
  const [draft, setDraft] = useState(() => { if (!fresh) return null; const area = act.rows(); return { source: nameTarget(wb.sheet, area), rows: [0], column: -1, value: Math.max(0, area.c2 - area.c1), how: "sum" }; });
  const pivot = fresh ? draft : wb.sheet.pivot;
  const [source, setSource] = useState(pivot?.source || "");
  if (!pivot) return <p className="p-3 text-[12px] text-[#4b5262]">Open a summary sheet to change it.</p>;
  let columns = [];
  try { columns = pivotColumns(wb.calc, pivot.source).map((name, i) => [i, name]); } catch { /* shown below */ }
  const set = (patch) => { const next = { ...pivot, ...patch }; if (fresh) setDraft(next); else run("setPivot", next); };
  return (
    <div className="space-y-3 p-3">
      <Label text="Table to summarise"><input value={source} spellCheck={false} onChange={(event) => setSource(event.target.value)} onBlur={() => set({ source: source.trim().replace(/^=/, "") })} className={cn(field, "font-mono text-[12px]")} /></Label>
      {columns.length === 0 ? <p className="text-[12px] text-[#b42318]">That range doesn&apos;t exist.</p> : (
        <>
          <Select label="One row for each" value={pivot.rows[0]} onChange={(at) => set({ rows: [Number(at), ...pivot.rows.slice(1).filter((item) => item !== Number(at))] })} options={columns} />
          <Select label="Then by (optional)" value={pivot.rows[1] ?? -1} onChange={(at) => set({ rows: Number(at) < 0 ? [pivot.rows[0]] : [pivot.rows[0], Number(at)] })} options={[[-1, "Nothing"], ...columns.filter(([i]) => i !== pivot.rows[0])]} />
          <Select label="One column for each (optional)" value={pivot.column} onChange={(at) => set({ column: Number(at) })} options={[[-1, "Nothing"], ...columns]} />
          <Select label="Values" value={pivot.value} onChange={(at) => set({ value: Number(at) })} options={columns} />
          <Select label="Shown as" value={pivot.how} onChange={(how) => set({ how })} options={PIVOT_SUMS} />
          {fresh ? <button type="button" className={main} onClick={() => run("pivot", pivot)}>Make the summary</button> : <p className="text-[12px] text-[#4b5262]">This sheet updates itself when the table changes.</p>}
        </>
      )}
    </div>
  );
}

/* ---------- finding ---------- */

export function FindPanel({ wb, act, onGo }) {
  const [query, setQuery] = useState("");
  const [next, setNext] = useState("");
  const [how, setHow] = useState({ exact: false, whole: false, formulas: false, all: false });
  const [at, setAt] = useState(-1);
  const { doc, calc, index, commit } = wb;
  const hits = useMemo(() => (how.all ? doc.sheets.map((_, i) => i).filter((i) => !doc.sheets[i].hidden) : [index]).flatMap((i) => findCells(calc, i, query, how).map((hit) => ({ ...hit, sheet: i }))), [calc, doc.sheets, index, query, how]);
  const go = (by) => { if (!hits.length) return; const to = (at + by + hits.length) % hits.length; setAt(to); onGo(hits[to]); };
  const swap = (list) => {
    const editable = list.filter((hit) => { const sheet = doc.sheets[hit.sheet]; const raw = sheet.cells[refOf(hit.r, hit.c)]?.v; return !sheet.locked && !sheet.pivot && raw !== undefined && (how.formulas || typeof raw !== "string" || raw[0] !== "="); });
    if (!editable.length) { toast("Those cells hold formulas or are protected. Turn on “Look in formulas” to change formulas."); return; }
    commit((now) => doc.sheets.reduce((done, _, i) => { const mine = editable.filter((hit) => hit.sheet === i); return mine.length ? withSheet(done, i, (sheet) => setCells(sheet, mine.map(({ r, c }) => [r, c, (cell) => typed(cell, replaceIn(typeof cell.v === "number" ? calc.text(i, r, c) : cell.v, query, next, how), doc.region)]))) : done; }, now));
    toast.success(`${editable.length} ${editable.length === 1 ? "cell" : "cells"} changed`, { action: { label: "Undo", onClick: wb.undo } });
  };
  return (
    <form className="space-y-3 p-3" onSubmit={(event) => { event.preventDefault(); go(1); }}>
      <Label text="Find"><input autoFocus value={query} onChange={(event) => { setQuery(event.target.value); setAt(-1); }} className={field} /></Label>
      <p aria-live="polite" className="text-[12px] text-[#4b5262]">{query ? (hits.length ? `${at >= 0 ? `${at + 1} of ` : ""}${hits.length} found` : "Nothing found") : "Type to search the cells."}</p>
      <div className="grid grid-cols-2 gap-1.5"><button type="button" className={ghost} disabled={!hits.length} onClick={() => go(-1)}>Previous</button><button type="submit" className={ghost} disabled={!hits.length}>Next</button></div>
      <div className="grid grid-cols-2 gap-x-2"><Tick label="Match capitals" checked={how.exact} onChange={(exact) => setHow({ ...how, exact })} /><Tick label="Whole cell" checked={how.whole} onChange={(whole) => setHow({ ...how, whole })} /><Tick label="Look in formulas" checked={how.formulas} onChange={(formulas) => setHow({ ...how, formulas })} /><Tick label="All sheets" checked={how.all} onChange={(all) => setHow({ ...how, all })} /></div>
      <Label text="Replace with"><input value={next} onChange={(event) => setNext(event.target.value)} className={field} /></Label>
      <div className="grid grid-cols-2 gap-1.5"><button type="button" className={ghost} disabled={!hits.length} onClick={() => { const hit = hits[Math.max(0, at)]; onGo(hit); swap([hit]); }}>Replace</button><button type="button" className={ghost} disabled={!hits.length} onClick={() => swap(hits)}>Replace all</button></div>
      {act.blocked() && <p className="text-[12px] text-[#4b5262]">This sheet is protected, so only finding works here.</p>}
    </form>
  );
}

/* ---------- names, functions, errors, printing ---------- */

export function NamesPanel({ wb, run, onJump }) {
  const [name, setName] = useState("");
  const add = (event) => { event.preventDefault(); const text = name.trim(); const why = nameError(text); if (why) { toast(why); return; } run("defineName", { name: text }); setName(""); };
  const names = Object.entries(wb.doc.names).sort(([a], [b]) => a.localeCompare(b));
  return (
    <div className="space-y-3 p-3">
      <form className="space-y-1.5" onSubmit={add}>
        <Label text={`Name ${areaOf(wb.area)}, then use it as in =SUM(Revenue)`}><input value={name} maxLength={60} placeholder="Revenue" onChange={(event) => setName(event.target.value)} className={field} /></Label>
        <button type="submit" className={main} disabled={!name.trim()}>Add name</button>
      </form>
      <ul className="space-y-1">{names.map(([key, target]) => <li key={key} className="flex items-center gap-1 rounded border border-[#e2e5ec] pl-2 pr-1"><button type="button" className="min-w-0 flex-1 py-1 text-left" onClick={() => onJump(target)}><b className="block truncate text-[12.5px] font-semibold">{key}</b><span className="block truncate text-[11px] text-[#5b6475]">{target}</span></button><Small label={`Delete ${key}`} icon={Trash2} onClick={() => run("removeName", key)} /></li>)}</ul>
      {!names.length && <p className="text-[12px] text-[#4b5262]">No names yet.</p>}
    </div>
  );
}

export function FunctionsPanel({ onPick }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const word = query.trim().toLowerCase();
  const list = FUNCTIONS.filter((item) => (category === "All" || item.category === category) && (!word || item.name.toLowerCase().includes(word) || item.hint.toLowerCase().includes(word)));
  return (
    <div className="space-y-2 p-3">
      <input autoFocus aria-label="Search functions" placeholder="Search, such as “loan” or “average”" value={query} onChange={(event) => setQuery(event.target.value)} className={field} />
      <select aria-label="Category" value={category} onChange={(event) => setCategory(event.target.value)} className={field}>{["All", ...CATEGORIES].map((name) => <option key={name}>{name}</option>)}</select>
      <ul>{list.map((item) => <li key={item.name}><button type="button" onClick={() => onPick(item.name)} className="w-full rounded px-2 py-1.5 text-left hover:bg-[#e6f2ea]"><b className="font-semibold">{item.name}</b><span className="block break-words font-mono text-[11px] text-[#4b5262]">{item.usage}</span><span className="block text-[11.5px] leading-snug text-[#4b5262]">{item.hint}</span></button></li>)}</ul>
      {!list.length && <p className="text-[12px] text-[#4b5262]">No function matches that.</p>}
    </div>
  );
}

const WHY = { "#DIV/0!": "It divides by zero or by an empty cell.", "#N/A": "A lookup didn't find its value.", "#NAME?": "It uses a function or name that doesn't exist. Text needs quotes.", "#NUM!": "The numbers have no answer, or it is too large.", "#REF!": "It points at cells or a sheet that were deleted.", "#VALUE!": "It uses text where it needs a number, or ranges of different sizes.", "#CIRC!": "It depends on its own answer.", "#SPILL!": "The cells it needs to fill are not empty.", "#CALC!": "No rows matched, so there is nothing to show.", "#ERROR!": "The formula isn't written correctly. Check brackets and commas." };
export function ErrorsPanel({ wb, onGo }) {
  const found = wb.doc.sheets.flatMap((sheet, i) => wb.calc.errors(i).map((item) => ({ ...item, sheet: i, name: sheet.name })));
  if (!found.length) return <p className="p-3 text-[12.5px]">Every formula in this workbook works.</p>;
  return <ul className="space-y-1 p-3">{found.slice(0, 200).map((item) => <li key={`${item.sheet}${item.key}`}><button type="button" onClick={() => onGo(item)} className="w-full rounded border border-[#e2e5ec] px-2 py-1.5 text-left hover:border-[#217346]"><b className="font-semibold">{item.name}!{item.key}</b> <span className="text-[#b42318]">{item.code}</span><span className="block text-[11.5px] leading-snug text-[#4b5262]">{WHY[item.code]}</span></button></li>)}</ul>;
}

export function PrintPanel({ wb, run, onPrint }) {
  const { print = {} } = wb.sheet;
  const [only, setOnly] = useState(false);
  const mm = pageOf(print).margins;
  return (
    <div className="space-y-3 p-3">
      <Select label="Page" value={print.portrait ? "portrait" : "landscape"} onChange={(way) => run("print", { portrait: way === "portrait" })} options={[["landscape", "Landscape"], ["portrait", "Portrait"]]} />
      <Select label="Paper" value={print.size || "A4"} onChange={(size) => run("print", { size })} options={PAPERS.map(([id, name]) => [id, name])} />
      <div><p className="mb-1 text-[12px] text-[#4b5262]">Margins, in millimetres</p><div className="grid grid-cols-2 gap-1.5">{["Top", "Right", "Bottom", "Left"].map((name, i) => <div key={name} className="flex items-center justify-between text-[12px]">{name}<Num label={`${name} margin`} value={mm[i]} min={0} max={60} onChange={(value) => run("print", { margins: mm.map((old, at) => (at === i ? value : old)) })} /></div>)}</div></div>
      <Tick label="Print gridlines" checked={Boolean(print.lines)} onChange={(lines) => run("print", { lines })} />
      <Tick label="Print headings" checked={Boolean(print.heads)} onChange={(heads) => run("print", { heads })} />
      <Tick label={`Only ${areaOf(wb.area)}`} checked={only} onChange={setOnly} />
      <p className="text-[12px] text-[#4b5262]">To get a PDF, choose “Save as PDF” in the print window.</p>
      <button type="button" className={main} onClick={() => onPrint(only ? { ...wb.area } : undefined)}>Print</button>
    </div>
  );
}
