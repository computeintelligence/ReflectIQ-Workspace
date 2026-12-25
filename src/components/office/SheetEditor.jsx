import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ClipboardPaste,
  Copy,
  Eraser,
  Italic,
  LayoutTemplate,
  Plus,
  Sigma,
  Trash2,
  Underline,
} from "lucide-react";
import SheetFormulaBar from "@/components/sheet/SheetFormulaBar";
import SheetGrid from "@/components/sheet/SheetGrid";
import SheetRibbon from "@/components/sheet/SheetRibbon";
import SheetTabs from "@/components/sheet/SheetTabs";
import CommandPalette, { useCommandShortcut } from "@/components/studio/CommandPalette";
import EditorMenuBar from "@/components/studio/EditorMenuBar";
import EditorTemplates from "@/components/studio/EditorTemplates";
import ReflectIQButton from "@/components/reflectiq/ReflectIQButton";
import ProofreadButton from "@/components/proof/ProofreadButton";
import ProofPanel from "@/components/proof/ProofPanel";
import useProofread from "@/hooks/useProofread";
import useReflectIQStudio from "@/hooks/useReflectIQStudio";
import { SHEET_TEMPLATES } from "@/lib/studio-templates";
import {
  blankSheet,
  boundsOf,
  computeSheet,
  deleteCols,
  deleteRows,
  insertCols,
  insertRows,
  normalizeSheetDoc,
  parseRef,
  refOf,
  statsOf,
} from "@/lib/sheet";
import { cn } from "@/lib/utils";

// The spreadsheet studio: a ribbon, a formula bar, a grid and sheet tabs. Every
// change lands in the file's snapshot a moment later, so nothing is lost.
export default function SheetEditor({ file, onSnapshot }) {
  const [doc, setDoc] = useState(() => normalizeSheetDoc(file.snapshot));
  const [sel, setSel] = useState({ r: 0, c: 0, r2: 0, c2: 0 });
  const [editing, setEditing] = useState(null);
  const [barValue, setBarValue] = useState("");
  const [status, setStatus] = useState("saved");
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [palette, setPalette] = useState(false);
  const [proofOpen, setProofOpen] = useState(false);

  useCommandShortcut(setPalette);

  const saveRef = useRef(onSnapshot);
  saveRef.current = onSnapshot;
  const timer = useRef(null);

  const sheet = doc.sheets[doc.active] || doc.sheets[0];
  const computed = useMemo(() => computeSheet(sheet, doc.sheets, doc.names), [sheet, doc.sheets, doc.names]);
  const bounds = boundsOf(sel);
  const stats = statsOf(computed, bounds);
  const cellKey = refOf(sel.r2, sel.c2);
  const activeStyle = sheet.cells[cellKey]?.s || {};

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const commit = (next) => {
    setDoc(next);
    setStatus("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        await saveRef.current?.({ snapshot: next });
        setStatus("saved");
      } catch {
        setStatus("error");
      }
    }, 700);
  };

  const updateSheet = (mutate) => {
    commit({ ...doc, sheets: doc.sheets.map((item, index) => (index === doc.active ? mutate(item) : item)) });
  };

  useEffect(() => {
    const raw = sheet.cells[cellKey]?.v;
    setBarValue(raw == null ? "" : String(raw));
  }, [cellKey, doc, sheet]);

  const writeCell = (row, col, value, style) =>
    updateSheet((current) => {
      const key = refOf(row, col);
      const cells = { ...current.cells };
      const existing = cells[key] || {};
      const next = { ...existing };
      if (value !== undefined) next.v = value;
      if (style !== undefined) next.s = { ...(existing.s || {}), ...style };
      if (next.s) {
        Object.keys(next.s).forEach((flag) => {
          if (next.s[flag] === undefined) delete next.s[flag];
        });
        if (!Object.keys(next.s).length) delete next.s;
      }
      if ((next.v === undefined || next.v === "") && !next.s) delete cells[key];
      else cells[key] = next;
      return { ...current, cells };
    });

  const select = (row, col, extend) => {
    setSel((current) => (extend ? { ...current, r2: row, c2: col } : { r: row, c: col, r2: row, c2: col }));
  };

  const startEdit = (row, col, initial) => {
    const raw = sheet.cells[refOf(row, col)]?.v;
    setSel({ r: row, c: col, r2: row, c2: col });
    setEditing({ r: row, c: col, value: initial !== undefined ? String(initial) : raw == null ? "" : String(raw) });
  };

  const commitEdit = (dRow, dCol) => {
    if (!editing) return;
    writeCell(editing.r, editing.c, editing.value);
    const row = Math.min(sheet.rows - 1, Math.max(0, editing.r + dRow));
    const col = Math.min(sheet.cols - 1, Math.max(0, editing.c + dCol));
    setEditing(null);
    setSel({ r: row, c: col, r2: row, c2: col });
  };

  const eachSelected = (callback) => {
    for (let row = bounds.top; row <= bounds.bottom; row += 1) {
      for (let col = bounds.left; col <= bounds.right; col += 1) callback(row, col);
    }
  };

  const applyStyle = (patch) =>
    updateSheet((current) => {
      const cells = { ...current.cells };
      eachSelected((row, col) => {
        const key = refOf(row, col);
        const existing = cells[key] || {};
        const style = { ...(existing.s || {}), ...patch };
        Object.keys(style).forEach((flag) => {
          if (style[flag] === undefined) delete style[flag];
        });
        const next = { ...existing };
        if (Object.keys(style).length) next.s = style;
        else delete next.s;
        if ((next.v === undefined || next.v === "") && !next.s) delete cells[key];
        else cells[key] = next;
      });
      return { ...current, cells };
    });

  const clearSelection = () =>
    updateSheet((current) => {
      const cells = { ...current.cells };
      eachSelected((row, col) => {
        const key = refOf(row, col);
        const existing = cells[key];
        if (!existing) return;
        const next = { ...existing };
        delete next.v;
        if (next.s && Object.keys(next.s).length) cells[key] = next;
        else delete cells[key];
      });
      return { ...current, cells };
    });

  const tsvOf = () => {
    const lines = [];
    for (let row = bounds.top; row <= bounds.bottom; row += 1) {
      const line = [];
      for (let col = bounds.left; col <= bounds.right; col += 1) {
        line.push(String(sheet.cells[refOf(row, col)]?.v ?? ""));
      }
      lines.push(line.join("\t"));
    }
    return lines.join("\n");
  };

  const pasteText = (text, atRow, atCol) =>
    updateSheet((current) => {
      const cells = { ...current.cells };
      const lines = String(text).replace(/\r/g, "").split("\n");
      if (lines.length && lines[lines.length - 1] === "") lines.pop();
      lines.forEach((line, offsetRow) => {
        line.split("\t").forEach((raw, offsetCol) => {
          const row = atRow + offsetRow;
          const col = atCol + offsetCol;
          const key = refOf(row, col);
          const existing = cells[key] || {};
          if (raw === "") {
            const next = { ...existing };
            delete next.v;
            if (next.s && Object.keys(next.s).length) cells[key] = next;
            else delete cells[key];
          } else {
            cells[key] = { ...existing, v: raw };
          }
        });
      });
      return {
        ...current,
        cells,
        rows: Math.max(current.rows, atRow + lines.length),
        cols: Math.max(current.cols, atCol + Math.max(...lines.map((line) => line.split("\t").length))),
      };
    });

  const autoSum = (kind) => {
    const { top, bottom, left } = bounds;
    let targetRow = bottom + 1;
    let rangeTop = top;
    if (top === bottom) {
      let row = sel.r2 - 1;
      while (row >= 0 && typeof computed.values[refOf(row, left)] === "number") row -= 1;
      rangeTop = row + 1;
      targetRow = sel.r2;
      if (rangeTop > sel.r2 - 1) {
        toast("Select the numbers you want to add up first");
        return;
      }
    }
    writeCell(targetRow, left, `=${kind}(${refOf(rangeTop, left)}:${refOf(bottom, left)})`);
    setSel({ r: targetRow, c: left, r2: targetRow, c2: left });
  };

  const runCommand = (name, arg) => {
    switch (name) {
      case "style":
        applyStyle({ [arg.key]: arg.value });
        break;
      case "toggle":
        applyStyle({ [arg]: activeStyle[arg] ? undefined : true });
        break;
      case "clearStyle":
        applyStyle({
          b: undefined,
          i: undefined,
          u: undefined,
          color: undefined,
          bg: undefined,
          size: undefined,
          font: undefined,
          align: undefined,
          format: undefined,
        });
        break;
      case "format":
        applyStyle({ format: arg });
        break;
      case "insertRow":
        updateSheet((current) => insertRows(current, arg === "above" ? bounds.top : bounds.bottom + 1));
        break;
      case "insertCol":
        updateSheet((current) => insertCols(current, arg === "left" ? bounds.left : bounds.right + 1));
        break;
      case "deleteRow":
        updateSheet((current) => deleteRows(current, bounds.top, bounds.bottom - bounds.top + 1));
        break;
      case "deleteCol":
        updateSheet((current) => deleteCols(current, bounds.left, bounds.right - bounds.left + 1));
        break;
      case "clear":
        clearSelection();
        break;
      case "autoSum":
        autoSum(arg);
        break;
      case "copy":
        navigator.clipboard
          .writeText(tsvOf())
          .then(() => toast.success("Copied"))
          .catch(() => toast.error("Your browser blocked the clipboard"));
        break;
      case "paste":
        navigator.clipboard
          .readText()
          .then((text) => text && pasteText(text, sel.r2, sel.c2))
          .catch(() => toast.error("Press Ctrl+V to paste instead"));
        break;
      case "addRows":
        updateSheet((current) => ({ ...current, rows: current.rows + 50 }));
        break;
      default:
        break;
    }
  };

  const addSheet = () => {
    commit({
      ...doc,
      sheets: [...doc.sheets, blankSheet(`Sheet${doc.sheets.length + 1}`)],
      active: doc.sheets.length,
    });
    setSel({ r: 0, c: 0, r2: 0, c2: 0 });
  };

  const renameSheet = (index, name) =>
    commit({ ...doc, sheets: doc.sheets.map((item, i) => (i === index ? { ...item, name } : item)) });

  const deleteSheet = (index) => {
    if (doc.sheets.length === 1) return;
    const sheets = doc.sheets.filter((_, i) => i !== index);
    commit({ ...doc, sheets, active: Math.max(0, index - 1) });
  };

  const applyTemplate = (template) => {
    commit(template ? template.build() : { active: 0, sheets: [blankSheet("Sheet1")] });
    setSel({ r: 0, c: 0, r2: 0, c2: 0 });
    setTemplatesOpen(false);
    toast.success("Template applied");
  };

  // A name stands for the selected range, so =SUM(Revenue) reads better than
  // =SUM(Budget!B2:B4).
  const defineName = () => {
    const label = window.prompt("Name this range, then use it in a formula — for example =SUM(Revenue)", "Revenue");
    const name = String(label || "").trim();
    if (!name) return;
    const ref = `${sheet.name}!${refOf(bounds.top, bounds.left)}:${refOf(bounds.bottom, bounds.right)}`;
    commit({ ...doc, names: { ...(doc.names || {}), [name]: ref } });
    toast.success(`Named “${name}”`);
  };

  // ReflectIQ reads the sheet and adds rows below the data — only once the
  // author approves what it wrote.
  const appendRows = (text) => {
    let row = 0;
    while (row < sheet.rows) {
      let used = false;
      for (let col = 0; col < sheet.cols; col += 1) {
        if (sheet.cells[refOf(row, col)]?.v) {
          used = true;
          break;
        }
      }
      if (!used) break;
      row += 1;
    }
    pasteText(text, row, 0);
  };

  // The sheet bot reads the cells themselves — values and formulas — so its
  // checks are about the maths, not the prose: wrong ranges, totals that do not
  // add up, numbers typed as text, columns with mixed units.
  const proofText = useMemo(() => {
    const lines = [];
    for (let row = 0; row < Math.min(sheet.rows, 60); row += 1) {
      const parts = [];
      for (let col = 0; col < Math.min(sheet.cols, 10); col += 1) {
        const raw = sheet.cells[refOf(row, col)]?.v;
        if (raw === undefined || raw === "") continue;
        parts.push(`${refOf(row, col)} = ${raw}`);
      }
      if (parts.length) lines.push(`Row ${row + 1}: ${parts.join(" | ")}`);
    }
    return lines.join("\n");
  }, [sheet]);

  const proof = useProofread({ mode: "sheet", title: file.title, content: proofText });

  // The formula engine already knows which cells cannot calculate, so those are
  // marked the moment the bot is switched on, before any request is made.
  const formulaIssues = useMemo(
    () =>
      Object.entries(computed.errors || {}).map(([key, message]) => ({
        id: `formula-${key}`,
        type: "formula",
        where: key,
        original: String(sheet.cells[key]?.v ?? ""),
        suggestion: "",
        note: message,
      })),
    [computed.errors, sheet.cells]
  );

  const proofIssues = useMemo(
    () => (proof.enabled ? [...formulaIssues, ...proof.issues] : []),
    [proof.enabled, formulaIssues, proof.issues]
  );

  const flags = useMemo(
    () => new Set(proofIssues.map((issue) => issue.where).filter(Boolean)),
    [proofIssues]
  );

  const fixProof = (issue) => {
    const at = parseRef(issue.where);
    if (!at || !issue.suggestion) return;
    writeCell(at.row, at.col, issue.suggestion);
    proof.dismiss(issue.id);
    toast.success(`Fixed ${issue.where}`);
  };

  const jumpProof = (issue) => {
    const at = parseRef(issue.where);
    if (!at) return;
    setSel({ r: at.row, c: at.col, r2: at.row, c2: at.col });
  };

  useReflectIQStudio({
    studio: "sheet",
    label: "this spreadsheet",
    insertLabel: "Add rows to sheet",
    getContext: () => {
      const lines = [];
      for (let row = 0; row < Math.min(sheet.rows, 24); row += 1) {
        const cells = [];
        for (let col = 0; col < Math.min(sheet.cols, 8); col += 1) {
          cells.push(String(sheet.cells[refOf(row, col)]?.v ?? ""));
        }
        if (cells.some(Boolean)) lines.push(cells.join("\t"));
      }
      return `Spreadsheet "${file.title || "Untitled"}", sheet "${sheet.name}", ${sheet.rows} rows.\n${lines.join("\n")}`;
    },
    onInsert: appendRows,
  });

  const commands = [
    { label: "New from template", icon: LayoutTemplate, run: () => setTemplatesOpen(true) },
    { label: "Add sheet", icon: Plus, run: addSheet },
    { label: "Add 50 rows", run: () => runCommand("addRows") },
    { label: "Insert row above", run: () => runCommand("insertRow", "above") },
    { label: "Insert column right", run: () => runCommand("insertCol", "right") },
    { label: "Sum the selection", icon: Sigma, run: () => runCommand("autoSum", "SUM") },
    { label: "Clear cells", icon: Eraser, run: () => runCommand("clear") },
    { label: "Copy selection", icon: Copy, run: () => runCommand("copy") },
    { label: "Paste", icon: ClipboardPaste, run: () => runCommand("paste") },
    { label: "Define a name for the selection", run: defineName },
  ];

  const menus = [
    {
      label: "File",
      items: [
        { label: "New from template…", icon: LayoutTemplate, onSelect: () => setTemplatesOpen(true) },
        { label: "Add sheet", icon: Plus, onSelect: addSheet },
        { label: "Delete this sheet", icon: Trash2, onSelect: () => deleteSheet(doc.active) },
      ],
    },
    {
      label: "Insert",
      items: [
        { label: "Row above", onSelect: () => runCommand("insertRow", "above") },
        { label: "Row below", onSelect: () => runCommand("insertRow", "below") },
        { label: "Column left", onSelect: () => runCommand("insertCol", "left") },
        { label: "Column right", onSelect: () => runCommand("insertCol", "right") },
        { separator: true },
        { label: "50 more rows", onSelect: () => runCommand("addRows") },
      ],
    },
    {
      label: "Format",
      items: [
        { label: "Bold", icon: Bold, hint: "Ctrl+B", onSelect: () => runCommand("toggle", "b") },
        { label: "Italic", icon: Italic, onSelect: () => runCommand("toggle", "i") },
        { label: "Underline", icon: Underline, onSelect: () => runCommand("toggle", "u") },
        { separator: true },
        { label: "Align left", icon: AlignLeft, onSelect: () => runCommand("style", { key: "align", value: "left" }) },
        { label: "Align centre", icon: AlignCenter, onSelect: () => runCommand("style", { key: "align", value: "center" }) },
        { label: "Align right", icon: AlignRight, onSelect: () => runCommand("style", { key: "align", value: "right" }) },
        { separator: true },
        { label: "Clear formatting", icon: Eraser, onSelect: () => runCommand("clearStyle") },
      ],
    },
    {
      label: "Data",
      items: [
        { label: "Sum", icon: Sigma, onSelect: () => runCommand("autoSum", "SUM") },
        { label: "Average", onSelect: () => runCommand("autoSum", "AVERAGE") },
        { label: "Count", onSelect: () => runCommand("autoSum", "COUNT") },
        { separator: true },
        { label: "Clear cells", icon: Eraser, onSelect: () => runCommand("clear") },
        { label: "Copy", icon: Copy, onSelect: () => runCommand("copy") },
        { label: "Paste", icon: ClipboardPaste, onSelect: () => runCommand("paste") },
        { separator: true },
        { label: "Define name for selection…", onSelect: defineName },
      ],
    },
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-soft">
      <EditorMenuBar
        menus={menus}
        onSearch={() => setPalette(true)}
        actions={
          <ProofreadButton
            enabled={proof.enabled}
            onToggle={proof.toggle}
            count={proofIssues.length}
            checking={proof.checking}
            onOpen={() => setProofOpen(true)}
          />
        }
      />

      <ProofPanel
        open={proofOpen}
        onClose={() => setProofOpen(false)}
        mode="sheet"
        issues={proofIssues}
        checking={proof.checking}
        error={proof.error}
        onFix={fixProof}
        onIgnore={(issue) => proof.dismiss(issue.id)}
        onJump={jumpProof}
      />

      <CommandPalette
        open={palette}
        onOpenChange={setPalette}
        commands={commands}
        templates={SHEET_TEMPLATES}
        onPickTemplate={applyTemplate}
        placeholder="Search sheet commands, templates and files…"
      />

      <EditorTemplates
        open={templatesOpen}
        onOpenChange={setTemplatesOpen}
        templates={SHEET_TEMPLATES}
        onPick={applyTemplate}
        title="Start from a template"
        description="Pick a sheet and it replaces the current one — your file is saved straight away."
        blankLabel="Blank spreadsheet"
      />

      <SheetRibbon onCommand={runCommand} style={activeStyle} format={activeStyle.format} />

      <SheetFormulaBar
        cellRef={cellKey}
        value={barValue}
        onChange={(value) => {
          setBarValue(value);
          writeCell(sel.r2, sel.c2, value);
        }}
        onCommit={() => {
          const row = Math.min(sheet.rows - 1, sel.r2 + 1);
          setSel({ r: row, c: sel.c2, r2: row, c2: sel.c2 });
        }}
        onCancel={() => setBarValue(String(sheet.cells[cellKey]?.v ?? ""))}
      />

      <SheetGrid
        sheet={sheet}
        computed={computed}
        sel={sel}
        onSelect={select}
        editing={editing}
        flags={flags}
        onStartEdit={startEdit}
        onEditValue={(value) => setEditing((current) => (current ? { ...current, value } : current))}
        onCommitEdit={commitEdit}
        onCancelEdit={() => setEditing(null)}
        onClear={clearSelection}
        onCopy={(event) => {
          event.clipboardData.setData("text/plain", tsvOf());
          event.preventDefault();
        }}
        onPaste={(event) => {
          const text = event.clipboardData.getData("text/plain");
          if (!text) return;
          event.preventDefault();
          pasteText(text, sel.r2, sel.c2);
        }}
      />

      <SheetTabs
        sheets={doc.sheets}
        active={doc.active}
        onSelect={(index) => setDoc((current) => ({ ...current, active: index }))}
        onAdd={addSheet}
        onRename={renameSheet}
        onDelete={deleteSheet}
      />

      <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-1.5 text-[11px] text-ink-muted">
        <span className="truncate">
          {stats.count
            ? `Sum ${stats.sum.toLocaleString("en-US", { maximumFractionDigits: 2 })} · Average ${stats.average.toLocaleString("en-US", { maximumFractionDigits: 2 })} · Count ${stats.count}`
            : `${sheet.rows} rows · ${sheet.cols} columns`}
        </span>
        <span className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={() => runCommand("addRows")}
            className="font-semibold text-brand-violet hover:underline"
          >
            Add 50 rows
          </button>
          <span className={cn(status === "error" && "text-destructive")}>
            {status === "saving" ? "Saving…" : status === "error" ? "Couldn't save" : "Saved"}
          </span>
        </span>
      </div>

      <ReflectIQButton variant="floating" />
    </div>
  );
}