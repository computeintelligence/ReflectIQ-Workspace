import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { pivotCells } from "@/lib/sheet/data";
import { calculate } from "@/lib/sheet/engine";
import { normalizeSheetDoc } from "@/lib/sheet/model";

export const cellSel = (r, c) => ({ r, c, areas: [{ r1: r, c1: c, r2: r, c2: c }] });

// Summary sheets are worked out again whenever anything they read changes.
function withPivots(doc) {
  if (!doc.sheets.some((sheet) => sheet.pivot)) return doc;
  const calc = calculate(doc);
  return {
    ...doc,
    sheets: doc.sheets.map((sheet) => {
      if (!sheet.pivot) return sheet;
      try {
        const { cells, rows, cols } = pivotCells(calc, sheet.pivot);
        return { ...sheet, cells, rows: Math.max(sheet.rows, rows + 5), cols: Math.max(sheet.cols, cols + 2) };
      } catch {
        return { ...sheet, cells: { A1: { v: "The cells this summary reads are gone. Choose a new range." } } };
      }
    }),
  };
}

// The open workbook: its cells, what is selected, undo and redo, and saving.
export default function useWorkbook({ file, onSnapshot }) {
  const [state, setState] = useState(() => ({ doc: normalizeSheetDoc(file.snapshot), sel: cellSel(0, 0) }));
  const [status, setStatus] = useState("saved");
  const [steps, setSteps] = useState([0, 0]);
  const now = useRef(state);
  const past = useRef([]);
  const future = useRef([]);
  const last = useRef({ key: null, at: 0 });
  const send = useRef(onSnapshot);
  send.current = onSnapshot;
  const pending = useRef(null);
  const busy = useRef(false);
  const timer = useRef(null);
  const places = useRef({});

  const set = useCallback((next) => { now.current = next; setState(next); }, []);

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    if (busy.current || !pending.current) return;
    busy.current = true;
    let failed = false;
    while (pending.current && !failed) {
      const doc = pending.current;
      pending.current = null;
      setStatus("saving");
      try { await send.current?.({ snapshot: doc }); } catch { pending.current ||= doc; failed = true; }
    }
    busy.current = false;
    setStatus(failed ? "error" : "saved");
  }, []);
  const save = useCallback((doc) => {
    pending.current = doc;
    setStatus("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 800);
  }, [flush]);

  // Nothing typed is lost when the page is left within that second.
  useEffect(() => {
    const warn = (event) => { if (pending.current || busy.current) { flush(); event.preventDefault(); } };
    window.addEventListener("beforeunload", warn);
    return () => { window.removeEventListener("beforeunload", warn); flush(); };
  }, [flush]);

  // Changes made with the same key within a moment undo together.
  const commit = useCallback((change, { sel, key } = {}) => {
    const before = now.current;
    const made = typeof change === "function" ? change(before.doc) : change;
    if (!made || made === before.doc) { if (sel) set({ ...before, sel }); return; }
    const doc = withPivots(made);
    const joined = key && last.current.key === key && Date.now() - last.current.at < 1500;
    last.current = { key: key || null, at: Date.now() };
    if (!joined) { past.current.push(before); if (past.current.length > 200) past.current.shift(); }
    future.current = [];
    setSteps([past.current.length, 0]);
    set({ doc, sel: sel || before.sel });
    save(doc);
  }, [save, set]);

  const step = useCallback((from, to) => {
    const next = from.current.pop();
    if (!next) return;
    to.current.push(now.current);
    last.current = { key: null, at: 0 };
    setSteps([past.current.length, future.current.length]);
    set(next);
    save(next.doc);
  }, [save, set]);
  const undo = useCallback(() => step(past, future), [step]);
  const redo = useCallback(() => step(future, past), [step]);

  const select = useCallback((sel) => set({ ...now.current, sel: typeof sel === "function" ? sel(now.current.sel) : sel }), [set]);
  const open = useCallback((index, sel) => {
    const { doc, sel: old } = now.current;
    places.current[doc.sheets[doc.active].id] = old;
    set({ doc: { ...doc, active: index }, sel: sel || places.current[doc.sheets[index].id] || cellSel(0, 0) });
  }, [set]);

  const { doc, sel } = state;
  const calc = useMemo(() => calculate({ sheets: doc.sheets, names: doc.names, region: doc.region, active: doc.active }), [doc.sheets, doc.names, doc.region, doc.active]);
  return { doc, sel, now, index: doc.active, sheet: doc.sheets[doc.active], area: sel.areas[sel.areas.length - 1], calc, commit, select, open, undo, redo, canUndo: steps[0] > 0, canRedo: steps[1] > 0, status, retry: flush };
}
