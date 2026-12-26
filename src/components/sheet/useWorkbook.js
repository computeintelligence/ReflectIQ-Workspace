import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { pivotCells } from "@/lib/sheet/data";
import { calculate } from "@/lib/sheet/engine";
import { normalizeSheetDoc } from "@/lib/sheet/model";
import { applyDiff } from "@/lib/sheet/sync";

export const cellSel = (r, c) => ({ r, c, areas: [{ r1: r, c1: c, r2: r, c2: c }] });

// Kept as they are now when a change is undone.
const STAY = ["share", "collabKey", "chat", "versions", "macros"];
const stay = (doc, now) => ({ ...doc, ...Object.fromEntries(STAY.map((key) => [key, now[key]])) });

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
  // Strict co-editing keeps changes here until they are sent.
  const holding = useRef(false);
  const places = useRef({});

  const set = useCallback((next) => { now.current = next; setState(next); }, []);

  const flush = useCallback(async (force) => {
    clearTimeout(timer.current);
    if (busy.current || !pending.current || (holding.current && !force)) return;
    busy.current = true;
    let failed = false;
    while (pending.current && !failed && (force || !holding.current)) {
      // Someone else's change may have arrived since, so the newest state is saved.
      const doc = now.current.doc;
      pending.current = null;
      setStatus("saving");
      try { await send.current?.({ snapshot: doc }); } catch { pending.current ||= doc; failed = true; }
    }
    busy.current = false;
    setStatus(failed ? "error" : pending.current ? "held" : "saved");
  }, []);
  const retry = useCallback(() => flush(true), [flush]);
  const save = useCallback((doc) => {
    pending.current = doc;
    clearTimeout(timer.current);
    if (holding.current) { setStatus("held"); return; }
    setStatus("saving");
    timer.current = setTimeout(() => flush(), 800);
  }, [flush]);

  // Nothing typed is lost when the page is left within that second.
  useEffect(() => {
    const warn = (event) => { if (pending.current || busy.current) { flush(true); event.preventDefault(); } };
    window.addEventListener("beforeunload", warn);
    return () => { window.removeEventListener("beforeunload", warn); flush(true); };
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
    const back = { ...next, doc: stay(next.doc, to.current[to.current.length - 1].doc) };
    set(back);
    save(back.doc);
  }, [save, set]);
  const undo = useCallback(() => step(past, future), [step]);
  const redo = useCallback(() => step(future, past), [step]);

  // Chat, versions and sharing: saved, but not something Undo takes back.
  const quiet = useCallback((change) => { const doc = change(now.current.doc); set({ ...now.current, doc }); save(doc); }, [save, set]);
  // Someone else's change goes into this workbook and into its history, so Undo
  // here never takes back their work.
  const receive = useCallback((patch) => {
    const into = (state) => ({ ...state, doc: applyDiff(state.doc, patch) });
    past.current = past.current.map(into);
    future.current = future.current.map(into);
    set({ ...now.current, doc: withPivots(applyDiff(now.current.doc, patch)) });
  }, [set]);

  const select = useCallback((sel) => set({ ...now.current, sel: typeof sel === "function" ? sel(now.current.sel) : sel }), [set]);
  const open = useCallback((index, sel) => {
    const { doc, sel: old } = now.current;
    places.current[doc.sheets[doc.active].id] = old;
    set({ doc: { ...doc, active: index }, sel: sel || places.current[doc.sheets[index].id] || cellSel(0, 0) });
  }, [set]);

  const { doc, sel } = state;
  const answers = useRef(null);
  const [asked, setAsked] = useState(0);
  const answered = useRef(0);
  const calc = useMemo(() => {
    const parts = { sheets: doc.sheets, names: doc.names, region: doc.region, active: doc.active };
    if (doc.manual && answers.current && answered.current === asked) return calculate(parts, answers.current);
    answered.current = asked;
    answers.current = calculate(parts);
    return answers.current;
  }, [doc.sheets, doc.names, doc.region, doc.active, doc.manual, asked]);
  const recalc = useCallback(() => setAsked((count) => count + 1), []);
  return { doc, sel, now, index: doc.active, sheet: doc.sheets[doc.active], area: sel.areas[sel.areas.length - 1], calc, commit, quiet, receive, recalc, select, open, undo, redo, canUndo: steps[0] > 0, canRedo: steps[1] > 0, status, retry, holding };
}
