import { useMemo, useState } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tick, field, ghost, solid } from "@/components/slides/studio/ui";
import { FILTER_TESTS, filterValues } from "@/lib/sheet/data";
import { codeOf, formatValue } from "@/lib/sheet/format";
import { COL_W, ROW_H } from "@/lib/sheet/model";
import { refOf } from "@/lib/sheet/refs";
import { cn } from "@/lib/utils";

const main = cn(solid, "bg-[#2f5fb8] hover:bg-[#264e9b]");
const pin = ({ x, y }) => ({ position: "fixed", left: x, top: y, width: 0, height: 0 });

// The menu that opens where a cell, a heading or a chart was right-clicked.
export function SheetMenu({ at, items, onClose }) {
  return (
    <DropdownMenu open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DropdownMenuTrigger asChild><span aria-hidden="true" style={pin(at)} /></DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-[80vh] w-60 overflow-y-auto border-[#d5dae3] bg-white text-[#262626]" onCloseAutoFocus={(event) => event.preventDefault()}>
        {items.map((item, i) => (item ? <DropdownMenuItem key={item[0]} disabled={item[3]} onSelect={item[1]} className="text-[12.5px] focus:bg-[#eaf0fb] focus:text-[#262626]"><span className="flex-1">{item[0]}</span>{item[2] && <span className="text-[11px] text-[#767676]">{item[2]}</span>}</DropdownMenuItem> : <DropdownMenuSeparator key={`s${i}`} />))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// One column's filter: sort it, tick the values to keep, or test them.
export function FilterMenu({ at, c, wb, run, onClose }) {
  const { sheet, calc, index } = wb;
  const { area, cols = {} } = sheet.filter;
  const now = cols[c] || {};
  const all = useMemo(() => filterValues(calc, index, area, c), [calc, index, area, c]);
  const [hide, setHide] = useState(() => new Set(now.hide || []));
  const [query, setQuery] = useState("");
  const [test, setTest] = useState({ op: now.op || "", a: now.a || "", b: now.b || "" });
  const shown = all.filter(({ text }) => text.toLowerCase().includes(query.toLowerCase()));
  const flip = (text) => { const next = new Set(hide); if (next.has(text)) next.delete(text); else next.add(text); setHide(next); };
  const every = shown.length > 0 && shown.every(({ text }) => !hide.has(text));
  const apply = () => { run("filterColumn", { c, test: hide.size || test.op ? { hide: [...hide], ...(test.op ? test : {}) } : null }); onClose(); };
  const sort = (down) => { onClose(); run("sortBy", [{ col: c, down }], area, true); };
  return (
    <Popover open onOpenChange={(open) => { if (!open) onClose(); }}>
      <PopoverAnchor asChild><span style={pin(at)} /></PopoverAnchor>
      <PopoverContent align="end" aria-label="Filter" className="w-[268px] space-y-2 border-[#d5dae3] bg-white p-3 text-[12.5px] text-[#262626]">
        <div className="grid grid-cols-2 gap-1.5"><button type="button" className={cn(ghost, "px-1")} onClick={() => sort(false)}>Smallest first</button><button type="button" className={cn(ghost, "px-1")} onClick={() => sort(true)}>Largest first</button></div>
        <select aria-label="Test" value={test.op} onChange={(event) => setTest({ ...test, op: event.target.value })} className={field}><option value="">Any value</option>{FILTER_TESTS.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
        {test.op && !["blank", "filled"].includes(test.op) && <div className="flex gap-1.5"><input aria-label="Value" value={test.a} onChange={(event) => setTest({ ...test, a: event.target.value })} className={field} />{test.op === "between" && <input aria-label="And" value={test.b} onChange={(event) => setTest({ ...test, b: event.target.value })} className={field} />}</div>}
        <input aria-label="Search values" placeholder="Search values" value={query} onChange={(event) => setQuery(event.target.value)} className={field} />
        <div className="max-h-[190px] overflow-y-auto rounded border border-[#e2e5ec] px-1.5 py-0.5">
          <Tick label={query ? "All that match" : "Select all"} checked={every} onChange={(on) => { const next = new Set(hide); shown.forEach(({ text }) => (on ? next.delete(text) : next.add(text))); setHide(next); }} />
          {shown.slice(0, 500).map(({ text, n }) => <Tick key={text} label={`${text.slice(0, 26) || "(empty)"} (${n})`} checked={!hide.has(text)} onChange={() => flip(text)} />)}
          {shown.length > 500 && <p className="px-1 py-1 text-[11px] text-[#5b6475]">Search to see the other {shown.length - 500}.</p>}
        </div>
        <div className="grid grid-cols-2 gap-1.5"><button type="button" className={ghost} disabled={!cols[c]} onClick={() => { run("filterColumn", { c, test: null }); onClose(); }}>Clear</button><button type="button" className={main} disabled={all.length > 0 && hide.size >= all.length} onClick={apply}>Apply</button></div>
      </PopoverContent>
    </Popover>
  );
}

export function ChoicesMenu({ at, choices, onPick, onClose }) {
  return <SheetMenu at={at} onClose={onClose} items={choices.length ? choices.map((text) => [text, () => onPick(text)]) : [["This list is empty", () => {}, "", true]]} />;
}

/* ---------- small questions ---------- */

const TITLES = { link: ["Link", "Where this cell leads when it is opened."], note: ["Note", "A short remark that stays with the cell."], format: ["Number format", "Write a format the way Excel does."], width: ["Column width", "In pixels. The usual width is 96."], height: ["Row height", "In pixels. The usual height is 24."] };
const SAMPLES = [["#,##0.00", 1234.5], ['#,##0.0,,"M"', 2500000], ["0.0%", 0.256], ["yyyy-mm-dd", 46382], ["d mmmm yyyy", 46382], ["[h]:mm", 1.5], ['0 "kg"', 72], ["#,##0;[Red]-#,##0", -480], ["00000", 42]];

export function SheetDialog({ name, wb, run, onLink, onNote, onClose }) {
  const { sheet, calc, index, sel, doc } = wb;
  const cell = sheet.cells[refOf(sel.r, sel.c)] || {};
  const value = calc.read(index, sel.r, sel.c);
  const [text, setText] = useState(() => ({ link: cell.l || "", note: cell.n || "", format: codeOf(calc.format(index, sel.r, sel.c), doc.region), width: String(sheet.colW?.[sel.c] || COL_W), height: String(sheet.rowH?.[sel.r] || ROW_H) })[name]);
  const [words, setWords] = useState(() => calc.text(index, sel.r, sel.c));
  const [problem, setProblem] = useState("");
  const [title, about] = TITLES[name];
  const save = (event) => {
    event.preventDefault();
    const now = text.trim();
    if (name === "link") {
      let url = now;
      if (url && !/^(https?:\/\/|mailto:|#)/i.test(url)) url = /^[^\s@]+@[^\s@]+\.\w+$/.test(url) ? `mailto:${url}` : /^[\w-]+(\.[\w-]+)+/.test(url) ? `https://${url}` : "";
      if (now && !url) { setProblem("Write a web address, an email address, or #Sheet1!A1 for a place in this workbook."); return; }
      onLink(url, words);
    }
    if (name === "note") onNote(now);
    if (name === "format") run("format", now || "general");
    if (name === "width" || name === "height") {
      const size = Number(now);
      if (!(size >= 6 && size <= 1200)) { setProblem("Use a number from 6 to 1200."); return; }
      run("setSize", { axis: name === "width" ? "col" : "row", size: Math.round(size) });
    }
    onClose();
  };
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-sm bg-white text-[#262626]">
        <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{about}</DialogDescription></DialogHeader>
        <form className="space-y-3" onSubmit={save}>
          {name === "note" ? <textarea autoFocus aria-label="Note" rows={4} maxLength={2000} value={text} onChange={(event) => setText(event.target.value)} className={cn(field, "h-auto resize-y py-1.5")} /> : <input autoFocus aria-label={title} value={text} placeholder={name === "link" ? "https://… or #Sheet2!A1" : undefined} inputMode={name === "width" || name === "height" ? "numeric" : undefined} onChange={(event) => { setText(event.target.value); setProblem(""); }} className={cn(field, name === "format" && "font-mono")} />}
          {name === "link" && !(typeof cell.v === "string" && cell.v[0] === "=") && <label className="block text-[12px] text-[#4b5262]">Words shown in the cell<input value={words} onChange={(event) => setWords(event.target.value)} className={field} /></label>}
          {name === "format" && (
            <>
              <p className="rounded bg-[#f4f5f8] px-2 py-1.5 text-[13px]">{formatValue(typeof value === "number" ? value : 1234.5, text || "General", doc.region).text || "(blank)"}</p>
              <div className="grid grid-cols-2 gap-1">{SAMPLES.map(([code, sample]) => <button key={code} type="button" onClick={() => setText(code)} className="truncate rounded border border-[#e2e5ec] px-2 py-1 text-left text-[12px] hover:border-[#2f5fb8]">{formatValue(sample, code, doc.region).text}</button>)}</div>
            </>
          )}
          {problem && <p role="alert" className="text-[12px] text-[#b42318]">{problem}</p>}
          <div className="flex justify-end gap-2">
            {(name === "link" || name === "note") && (cell.l || cell.n) && <button type="button" className={cn(ghost, "mr-auto")} onClick={() => { if (name === "link") onLink("", null); else onNote(""); onClose(); }}>Remove</button>}
            <button type="button" className={ghost} onClick={onClose}>Cancel</button>
            <button type="submit" className={main}>Save</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// After a file is opened: does it replace this workbook, or join it?
export function OpenedDialog({ opened, empty, onReplace, onAdd, onClose }) {
  const { name, doc, lost } = opened;
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-md bg-white text-[#262626]">
        <DialogHeader><DialogTitle className="break-words">{name}</DialogTitle><DialogDescription>{doc.sheets.length === 1 ? "1 sheet is ready." : `${doc.sheets.length} sheets are ready.`}{empty ? "" : " Replacing removes the sheets that are open now. You can undo it."}</DialogDescription></DialogHeader>
        {lost.length > 0 && <div className="rounded border border-[#f0d9a8] bg-[#fffaf0] p-2.5 text-[12.5px]"><p className="font-semibold">Not everything came across:</p><ul className="list-disc pl-4">{lost.map((item) => <li key={item}>{item}</li>)}</ul></div>}
        <div className="flex flex-wrap justify-end gap-2"><button type="button" className={ghost} onClick={onClose}>Cancel</button>{!empty && <button type="button" className={ghost} onClick={onAdd}>Add as new sheets</button>}<button type="button" className={main} onClick={onReplace}>{empty ? "Open" : "Replace this workbook"}</button></div>
      </DialogContent>
    </Dialog>
  );
}
