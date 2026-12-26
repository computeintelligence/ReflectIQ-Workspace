import { useCallback, useMemo, useRef, useState } from "react";
import { Loader2, Minus, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import SidePanel from "@/components/composer/docs/panels/SidePanel";
import ProofPanel from "@/components/proof/ProofPanel";
import ProofreadButton from "@/components/proof/ProofreadButton";
import ReflectIQButton from "@/components/reflectiq/ReflectIQButton";
import AiPanel from "@/components/sheet/AiPanel";
import { ChecksPanel, ErrorsPanel, FindPanel, FunctionsPanel, NamesPanel, PivotPanel, PrintPanel, RulesPanel, SortPanel } from "@/components/sheet/DataPanels";
import FormulaField from "@/components/sheet/FormulaField";
import ObjectPanel from "@/components/sheet/ObjectPanel";
import SheetGrid from "@/components/sheet/SheetGrid";
import { ChoicesMenu, FilterMenu, OpenedDialog, SheetDialog, SheetMenu } from "@/components/sheet/SheetPopups";
import SheetRibbon from "@/components/sheet/SheetRibbon";
import SheetTabs from "@/components/sheet/SheetTabs";
import useSheetActions from "@/components/sheet/useSheetActions";
import useSheetAi from "@/components/sheet/useSheetAi";
import useSheetInput from "@/components/sheet/useSheetInput";
import useWorkbook, { cellSel } from "@/components/sheet/useWorkbook";
import CommandPalette, { useCommandShortcut } from "@/components/studio/CommandPalette";
import EditorTemplates from "@/components/studio/EditorTemplates";
import useProofread from "@/hooks/useProofread";
import useReflectIQStudio from "@/hooks/useReflectIQStudio";
import { checkAt, checkChoices } from "@/lib/sheet/data";
import { formatValue } from "@/lib/sheet/format";
import { autoHeights } from "@/lib/sheet/geometry";
import { OPENS, downloadCsv, downloadObject, downloadXlsx, joinWorkbooks, openWorkbook, printSheet } from "@/lib/sheet/files";
import { editText, normalizeSheetDoc, setCells, typed, usedArea, withSheet } from "@/lib/sheet/model";
import { OBJECT_NAMES } from "@/lib/sheet/objects";
import { areaOf, parseArea, parseRef, refOf } from "@/lib/sheet/refs";
import { SHEET_TEMPLATES } from "@/lib/studio-templates";

const PANELS = { sort: "Custom sort", rules: "Colour rules", checks: "Entry rules", newPivot: "Summary table", pivot: "Summary table", find: "Find and replace", names: "Named ranges", functions: "Functions", errors: "Check for errors", print: "Print", ai: "Ask about this sheet" };

// Sum, average and count of what is selected, for the status bar.
function statsOf(calc, index, areas) {
  const { rows, cols } = calc.extent(index);
  const seen = areas.length > 1 ? new Set() : null;
  let [sum, count, filled, min, max, format] = [0, 0, 0, Infinity, -Infinity, undefined];
  areas.forEach((area) => {
    for (let r = area.r1; r <= Math.min(area.r2, rows - 1); r += 1) {
      if (calc.rowHidden(index, r)) continue;
      for (let c = area.c1; c <= Math.min(area.c2, cols - 1); c += 1) {
        if (seen) { const key = r * 1024 + c; if (seen.has(key)) continue; seen.add(key); }
        const v = calc.read(index, r, c);
        if (v === null) continue;
        filled += 1;
        if (typeof v === "number") { sum += v; count += 1; format ||= calc.format(index, r, c); min = Math.min(min, v); max = Math.max(max, v); }
      }
    }
  });
  return { sum, count, filled, min, max, format };
}

// The spreadsheet editor. The workbook, its commands and its keyboard live in
// hooks; this puts them on the page.
export default function SheetEditor({ file, title = file.title, header, onSnapshot }) {
  const wb = useWorkbook({ file, onSnapshot });
  const { doc, sheet, calc, index, sel, area, commit } = wb;
  const [view, setView] = useState({ zoom: 1, formulas: false, headings: true });
  const [chosen, setChosen] = useState(null);
  const [panel, setPanel] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [popup, setPopup] = useState(null);
  const [paint, setPaint] = useState(null);
  const [opened, setOpened] = useState(null);
  const [working, setWorking] = useState("");
  const [palette, setPalette] = useState(false);
  const [templates, setTemplates] = useState(false);
  const [proofOpen, setProofOpen] = useState(false);
  const [place, setPlace] = useState(null);
  const grid = useRef(null);
  const openInput = useRef(null);
  const pictureInput = useRef(null);
  useCommandShortcut(setPalette);

  const act = useSheetActions({ wb, view, setView, chosen, setChosen, setPanel, setDialog, grid, setPaint });
  const { run } = act;
  const onChoices = (r, c) => { const box = grid.current.boxAt(r, c); setPopup({ kind: "choices", at: { x: box.left, y: box.bottom }, r, c }); };
  const input = useSheetInput({ wb, act, grid, setChosen, setPanel, setDialog, paint, setPaint, onChoices, onSearch: () => setPalette(true), onSave: () => { wb.retry(); toast("Everything saves by itself"); } });
  const { edit, startEdit, finishEdit } = input;
  const ai = useSheetAi({ wb, title });

  const heights = useMemo(() => autoHeights(sheet, calc, index), [sheet, calc, index]);
  const stats = useMemo(() => statsOf(calc, index, sel.areas), [calc, index, sel.areas]);
  const errorCount = useMemo(() => doc.sheets.reduce((sum, _, i) => sum + calc.errors(i).length, 0), [calc, doc.sheets]);
  const cell = sheet.cells[refOf(sel.r, sel.c)];
  const format = calc.format(index, sel.r, sel.c);
  const object = chosen && sheet.objects.find((item) => item.id === chosen);
  const say = (value) => formatValue(stats.format ? value : Number(value.toPrecision(8)), stats.format, doc.region).text;

  const choose = (id) => { setChosen(id); if (id) { if (edit) finishEdit(); setPanel("object"); } else setPanel((now) => (now === "object" ? null : now)); };
  const goTo = (hit) => { if (hit.sheet !== undefined && hit.sheet !== index) wb.open(hit.sheet, cellSel(hit.r, hit.c)); else input.goTo(hit.r, hit.c); };
  const openSheet = (i) => {
    setPopup(null);
    choose(null);
    // While a formula is being written, other sheets can be opened to point at.
    if (edit?.text[0] !== "=" && !finishEdit()) return;
    wb.open(i);
    if (doc.sheets[i].pivot) setPanel("pivot"); else setPanel((now) => (now === "pivot" || now === "sort" ? null : now));
  };
  const jump = (text) => {
    const word = text.trim();
    try {
      const name = Object.keys(doc.names).find((item) => item.toLowerCase() === word.toLowerCase());
      const ref = calc.refFrom(name ? doc.names[name] : word.toUpperCase().includes("!") ? word : word.toUpperCase(), index);
      if (ref.r1 >= doc.sheets[ref.sheet].rows || ref.c1 >= doc.sheets[ref.sheet].cols) throw new Error("outside");
      const next = { r: ref.r1, c: ref.c1, areas: [{ r1: ref.r1, c1: ref.c1, r2: Math.min(ref.r2, doc.sheets[ref.sheet].rows - 1), c2: Math.min(ref.c2, doc.sheets[ref.sheet].cols - 1) }] };
      if (ref.sheet === index) wb.select(next); else wb.open(ref.sheet, next);
    } catch { toast("Write a cell such as B12, a range such as A1:C9, or a name."); }
    grid.current?.focus();
  };

  /* ---------- files ---------- */

  const openFile = async (picked) => {
    if (!picked) return;
    setWorking("Opening…");
    try { setOpened({ ...(await openWorkbook(picked, doc.region)), name: picked.name }); } catch (error) { toast.error(error?.message || "That file couldn't be opened."); } finally { setWorking(""); }
  };
  const replaceWith = (next, words) => { setChosen(null); setPanel(null); input.setClip(null); commit(normalizeSheetDoc(next), { sel: cellSel(0, 0) }); toast.success(words, { action: { label: "Undo", onClick: wb.undo } }); };
  const excel = async () => { setWorking("Preparing the Excel file…"); try { await downloadXlsx(calc, title); } catch { toast.error("The Excel file couldn't be made. Try again."); } finally { setWorking(""); } };
  const print = async (only) => { try { await printSheet(calc, index, { title: title || "Spreadsheet", heights, area: only }); } catch { toast.error("The print window couldn't be opened."); } };

  /* ---------- the assistant ---------- */

  const putRows = (rows, at, clean) => {
    const box = { r1: at.r, c1: at.c, r2: at.r + rows.length - 1, c2: at.c + Math.max(...rows.map((row) => row.length)) - 1 };
    if (!act.allowed([box])) return;
    if (!clean) { let used = 0; for (let r = box.r1; r <= box.r2; r += 1) for (let c = box.c1; c <= box.c2; c += 1) if (calc.read(index, r, c) !== null) used += 1; if (used) { toast("There isn't enough empty space here. Select an empty cell first."); return; } }
    commit((now) => withSheet(now, index, (item) => setCells(item, rows.flatMap((row, i) => row.map((value, j) => [at.r + i, at.c + j, (old) => (clean && editText(old, doc.region) === value ? old : { ...typed(old, value, doc.region), ...(!clean && i === 0 ? { s: { ...old.s, b: true } } : {}) })])))), { sel: { r: box.r1, c: box.c1, areas: [box] } });
    toast.success(clean ? "Cells cleaned" : "Table added", { action: { label: "Undo", onClick: wb.undo } });
  };
  const ask = async (task) => {
    if (task === "formula" || task === "table") { ai.clear(); setPanel(`ai:${task}`); return; }
    if (task === "smartart") { const items = await ai.run("smartart"); if (items?.length) run("smartartFrom", items); return; }
    setPanel("ai");
    await ai.run(task);
  };
  const appendRows = (text) => { const used = usedArea(sheet); input.pasteText(text, { r: used ? used.r2 + 1 : 0, c: 0 }); };
  useReflectIQStudio({
    studio: "sheet",
    label: "this spreadsheet",
    insertLabel: "Add rows to sheet",
    getContext: () => {
      const { rows, cols } = calc.extent(index);
      const lines = Array.from({ length: Math.min(rows, 24) }, (_, r) => Array.from({ length: Math.min(cols, 12) }, (__, c) => calc.text(index, r, c)).join("\t")).filter((line) => line.trim());
      return `Spreadsheet "${title || "Untitled"}", sheet "${sheet.name}", ${rows} rows.\n${lines.join("\n")}`;
    },
    onInsert: appendRows,
  });

  const proofText = useMemo(() => {
    const used = usedArea(sheet);
    if (!used) return "";
    return Array.from({ length: Math.min(used.r2 + 1, 80) }, (_, r) => { const parts = Array.from({ length: Math.min(used.c2 + 1, 14) }, (__, c) => { const raw = sheet.cells[refOf(r, c)]?.v; return raw === undefined ? "" : `${refOf(r, c)} = ${typeof raw === "number" ? calc.text(index, r, c) : raw}`; }).filter(Boolean); return parts.length ? `Row ${r + 1}: ${parts.join(" | ")}` : ""; }).filter(Boolean).join("\n");
  }, [sheet, calc, index]);
  const proof = useProofread({ mode: "sheet", title, content: proofText });
  const issues = useMemo(() => (proof.enabled ? [...calc.errors(index).map(({ key, code }) => ({ id: `formula-${key}`, type: "formula", where: key, original: String(sheet.cells[key]?.v ?? ""), suggestion: "", note: code })), ...proof.issues] : []), [proof.enabled, proof.issues, calc, index, sheet.cells]);
  const marks = useMemo(() => new Map(issues.filter((issue) => issue.where).map((issue) => [issue.where, issue.note || "Open Proofread for the fix"])), [issues]);

  /* ---------- cells ---------- */

  const beginFormula = (text) => { setPanel((now) => (now === "functions" ? null : now)); startEdit(sel.r, sel.c, text); };
  const pickFunction = (name) => {
    if (edit?.text[0] === "=") { const text = `${edit.text.slice(0, edit.caret)}${name}(${edit.text.slice(edit.caret)}`; input.onEdit(text, edit.caret + name.length + 1, "cell"); } else beginFormula(`=${name}(`);
  };
  const writeCell = (r, c, change) => { if (act.allowed([{ r1: r, c1: c, r2: r, c2: c }])) commit((now) => withSheet(now, index, (item) => setCells(item, [[r, c, change]]))); };
  const openLink = () => {
    const raw = cell?.l || /^=\s*HYPERLINK\(\s*"([^"]+)"/i.exec(String(cell?.v || ""))?.[1];
    if (!raw) return;
    if (raw[0] === "#") jump(raw.slice(1)); else if (/^(https?:|mailto:)/i.test(raw)) window.open(raw, "_blank", "noopener,noreferrer");
  };
  const linked = Boolean(cell?.l) || /^=\s*HYPERLINK\(/i.test(String(cell?.v || ""));

  const menuItems = () => {
    const lines = (axis, name, before, after) => [[`Insert ${name} ${before}`, () => run("insert", { axis })], [`Insert ${name} ${after}`, () => run("insert", { axis, side: "after" })], [`Delete ${name}`, () => run("remove", axis)], [`Hide ${name}`, () => run("hide", axis)], [`Unhide nearby ${name}`, () => run("unhide", axis)], [axis === "row" ? "Row height…" : "Column width…", () => setDialog(axis === "row" ? "height" : "width")], ["Fit to contents", () => run("fit", { axis })]];
    if (popup.object) return [["Make a copy", () => run("copyObject", popup.object)], ["Bring to front", () => run("orderObject", { id: popup.object, front: true })], ["Send to back", () => run("orderObject", { id: popup.object })], null, ["Delete", () => run("removeObject", popup.object), "Del"]];
    const clip = [["Cut", () => input.copyButton(true), "Ctrl+X"], ["Copy", () => input.copyButton(false), "Ctrl+C"], ["Paste", () => input.pasteButton("all"), "Ctrl+V"], ["Paste values only", () => input.pasteButton("values")]];
    if (popup.heading) return [...clip, null, ...(popup.heading === "row" ? lines("row", "rows", "above", "below") : lines("col", "columns", "left", "right")), ...(popup.heading === "col" ? [null, ["Sort smallest first", () => run("sort", false)], ["Sort largest first", () => run("sort", true)]] : [])];
    return [...clip, null, ["Insert rows above", () => run("insert", { axis: "row" })], ["Insert columns left", () => run("insert", { axis: "col" })], ["Delete rows", () => run("remove", "row")], ["Delete columns", () => run("remove", "col")], ["Clear contents", () => run("clear"), "Del"], null, ["Sort smallest first", () => run("sort", false)], ["Sort largest first", () => run("sort", true)], [sheet.filter ? "Remove the filter" : "Filter", () => run("filter")], null, [cell?.n ? "Edit note…" : "Add note…", () => setDialog("note"), "Shift+F2"], [cell?.l ? "Edit link…" : "Add link…", () => setDialog("link")], ...(linked ? [["Open link", openLink]] : []), ["Number format…", () => setDialog("format"), "Ctrl+1"], ["Name this range…", () => setPanel("names")]];
  };

  const commands = [
    ["New from template", () => setTemplates(true)], ["Open Excel or CSV file", () => openInput.current.click()], ["Download Excel file", excel], ["Download CSV file", () => downloadCsv(calc, index, title)], ["Print or save as PDF", () => setPanel("print")], ["Add sheet", () => run("addSheet")], ["Insert row above", () => run("insert", { axis: "row" })], ["Insert column left", () => run("insert", { axis: "col" })], ["Add 100 rows", () => run("addRows", 100)], ["Sum the selection", () => run("autoSum", "SUM")], ["Insert column chart", () => run("chart", "column")], ["Insert line chart", () => run("chart", "line")], ["Insert SmartArt process", () => run("smartart", "process")], ["Summary table", () => setPanel("newPivot")], ["Colour rules", () => setPanel("rules")], ["Entry rules and dropdowns", () => setPanel("checks")], ["Custom sort", () => setPanel("sort")], ["Filter", () => run("filter")], ["Remove repeated rows", () => run("dedupe")], ["Find and replace", () => setPanel("find")], ["Named ranges", () => setPanel("names")], ["All functions", () => setPanel("functions")], ["Check for errors", () => setPanel("errors")], ["Freeze top row", () => run("freeze", "row")], ["Protect or unprotect sheet", () => run("protect")], ["Clear formatting", () => run("clear", "styles")], ["Ask about this sheet", () => setPanel("ai")],
  ].map(([label, does]) => ({ label, run: does }));

  const closePanel = useCallback(() => { setPanel(null); setChosen(null); grid.current?.focus(); }, []);
  const name = panel?.startsWith?.("ai:") ? "ai" : panel;
  const body = () => {
    if (name === "object") return object ? <ObjectPanel item={object} wb={wb} run={run} busy={ai.busy} onDownload={() => downloadObject(object, calc, index).catch(() => toast.error("The picture couldn't be made."))} onFill={async () => { const items = await ai.run("smartart"); if (items?.length) run("setObject", object.id, { data: { ...object.data, items } }); }} /> : null;
    if (name === "sort") return <SortPanel key={sheet.id} wb={wb} act={act} onDone={closePanel} />;
    if (name === "rules") return <RulesPanel wb={wb} run={run} />;
    if (name === "checks") return <ChecksPanel key={`${sheet.id}${sel.r}:${sel.c}`} wb={wb} run={run} />;
    if (name === "newPivot") return <PivotPanel key="new" wb={wb} act={act} run={run} fresh />;
    if (name === "pivot") return <PivotPanel key={sheet.id} wb={wb} act={act} run={run} />;
    if (name === "find") return <FindPanel wb={wb} act={act} onGo={goTo} />;
    if (name === "names") return <NamesPanel wb={wb} run={run} onJump={jump} />;
    if (name === "functions") return <FunctionsPanel onPick={pickFunction} />;
    if (name === "errors") return <ErrorsPanel wb={wb} onGo={goTo} />;
    if (name === "print") return <PrintPanel wb={wb} run={run} onPrint={print} />;
    if (name === "ai") return <AiPanel key={panel} wb={wb} ai={{ ...ai, start: panel.split(":")[1] }} onRun={ai.run} onFormula={(text) => writeCell(sel.r, sel.c, (old) => ({ ...old, v: text }))} onRows={(answer) => { if (answer.before) { if (answer.at.sheet !== index) { toast("Go back to the sheet you asked about first."); return; } putRows(answer.rows, answer.at, true); } else putRows(answer.rows, sel, false); ai.clear(); }} />;
    return null;
  };
  const inside = body();
  const shownPlace = place ?? (area.r1 === area.r2 && area.c1 === area.c2 ? refOf(sel.r, sel.c) : Object.keys(doc.names).find((key) => { const found = parseArea(doc.names[key].replace(/\$/g, "").split("!").pop()); return found && areaOf(found) === areaOf(area) && doc.names[key].replace(/^'|'(?=!)/g, "").startsWith(`${sheet.name}!`); }) || areaOf(area));
  const barText = edit ? edit.text : editText(cell, doc.region);
  const status = working || { saving: "Saving…", error: "Not saved", saved: "Saved" }[wb.status];

  return (
    <div className="flex h-[100svh] flex-col overflow-hidden bg-white text-[13px] text-[#262626]">
      <SheetRibbon
        left={header}
        right={(
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <button type="button" onClick={() => setPalette(true)} aria-label="Search commands" title="Search commands (Ctrl+K)" className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-[#f1f3f7]"><Search className="h-4 w-4" aria-hidden="true" /></button>
            <ProofreadButton enabled={proof.enabled} onToggle={proof.toggle} count={issues.length} checking={proof.checking} onOpen={() => setProofOpen(true)} />
            <ReflectIQButton />
          </div>
        )}
        run={run}
        s={cell?.s || {}}
        format={format}
        region={doc.region}
        sample={calc.read(index, sel.r, sel.c)}
        view={view}
        sheet={sheet}
        canUndo={wb.canUndo}
        canRedo={wb.canRedo}
        painting={Boolean(paint)}
        hasFilter={Boolean(sheet.filter)}
        errors={errorCount}
        busy={ai.busy}
        onCopy={() => input.copyButton(false)}
        onCut={() => input.copyButton(true)}
        onPaste={input.pasteButton}
        onNew={() => setTemplates(true)}
        onOpen={() => openInput.current.click()}
        onExcel={excel}
        onCsv={() => downloadCsv(calc, index, title)}
        onPrint={() => setPanel("print")}
        onPicture={() => pictureInput.current.click()}
        onFunction={pickFunction}
        onAsk={ask}
      />

      <div className="flex min-h-8 shrink-0 items-start gap-1 border-b border-[#d5dae3] bg-white px-1.5 py-1">
        <input
          aria-label="Go to a cell or name"
          value={shownPlace}
          spellCheck={false}
          onFocus={(event) => { setPlace(shownPlace); event.target.select(); }}
          onChange={(event) => setPlace(event.target.value)}
          onBlur={() => setPlace(null)}
          onKeyDown={(event) => { if (event.key === "Enter") { jump(place ?? shownPlace); } if (event.key === "Escape") grid.current?.focus(); }}
          className="h-7 w-[84px] shrink-0 rounded border border-[#d4d4d4] px-1.5 text-center text-[12px] font-medium outline-none focus:border-[#2f5fb8]"
        />
        <button type="button" aria-label="Browse functions" title="Browse functions" onClick={() => setPanel("functions")} className="h-7 shrink-0 rounded px-1.5 font-serif text-[14px] italic text-[#4b5262] hover:bg-[#f1f3f7]">fx</button>
        <FormulaField
          label="Formula bar"
          value={barText}
          caret={edit?.caret}
          names={doc.names}
          active={edit?.from === "bar"}
          onFocus={(event) => { const at = event.target; if (!edit) { const caret = at.selectionStart; startEdit(sel.r, sel.c, undefined, "bar"); requestAnimationFrame(() => at.setSelectionRange(caret, caret)); } else if (edit.from !== "bar") input.onEdit(edit.text, edit.caret, "bar", true); }}
          onChange={(text, caret, moved) => { if (edit) input.onEdit(text, caret, "bar", moved); }}
          onKey={input.onEditKey}
          readOnly={Boolean(act.blocked())}
          className="max-h-[96px] min-w-0 flex-1 rounded border border-[#d4d4d4] px-2 py-[5px] font-mono text-[12.5px] leading-[16px] focus:border-[#2f5fb8] max-md:text-[16px]"
          style={{ height: Math.min(96, 28 + (barText.split("\n").length - 1) * 16 + Math.min(3, Math.floor(barText.length / 130)) * 16) }}
        />
      </div>

      <div className="flex min-h-0 flex-1">
        <main className="relative min-h-0 min-w-0 flex-1">
          <SheetGrid
            wb={wb}
            heights={heights}
            zoom={view.zoom}
            formulas={view.formulas}
            headings={view.headings}
            marks={marks}
            edit={edit}
            onEdit={input.onEdit}
            onEditKey={input.onEditKey}
            onStartEdit={startEdit}
            onFinishEdit={finishEdit}
            onPoint={input.onPoint}
            onArea={input.onArea}
            onFill={input.onFill}
            onResize={(axis, line, size) => run("setSize", { axis, line, size })}
            onFit={(axis, line) => run("fit", { axis, line })}
            onKey={input.onKey}
            onCopy={input.onCopy}
            onCut={input.onCut}
            onPaste={input.onPaste}
            onMenu={(event, more) => setPopup({ kind: "menu", at: { x: event.clientX, y: event.clientY }, ...more })}
            onFilter={(c, box) => { if (edit && !finishEdit()) return; setPopup({ kind: "filter", c, at: { x: box.right, y: box.bottom } }); }}
            onToggleBox={(r, c) => run("toggleBox", { r, c })}
            onChoices={onChoices}
            clip={input.clip}
            chosen={chosen}
            onChoose={choose}
            onObject={(id, patch, key) => run("setObject", id, patch, key)}
            onRemoveObject={(id) => run("removeObject", id)}
            readOnly={Boolean(sheet.locked || sheet.pivot)}
            gridRef={grid}
          />
          {ai.busy && <p role="status" className="absolute left-1/2 top-3 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#d5dae3] bg-white px-3 py-1.5 text-[12px] shadow-md"><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />Reading the sheet…</p>}
        </main>
        {inside && <SidePanel title={name === "object" ? OBJECT_NAMES[object.kind] : PANELS[name]} onClose={closePanel}>{inside}</SidePanel>}
      </div>

      <SheetTabs sheets={doc.sheets} active={index} onOpen={openSheet} run={run} />
      <footer className="flex h-7 shrink-0 items-center gap-3 border-t border-[#e7e9ee] bg-white px-2.5 text-[11.5px] text-[#4b5262]">
        <span className="shrink-0" role="status">{wb.status === "error" ? <button type="button" className="font-semibold text-[#b42318] underline" onClick={wb.retry}>Not saved. Try again</button> : status}</span>
        {sheet.filter && Object.keys(sheet.filter.cols || {}).length > 0 && <span className="hidden shrink-0 sm:inline">{sheet.filter.area.r2 - sheet.filter.area.r1 - Object.keys(sheet.filtered || {}).length} of {sheet.filter.area.r2 - sheet.filter.area.r1} rows shown</span>}
        <span className="min-w-0 flex-1 truncate text-right" data-stats>{stats.count > 1 ? `Average ${say(stats.sum / stats.count)}   Count ${stats.filled}   Min ${say(stats.min)}   Max ${say(stats.max)}   Sum ${say(stats.sum)}` : stats.filled > 1 ? `Count ${stats.filled}` : ""}</span>
        <span className="flex shrink-0 items-center">
          <button type="button" aria-label="Zoom out" onClick={() => run("zoom", view.zoom - 0.1)} className="flex h-6 w-6 items-center justify-center rounded hover:bg-[#f1f3f7]"><Minus className="h-3.5 w-3.5" aria-hidden="true" /></button>
          <button type="button" aria-label="Reset zoom" onClick={() => run("zoom", 1)} className="w-10 rounded text-center hover:bg-[#f1f3f7]">{Math.round(view.zoom * 100)}%</button>
          <button type="button" aria-label="Zoom in" onClick={() => run("zoom", view.zoom + 0.1)} className="flex h-6 w-6 items-center justify-center rounded hover:bg-[#f1f3f7]"><Plus className="h-3.5 w-3.5" aria-hidden="true" /></button>
        </span>
      </footer>

      {popup?.kind === "menu" && <SheetMenu key={`${popup.at.x}${popup.at.y}`} at={popup.at} items={menuItems()} onClose={() => { setPopup(null); grid.current?.focus(); }} />}
      {popup?.kind === "filter" && sheet.filter && <FilterMenu key={popup.c} at={popup.at} c={popup.c} wb={wb} run={run} onClose={() => setPopup(null)} />}
      {popup?.kind === "choices" && (() => { const check = checkAt(sheet, popup.r, popup.c); return check ? <ChoicesMenu at={popup.at} choices={checkChoices(calc, index, check)} onPick={(text) => writeCell(popup.r, popup.c, (old) => typed(old, text, doc.region))} onClose={() => { setPopup(null); grid.current?.focus(); }} /> : null; })()}
      {dialog && <SheetDialog key={dialog} name={dialog} wb={wb} run={run} onClose={() => { setDialog(null); setTimeout(() => grid.current?.focus(), 0); }} onLink={(url, words) => writeCell(sel.r, sel.c, (old) => { const next = { ...old, l: url || undefined }; if (words !== null && !(typeof old.v === "string" && old.v[0] === "=") && words !== calc.text(index, sel.r, sel.c)) next.v = words; if (url && next.v === undefined) next.v = words || url.replace(/^mailto:/, ""); return next; })} onNote={(text) => writeCell(sel.r, sel.c, (old) => ({ ...old, n: text || undefined }))} />}
      {opened && <OpenedDialog opened={opened} empty={!usedArea(sheet) && doc.sheets.length === 1 && !sheet.objects.length} onClose={() => setOpened(null)} onReplace={() => { replaceWith(opened.doc, "Workbook opened"); setOpened(null); }} onAdd={() => { commit((now) => joinWorkbooks(now, opened.doc), { sel: cellSel(0, 0) }); setOpened(null); }} />}
      <input ref={openInput} type="file" accept={OPENS} className="hidden" aria-label="Open a spreadsheet file" onChange={(event) => { openFile(event.target.files?.[0]); event.target.value = ""; }} />
      <input ref={pictureInput} type="file" accept="image/*" className="hidden" aria-label="Choose a picture" onChange={(event) => { const picked = event.target.files?.[0]; if (picked) input.addPicture(picked); event.target.value = ""; }} />

      <ProofPanel open={proofOpen} onClose={() => setProofOpen(false)} mode="sheet" issues={issues} checking={proof.checking} error={proof.error} onFix={(issue) => { const at = parseRef(issue.where); if (!at || !issue.suggestion) return; writeCell(at.row, at.col, (old) => typed(old, issue.suggestion, doc.region)); proof.dismiss(issue.id); }} onIgnore={(issue) => proof.dismiss(issue.id)} onJump={(issue) => { const at = parseRef(issue.where); if (at) input.goTo(at.row, at.col); }} />
      <CommandPalette open={palette} onOpenChange={setPalette} commands={commands} templates={SHEET_TEMPLATES} onPickTemplate={(template) => replaceWith(template.build(), "Template applied")} placeholder="Search commands, templates and files…" />
      <EditorTemplates open={templates} onOpenChange={setTemplates} templates={SHEET_TEMPLATES} onPick={(template) => { replaceWith(template ? template.build() : null, "Template applied"); setTemplates(false); }} title="Start from a template" description="It replaces the sheets that are open now. You can undo it." blankLabel="Blank spreadsheet" />
    </div>
  );
}
