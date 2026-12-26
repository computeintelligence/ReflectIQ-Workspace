import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import SidePanel from "@/components/composer/docs/panels/SidePanel";
import ProofPanel from "@/components/proof/ProofPanel";
import AiPanel from "@/components/sheet/AiPanel";
import { ChecksPanel, ErrorsPanel, FindPanel, FunctionsPanel, NamesPanel, PivotPanel, PrintPanel, RulesPanel, SortPanel } from "@/components/sheet/DataPanels";
import FormulaField from "@/components/sheet/FormulaField";
import ObjectPanel from "@/components/sheet/ObjectPanel";
import SheetGrid from "@/components/sheet/SheetGrid";
import { ChoicesMenu, FilterMenu, OpenedDialog, SheetDialog, SheetMenu } from "@/components/sheet/SheetPopups";
import SheetRibbon from "@/components/sheet/SheetRibbon";
import SheetTabs from "@/components/sheet/SheetTabs";
import FileMenu from "@/components/sheet/FileMenu";
import { LeftRail, RightRail } from "@/components/sheet/Rails";
import { Sym } from "@/components/sheet/ribbon/art";
import { PENS } from "@/components/sheet/ribbon/DrawTab";
import { AboutPanel, CellPanel, KeysPanel, ParagraphPanel } from "@/components/sheet/panels/CellPanels";
import { PLUGIN_NAMES, PluginPanel } from "@/components/sheet/panels/PluginPanels";
import { ChatPanel, CommentsPanel, EncryptPanel, ProtectBookPanel, ProtectSheetPanel, RangesPanel, SharePanel, VersionsPanel, keepVersions, snapshotOf } from "@/components/sheet/panels/TeamPanels";
import { ColumnsPanel, GoalPanel, HeadersPanel, ImageUrlPanel, LinksPanel, MacrosPanel, RecommendedPanel, SolverPanel, SparkPanel, WatchPanel } from "@/components/sheet/panels/ToolPanels";
import useMacros from "@/components/sheet/useMacros";
import useSheetRoom from "@/components/sheet/useSheetRoom";
import useSheetActions from "@/components/sheet/useSheetActions";
import useSheetAi from "@/components/sheet/useSheetAi";
import useSheetInput from "@/components/sheet/useSheetInput";
import useWorkbook, { cellSel } from "@/components/sheet/useWorkbook";
import { Item, Pop } from "@/components/slides/studio/ui";
import CommandPalette, { useCommandShortcut } from "@/components/studio/CommandPalette";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import EditorTemplates from "@/components/studio/EditorTemplates";
import useProofread from "@/hooks/useProofread";
import useReflectIQStudio from "@/hooks/useReflectIQStudio";
import { checkAt, checkChoices } from "@/lib/sheet/data";
import { formatValue } from "@/lib/sheet/format";
import { autoHeights } from "@/lib/sheet/geometry";
import { OPENS, downloadCsv, downloadObject, downloadXlsx, joinWorkbooks, openWorkbook, printSheet } from "@/lib/sheet/files";
import { editText, newId, normalizeSheetDoc, setCells, typed, usedArea, withSheet } from "@/lib/sheet/model";
import { OBJECT_NAMES, readPicture } from "@/lib/sheet/objects";
import { traceMore } from "@/lib/sheet/trace";
import { themeOf } from "@/lib/sheet/themes";
import { typograf } from "@/lib/deck/typograf";
import { passFits } from "@/lib/sheet/crypt";
import { cn } from "@/lib/utils";
import { areaOf, parseArea, parseRef, refOf } from "@/lib/sheet/refs";
import { SHEET_TEMPLATES } from "@/lib/studio-templates";

const PANELS = { sort: "Custom sort", rules: "Conditional formatting", checks: "Data validation", newPivot: "PivotTable", pivot: "PivotTable", find: "Find and replace", names: "Name manager", functions: "Functions", errors: "Check for errors", print: "Print", ai: "Ask about this sheet", recommended: "Recommended charts", spark: "Sparkline", imageUrl: "Image from the web", headers: "Header and footer", watch: "Watch window", links: "External links", columns: "Text to columns", goal: "Goal seek", solver: "Solver", share: "Sharing", chat: "Chat", comments: "Comments", versions: "Version history", encrypt: "Encrypt", protectBook: "Protect workbook", protectSheet: "Protect sheet", ranges: "Protected ranges", macros: "Macros", cell: "Cell settings", paragraph: "Paragraph settings", keys: "Help and shortcuts", about: "About this file" };
const LOOK = "reflectiq.sheet.view";
const KEPT = ["theme", "darkCells", "toolbar", "combine", "left", "right", "bar", "headings", "tidy", "off", "recent"];
const saved = () => { try { return JSON.parse(window.localStorage.getItem(LOOK)) || {}; } catch { return {}; } };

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
export default function SheetEditor({ file, title = file.title, name: nameField, me, shared = false, sealed = false, starred = false, onSeal, onStar, onLeave, onWorkspace, onSnapshot }) {
  const wb = useWorkbook({ file, onSnapshot });
  const { doc, sheet, calc, index, sel, area, commit } = wb;
  const [view, setView] = useState(() => ({ zoom: 1, formulas: false, headings: true, ...saved() }));
  const [tab, setTab] = useState("Home");
  const [picked, setPicked] = useState([]);
  const [panel, showPanel] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [popup, setPopup] = useState(null);
  const [paint, setPaint] = useState(null);
  const [opened, setOpened] = useState(null);
  const [working, setWorking] = useState("");
  const [palette, setPalette] = useState(false);
  const [templates, setTemplates] = useState(false);
  const [proofOpen, setProofOpen] = useState(false);
  const [place, setPlace] = useState(null);
  const [fileMenu, setFileMenu] = useState(false);
  const [tall, setTall] = useState(false);
  const [arrows, setArrows] = useState([]);
  const [tool, setTool] = useState("select");
  const [pens, setPens] = useState(PENS);
  const [unlocked, setUnlocked] = useState(() => new Set());
  const [asking, setAsking] = useState(null);
  const grid = useRef(null);
  const openInput = useRef(null);
  const pictureInput = useRef(null);
  useCommandShortcut(setPalette);
  const chosen = picked[picked.length - 1] || null;
  const setChosen = (id) => setPicked(id ? [id] : []);
  const setPanel = useCallback((next) => { if (next === "spelling") { setProofOpen(true); return; } showPanel(next); }, []);
  const room = useSheetRoom({ wb, me });
  const theme = themeOf(doc);

  useEffect(() => { try { window.localStorage.setItem(LOOK, JSON.stringify(Object.fromEntries(KEPT.map((key) => [key, view[key]])))); } catch { /* kept for this visit only */ } }, [view]);
  // Arrows point at cells; once those change they would point at the wrong ones.
  useEffect(() => setArrows([]), [doc.sheets]);
  // The state a file had before today's first change is kept as a version.
  const before = useRef(doc);
  useEffect(() => {
    const first = before.current;
    if (!first || shared || doc.sheets === first.sheets) return;
    before.current = null;
    const last = first.versions?.[0];
    if (!first.sheets.some(usedArea) || (last && Date.now() - new Date(last.at) < 1800000)) return;
    wb.quiet((now) => ({ ...now, versions: keepVersions([{ id: newId("v"), at: new Date().toISOString(), by: me.name, name: "", doc: snapshotOf(first) }, ...(now.versions || [])]) }));
  }, [doc.sheets]); // eslint-disable-line react-hooks/exhaustive-deps

  const act = useSheetActions({ wb, me, view, setView, chosen, picked, setPicked, setPanel, setDialog, grid, setPaint, opened: unlocked });
  const macros = useMacros({ wb, run: act.run });
  const run = (name, ...args) => { macros.note(name, args); return act.run(name, ...args); };
  const doing = { ...act, run };
  const onChoices = (r, c) => { const box = grid.current.boxAt(r, c); setPopup({ kind: "choices", at: { x: box.left, y: box.bottom }, r, c }); };
  const onTyped = (typedIn) => {
    macros.note("type", [typedIn]);
    const { v } = typedIn.value;
    if (view.tidy && typeof v === "string" && v[0] !== "=" && typograf(v) !== v) act.run("writeCells", [[typedIn.r, typedIn.c, typograf(v)]]);
  };
  const input = useSheetInput({ wb, act: doing, onTyped, grid, setChosen, setPanel, setDialog, paint, setPaint, onChoices, onSearch: () => setPalette(true), onSave: () => { if (room.mode === "strict" && room.others.length) { room.sync(); toast.success("Your changes were sent"); return; } wb.retry(); toast("Everything saves by itself"); } });
  const { edit, startEdit, finishEdit } = input;
  const ai = useSheetAi({ wb, title });

  const heights = useMemo(() => autoHeights(sheet, calc, index), [sheet, calc, index]);
  const stats = useMemo(() => statsOf(calc, index, sel.areas), [calc, index, sel.areas]);
  const errorCount = useMemo(() => doc.sheets.reduce((sum, _, i) => sum + calc.errors(i).length, 0), [calc, doc.sheets]);
  const cell = sheet.cells[refOf(sel.r, sel.c)];
  const format = calc.format(index, sel.r, sel.c);
  const object = chosen && sheet.objects.find((item) => item.id === chosen);
  const say = (value) => formatValue(stats.format ? value : Number(value.toPrecision(8)), stats.format, doc.region).text;

  const choose = (id, more) => {
    if (!id) { setPicked([]); showPanel((now) => (now === "object" ? null : now)); return; }
    if (edit) finishEdit();
    const { group } = sheet.objects.find((item) => item.id === id) || {};
    const ids = group ? sheet.objects.filter((item) => item.group === group).map((item) => item.id) : [id];
    setPicked(!more ? ids : picked.includes(id) ? picked.filter((one) => !ids.includes(one)) : [...picked, ...ids]);
    showPanel("object");
  };
  const goTo = (hit) => { if (hit.sheet !== undefined && hit.sheet !== index) wb.open(hit.sheet, cellSel(hit.r, hit.c)); else input.goTo(hit.r, hit.c); };
  const openSheet = (i) => {
    setPopup(null);
    choose(null);
    // While a formula is being written, other sheets can be opened to point at.
    if (edit?.text[0] !== "=" && !finishEdit()) return;
    wb.open(i);
    if (doc.sheets[i].pivot) setPanel("pivot"); else showPanel((now) => (now === "pivot" || now === "sort" ? null : now));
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
  const replaceWith = (next, words) => { setChosen(null); setPanel(null); input.setClip(null); commit((now) => ({ ...now, ...normalizeSheetDoc(next) }), { sel: cellSel(0, 0) }); toast.success(words, { action: { label: "Undo", onClick: wb.undo } }); };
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

  const beginFormula = (text) => { showPanel((now) => (now === "functions" ? null : now)); startEdit(sel.r, sel.c, text); };
  const pickFunction = (name) => {
    setView((now) => ({ ...now, recent: [name, ...(now.recent || []).filter((item) => item !== name)].slice(0, 10) }));
    if (edit?.text[0] === "=") { const text = `${edit.text.slice(0, edit.caret)}${name}(${edit.text.slice(edit.caret)}`; input.onEdit(text, edit.caret + name.length + 1, "cell"); } else beginFormula(`=${name}(`);
  };
  const insertText = (text, fresh) => { if (edit) input.onEdit(`${edit.text.slice(0, edit.caret)}${text}${edit.text.slice(edit.caret)}`, edit.caret + text.length, "cell"); else fresh(); };
  const imageFrom = async (url, alt) => { setWorking("Adding the picture…"); try { const response = await fetch(url); if (!response.ok) throw new Error("missing"); run("picture", { ...(await readPicture(await response.blob())), alt }); setPanel("object"); } catch { toast.error("That website doesn't let its picture be used here. Save it, then add it from your device."); } finally { setWorking(""); } };
  const trace = (way) => { const more = traceMore(calc, index, { r: sel.r, c: sel.c }, way, arrows); if (more.length) setArrows([...arrows, ...more]); else toast(arrows.some((arrow) => arrow.way === way) ? "There are no further cells to trace." : way === "in" ? "This cell has no formula that reads other cells." : "No formula reads this cell."); };
  const writeCell = (r, c, change) => { if (act.allowed([{ r1: r, c1: c, r2: r, c2: c }])) commit((now) => withSheet(now, index, (item) => setCells(item, [[r, c, change]]))); };
  const openLink = () => {
    const raw = cell?.l || /^=\s*HYPERLINK\(\s*"([^"]+)"/i.exec(String(cell?.v || ""))?.[1];
    if (!raw) return;
    if (raw[0] === "#") jump(raw.slice(1)); else if (/^(https?:|mailto:)/i.test(raw)) window.open(raw, "_blank", "noopener,noreferrer");
  };
  const linked = Boolean(cell?.l) || /^=\s*HYPERLINK\(/i.test(String(cell?.v || ""));

  const menuItems = () => {
    const lines = (axis, name, before, after) => [[`Insert ${name} ${before}`, () => run("insert", { axis })], [`Insert ${name} ${after}`, () => run("insert", { axis, side: "after" })], [`Delete ${name}`, () => run("remove", axis)], [`Hide ${name}`, () => run("hide", axis)], [`Unhide nearby ${name}`, () => run("unhide", axis)], [axis === "row" ? "Row height…" : "Column width…", () => setDialog(axis === "row" ? "height" : "width")], ["Fit to contents", () => run("fit", { axis })]];
    if (popup.object) return [["Make a copy", () => run("copyObject", popup.object)], ["Bring to front", () => run("orderObject", { id: popup.object, front: true })], ["Send to back", () => run("orderObject", { id: popup.object })], null, ["Delete", () => run("dropObjects"), "Del"]];
    if (popup.paste) return [["Paste", () => input.pasteButton("all")], ["Values only", () => input.pasteButton("values")], ["Formulas only", () => input.pasteButton("formulas")], ["Formatting only", () => input.pasteButton("formats")], ["Swap rows and columns", () => input.pasteButton("turned")]];
    const clip = [["Cut", () => input.copyButton(true), "Ctrl+X"], ["Copy", () => input.copyButton(false), "Ctrl+C"], ["Paste", () => input.pasteButton("all"), "Ctrl+V"], ["Paste values only", () => input.pasteButton("values")]];
    if (popup.heading) return [...clip, null, ...(popup.heading === "row" ? lines("row", "rows", "above", "below") : lines("col", "columns", "left", "right")), ...(popup.heading === "col" ? [null, ["Sort smallest first", () => run("sort", false)], ["Sort largest first", () => run("sort", true)]] : [])];
    return [...clip, null, ["Insert rows above", () => run("insert", { axis: "row" })], ["Insert columns left", () => run("insert", { axis: "col" })], ["Delete rows", () => run("remove", "row")], ["Delete columns", () => run("remove", "col")], ["Clear contents", () => run("clear"), "Del"], null, ["Sort smallest first", () => run("sort", false)], ["Sort largest first", () => run("sort", true)], [sheet.filter ? "Remove the filter" : "Filter", () => run("filter")], null, ["Add comment…", () => setPanel("comments")], [cell?.n ? "Edit note…" : "Add note…", () => setDialog("note"), "Shift+F2"], [cell?.l ? "Edit link…" : "Add link…", () => setDialog("link")], ...(linked ? [["Open link", openLink]] : []), ["Number format…", () => setDialog("format"), "Ctrl+1"], ["Name this range…", () => setPanel("names")]];
  };

  const commands = [
    ["New from template", () => setTemplates(true)], ["Open Excel or CSV file", () => openInput.current.click()], ["Download Excel file", excel], ["Download CSV file", () => downloadCsv(calc, index, title)], ["Print or save as PDF", () => setPanel("print")], ["Add sheet", () => run("addSheet")], ["Insert row above", () => run("insert", { axis: "row" })], ["Insert column left", () => run("insert", { axis: "col" })], ["Add 100 rows", () => run("addRows", 100)], ["Sum the selection", () => run("autoSum", "SUM")], ["Insert column chart", () => run("chart", "column")], ["Insert line chart", () => run("chart", "line")], ["Insert SmartArt process", () => run("smartart", "process")], ["Summary table", () => setPanel("newPivot")], ["Conditional formatting", () => setPanel("rules")], ["Data validation and dropdowns", () => setPanel("checks")], ["Custom sort", () => setPanel("sort")], ["Filter", () => run("filter")], ["Remove repeated rows", () => run("dedupe")], ["Find and replace", () => setPanel("find")], ["Named ranges", () => setPanel("names")], ["All functions", () => setPanel("functions")], ["Check for errors", () => setPanel("errors")], ["Freeze top row", () => run("freeze", "row")], ["Protect or unprotect sheet", () => setPanel("protectSheet")], ["Goal seek", () => setPanel("goal")], ["Solver", () => setPanel("solver")], ["Share", () => setPanel("share")], ["Comments", () => setPanel("comments")], ["Version history", () => setPanel("versions")], ["Macros", () => setPanel("macros")], ["Page break preview", () => run("show", "pages", !view.pages)], ["Sparkline", () => setPanel("spark:line")], ["Clear formatting", () => run("clear", "styles")], ["Ask about this sheet", () => setPanel("ai")],
  ].map(([label, does]) => ({ label, run: does }));

  const closePanel = useCallback(() => { showPanel(null); setPicked([]); grid.current?.focus(); }, []);
  const [name, part] = (panel || "").split(":");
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
    if (name === "ai") return <AiPanel key={panel} wb={wb} ai={{ ...ai, start: part }} onRun={ai.run} onFormula={(text) => writeCell(sel.r, sel.c, (old) => ({ ...old, v: text }))} onRows={(answer) => { if (answer.before) { if (answer.at.sheet !== index) { toast("Go back to the sheet you asked about first."); return; } putRows(answer.rows, answer.at, true); } else putRows(answer.rows, sel, false); ai.clear(); }} />;
    if (name === "recommended") return <RecommendedPanel wb={wb} act={act} run={run} />;
    if (name === "spark") return <SparkPanel key={`${part}${sel.r}:${sel.c}`} kind={part} wb={wb} run={run} />;
    if (name === "imageUrl") return <ImageUrlPanel onAdd={imageFrom} />;
    if (name === "headers") return <HeadersPanel wb={wb} run={run} />;
    if (name === "watch") return <WatchPanel wb={wb} run={run} onJump={jump} />;
    if (name === "links") return <LinksPanel wb={wb} run={run} />;
    if (name === "columns") return <ColumnsPanel wb={wb} run={run} />;
    if (name === "goal") return <GoalPanel wb={wb} act={act} />;
    if (name === "solver") return <SolverPanel wb={wb} act={act} />;
    if (name === "macros") return <MacrosPanel wb={wb} run={run} macros={macros} />;
    if (name === "share") return <SharePanel wb={wb} file={file} shared={shared} sealed={sealed} />;
    if (name === "chat") return <ChatPanel wb={wb} run={run} me={me} room={room} />;
    if (name === "comments") return <CommentsPanel wb={wb} run={run} me={me} onGo={goTo} />;
    if (name === "versions") return <VersionsPanel wb={wb} me={me} shared={shared} onRestore={(item) => replaceWith({ version: 2, active: 0, ...item.doc }, "Version restored")} />;
    if (name === "encrypt") return <EncryptPanel sealed={sealed} shared={shared} onSeal={async (password) => { onSeal(password); wb.quiet((now) => ({ ...now, share: undefined, collabKey: undefined })); toast.success(password ? "The file is encrypted from now on" : "The password is removed"); }} />;
    if (name === "protectSheet") return <ProtectSheetPanel key={sheet.id} wb={wb} run={run} />;
    if (name === "protectBook") return <ProtectBookPanel wb={wb} run={run} />;
    if (name === "ranges") return <RangesPanel wb={wb} run={run} opened={unlocked} onOpen={setAsking} />;
    if (name === "cell") return <CellPanel wb={wb} run={run} s={cell?.s || {}} theme={theme} />;
    if (name === "paragraph") return <ParagraphPanel run={run} s={cell?.s || {}} />;
    if (name === "keys") return <KeysPanel />;
    if (name === "about") return <AboutPanel wb={wb} title={title} file={file} />;
    if (name === "plugin") return <PluginPanel id={part} wb={wb} run={run} object={object} file={file} onGo={goTo} />;
    return null;
  };
  const inside = body();
  const shownPlace = place ?? (area.r1 === area.r2 && area.c1 === area.c2 ? refOf(sel.r, sel.c) : Object.keys(doc.names).find((key) => { const found = parseArea(doc.names[key].replace(/\$/g, "").split("!").pop()); return found && areaOf(found) === areaOf(area) && doc.names[key].replace(/^'|'(?=!)/g, "").startsWith(`${sheet.name}!`); }) || areaOf(area));
  const secret = Boolean(sheet.locked && cell?.s?.hide && String(cell?.v ?? "")[0] === "=");
  const barText = edit ? edit.text : secret ? "" : editText(cell, doc.region);
  const status = working || { saving: "Saving…", saved: "", held: `Not sent yet${room.waiting ? `, ${room.waiting} waiting` : ""}` }[wb.status];
  const coarse = typeof window !== "undefined" && window.innerWidth < 768;
  const systemDark = typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = view.theme === "dark" || (view.theme === "system" && systemDark);
  const openComments = Object.values(sheet.cells).reduce((sum, one) => sum + (one.c?.filter((item) => !item.done).length || 0), 0);
  const people = room.others;

  const x = {
    run, view, sheet, doc, calc, index, sel, cell, s: cell?.s || {}, format, region: doc.region, theme, picked, chosen, object, me, shared, sealed, starred, dark, room, arrows, errors: errorCount, busy: ai.busy, canUndo: wb.canUndo, canRedo: wb.canRedo,
    painting: Boolean(paint), copy: input.copyButton, paste: input.pasteButton, pasteMenu: (event) => setPopup({ kind: "menu", paste: true, at: { x: event.clientX, y: event.clientY } }),
    useFunction: pickFunction, useName: (word) => insertText(word, () => beginFormula(`=${word}`)), recent: view.recent || [], symbol: (mark) => insertText(mark, () => run("symbol", mark)),
    pickImage: () => pictureInput.current.click(), imageFrom, openFile: () => openInput.current.click(), comment: () => setPanel("comments"), ask,
    ink: { tool, pens }, setTool: (next) => { setTool(next); setPicked([]); }, setPen: (id, patch) => { setPens((now) => ({ ...now, [id]: { ...now[id], ...patch } })); setTool(id); },
    trace, untrace: (way) => setArrows(way === "all" ? [] : arrows.filter((arrow) => arrow.way !== way)),
    recording: macros.recording, paused: macros.paused, record: macros.record, pause: macros.pause,
    off: view.off || [], setOff: (off) => run("show", "off", off), proofing: proof.enabled, toggleProof: proof.toggle,
    leave: onLeave, star: onStar, search: () => setPalette(true),
  };

  return (
    <div className="sheet-app relative flex h-[100svh] flex-col overflow-hidden bg-[#f1f1f1] text-[13px] text-[#262626]" data-look={dark ? "dark" : view.theme === "white" ? "white" : "light"} data-dark-cells={dark && view.darkCells ? "" : undefined}>
      <h1 className="sr-only">{title || "Spreadsheet"}</h1>
      <SheetRibbon x={x} tab={tab} onTab={(next) => { setTab(next); if (next !== "Draw") setTool("select"); }} onFile={() => setFileMenu(true)} people={room.people} />

      {view.bar !== false && <div data-chrome className="flex shrink-0 items-start gap-0 bg-[#f1f1f1] pb-1.5 pl-[22px] pr-2.5 pt-2 max-md:pl-1.5 max-md:pr-1.5 lg:pl-[34px]">
        <div className="relative shrink-0">
        <input
          aria-label="Go to a cell or name"
          value={shownPlace}
          spellCheck={false}
          onFocus={(event) => { setPlace(shownPlace); event.target.select(); }}
          onChange={(event) => setPlace(event.target.value)}
          onBlur={() => setPlace(null)}
          onKeyDown={(event) => { if (event.key === "Enter") { jump(place ?? shownPlace); } if (event.key === "Escape") grid.current?.focus(); }}
          className="h-[22px] w-[92px] rounded-[3px] border border-[#cfcfcf] bg-white pl-2 pr-5 text-[13px] outline-none focus:border-[#217346] max-md:h-8 max-md:text-[16px]"
        />
          <Pop align="end" trigger={<button type="button" aria-label="Named ranges" className="absolute right-0 top-0 flex h-[22px] w-5 items-center justify-center max-md:h-8"><ChevronDown className="h-3 w-3" aria-hidden="true" /></button>}>
            {(close) => <>{Object.keys(doc.names).map((word) => <Item key={word} onClick={() => { close(); jump(word); }}>{word}</Item>)}<Item onClick={() => { close(); setPanel("names"); }}>Name manager…</Item></>}
          </Pop>
        </div>
        <button type="button" aria-label="Browse functions" title="Browse functions" onClick={() => setPanel("functions")} className="h-[22px] shrink-0 rounded px-2.5 font-serif text-[16px] italic leading-none hover:bg-[#dcdcdc] max-md:h-8">fx</button>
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
          className="min-w-0 flex-1 rounded-l-[3px] border border-[#cfcfcf] bg-white px-2 py-[2px] text-[13px] leading-[17px] focus:border-[#217346] max-md:py-1.5 max-md:text-[16px]"
          style={{ height: tall ? 92 : coarse ? 32 : 22, overflow: tall ? "auto" : "hidden" }}
        />
        <button type="button" aria-label={tall ? "Make the formula bar smaller" : "Make the formula bar larger"} aria-expanded={tall} onClick={() => setTall(!tall)} className="flex h-[22px] w-5 shrink-0 items-center justify-center rounded-r-[3px] border border-l-0 border-[#cfcfcf] bg-white hover:bg-[#f1f1f1] max-md:h-8"><ChevronDown className={cn("h-3 w-3", tall && "rotate-180")} aria-hidden="true" /></button>
      </div>}

      <div className="flex min-h-0 flex-1">
        {view.left !== false && <LeftRail panel={name} onPanel={setPanel} unread={room.unread} comments={openComments} issues={issues.length} />}
        <main data-cells className="relative min-h-0 min-w-0 flex-1 border-t border-[#bdbdbd]">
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
            picked={picked}
            run={run}
            arrows={arrows}
            people={people}
            pageView={Boolean(view.pages)}
            ink={{ tool, pen: pens[tool] || pens.pen }}
            readOnly={Boolean(sheet.locked || sheet.pivot)}
            gridRef={grid}
          />
          {ai.busy && <p role="status" className="absolute left-1/2 top-3 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#d5dae3] bg-white px-3 py-1.5 text-[12px] shadow-md"><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />Reading the sheet…</p>}
          <button type="button" aria-label="Ask about this sheet" title="Ask about this sheet" onClick={() => setPanel(name === "ai" ? null : "ai")} className="absolute bottom-7 right-7 z-20 flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-[#d9d9d9] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.18)] outline-none hover:bg-[#f4f4f4] focus-visible:ring-2 focus-visible:ring-[#217346]"><Sym id="aiChat" size={21} /></button>
        </main>
        {inside && <SidePanel title={name === "object" ? OBJECT_NAMES[object.kind] : name === "plugin" ? PLUGIN_NAMES[part] : PANELS[name]} onClose={closePanel}>{inside}</SidePanel>}
        {view.right !== false && <RightRail panel={name} onPanel={setPanel} object={object} />}
      </div>

      <SheetTabs
        sheets={doc.sheets}
        active={index}
        onOpen={openSheet}
        run={run}
        zoom={view.zoom}
        combine={view.combine !== false}
        status={wb.status === "error" ? <button type="button" className="font-semibold text-[#b42318] underline" onClick={wb.retry}>Not saved. Try again</button> : room.held ? <button type="button" className="font-semibold text-[#1a5c38] underline" onClick={room.sync}>{status}. Send now</button> : status}
        stats={stats.count > 1 ? `Average ${say(stats.sum / stats.count)}   Count ${stats.filled}   Min ${say(stats.min)}   Max ${say(stats.max)}   Sum ${say(stats.sum)}` : stats.filled > 1 ? `Count ${stats.filled}` : sheet.filter && Object.keys(sheet.filter.cols || {}).length ? `${sheet.filter.area.r2 - sheet.filter.area.r1 - Object.keys(sheet.filtered || {}).length} of ${sheet.filter.area.r2 - sheet.filter.area.r1} rows shown` : ""}
      />
      {fileMenu && <FileMenu x={x} wb={wb} title={title} name={nameField} onClose={() => { setFileMenu(false); grid.current?.focus(); }} onWorkspace={onWorkspace} onExcel={excel} onCsv={() => downloadCsv(calc, index, title)} onPdf={() => print()} onNew={() => setTemplates(true)} />}
      {asking && <RangeAsk range={asking} onClose={() => setAsking(null)} onOpen={() => { setUnlocked((now) => new Set([...now, asking.id])); setAsking(null); toast.success(`You can change ${asking.name} now`); }} />}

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

function RangeAsk({ range, onOpen, onClose }) {
  const [pass, setPass] = useState("");
  const [wrong, setWrong] = useState(false);
  const send = async (event) => { event.preventDefault(); if (await passFits(pass, range.pass)) onOpen(); else setWrong(true); };
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-sm bg-white text-[#262626]">
        <DialogHeader><DialogTitle>{range.name}</DialogTitle><DialogDescription>Enter the password to change these cells.</DialogDescription></DialogHeader>
        <form className="space-y-3" onSubmit={send}><input autoFocus type="password" aria-label="Password" autoComplete="off" value={pass} onChange={(event) => { setPass(event.target.value); setWrong(false); }} className="h-9 w-full rounded border border-[#d4d4d4] px-2" />{wrong && <p role="alert" className="text-[12px] text-[#b42318]">That password isn&apos;t right.</p>}<button type="submit" disabled={!pass} className="h-9 w-full rounded bg-[#217346] font-semibold text-white disabled:opacity-50">Unlock</button></form>
      </DialogContent>
    </Dialog>
  );
}
