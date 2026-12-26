import { useRef, useState } from "react";
import { toast } from "sonner";
import { cellSel } from "./useWorkbook";
import { checkAt, checkProblem, readTable, writeTable } from "@/lib/sheet/data";
import { calculate } from "@/lib/sheet/engine";
import { editText, fillArea, hasValue, mergeAt, moveBlock, pasteBlock, readBlock, regionAround, setCells, typed, usedArea, widen, withSheet } from "@/lib/sheet/model";
import { readPicture } from "@/lib/sheet/objects";
import { inside, refOf, refText } from "@/lib/sheet/refs";
import { canPoint, finishFormula } from "@/lib/sheet/typing";

const escape = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Selecting, typing, the clipboard and the keyboard: the parts of the editor
// that answer to hands rather than to buttons.
export default function useSheetInput({ wb, act, onTyped, grid, setChosen, setPanel, setDialog, paint, setPaint, onSearch, onSave, onChoices }) {
  const { doc, sheet, calc, index, sel, area, commit, select } = wb;
  const [edit, setEdit] = useState(null);
  const [clip, setClip] = useState(null);
  const base = useRef([]);
  const { run, allowed } = act;

  /* ---------- selecting ---------- */

  const onArea = (from, to, mode) => {
    const next = widen(sheet, { r1: Math.min(from.r, to.r), c1: Math.min(from.c, to.c), r2: Math.max(from.r, to.r), c2: Math.max(from.c, to.c) });
    if (mode === "new") base.current = [];
    if (mode === "add") base.current = sel.areas;
    if (mode === "extend") base.current = sel.areas.slice(0, -1);
    const at = mergeAt(sheet, from.r, from.c);
    const start = mode === "extend" ? { r: sel.r, c: sel.c } : { r: at?.r1 ?? from.r, c: at?.c1 ?? from.c };
    select({ ...start, areas: [...base.current, next] });
    // The format painter puts its look on whatever is selected next.
    if (paint && mode !== "drag") {
      const block = { area: paint.block.area, rows: readBlock(doc.sheets[paint.block.sheet], paint.block.area) };
      setPaint(null);
      if (allowed([next])) commit((now) => withSheet(now, index, (item) => pasteBlock(item, block, next, { mode: "formats" }).sheet));
    }
  };
  const hidden = (r, c) => Boolean(sheet.hiddenRows?.[r] || sheet.filtered?.[r] || sheet.hiddenCols?.[c]);
  // One step from a cell, over hidden lines and merged cells.
  const stepFrom = (r, c, dr, dc) => {
    const at = mergeAt(sheet, r, c);
    let [nr, nc] = [at ? (dr > 0 ? at.r2 : at.r1) : r, at ? (dc > 0 ? at.c2 : at.c1) : c];
    do { nr += dr; nc += dc; } while (nr >= 0 && nc >= 0 && nr < sheet.rows && nc < sheet.cols && hidden(nr, nc));
    if (nr < 0 || nc < 0 || nr >= sheet.rows || nc >= sheet.cols) return { r, c };
    const into = mergeAt(sheet, nr, nc);
    return into ? { r: into.r1, c: into.c1 } : { r: nr, c: nc };
  };
  // Ctrl+arrow: to the end of the filled run, or on to the next filled cell.
  const leap = (r, c, dr, dc) => {
    const full = (y, x) => calc.read(index, y, x) !== null;
    const ok = (y, x) => y >= 0 && x >= 0 && y < sheet.rows && x < sheet.cols;
    let [y, x] = [r + dr, c + dc];
    if (!ok(y, x)) return { r, c };
    if (full(r, c) && full(y, x)) { while (ok(y + dr, x + dc) && full(y + dr, x + dc)) { y += dr; x += dc; } return { r: y, c: x }; }
    while (ok(y, x) && !full(y, x)) { y += dr; x += dc; }
    return ok(y, x) ? { r: y, c: x } : { r: Math.max(0, Math.min(sheet.rows - 1, y)), c: Math.max(0, Math.min(sheet.cols - 1, x)) };
  };
  const goTo = (r, c) => { const at = mergeAt(sheet, r, c); select(cellSel(at?.r1 ?? r, at?.c1 ?? c)); };
  const move = (dr, dc, { extend, far } = {}) => {
    if (!extend) { const to = (far ? leap : stepFrom)(sel.r, sel.c, dr, dc); goTo(to.r, to.c); return; }
    const end = { r: area.r1 === sel.r ? area.r2 : area.r1, c: area.c1 === sel.c ? area.c2 : area.c1 };
    const at = mergeAt(sheet, sel.r, sel.c);
    if (at && area.r1 === at.r1 && area.r2 === at.r2) end.r = dr < 0 ? at.r1 : at.r2;
    if (at && area.c1 === at.c1 && area.c2 === at.c2) end.c = dc < 0 ? at.c1 : at.c2;
    const to = far ? leap(end.r, end.c, dr, dc) : { r: Math.max(0, Math.min(sheet.rows - 1, end.r + dr)), c: Math.max(0, Math.min(sheet.cols - 1, end.c + dc)) };
    onArea({ r: sel.r, c: sel.c }, to, "extend");
  };
  // Enter and Tab walk around inside a selection instead of leaving it.
  const advance = (dr, dc) => {
    const at = mergeAt(sheet, sel.r, sel.c);
    const one = area.r1 === area.r2 && area.c1 === area.c2;
    if (one || (at && at.r1 === area.r1 && at.r2 === area.r2 && at.c1 === area.c1 && at.c2 === area.c2)) { const to = stepFrom(sel.r, sel.c, dr, dc); goTo(to.r, to.c); return; }
    let { r, c } = sel;
    const total = (area.r2 - area.r1 + 1) * (area.c2 - area.c1 + 1);
    for (let i = 0; i < total; i += 1) {
      if (dr) { r += dr; if (r > area.r2) { r = area.r1; c = c >= area.c2 ? area.c1 : c + 1; } if (r < area.r1) { r = area.r2; c = c <= area.c1 ? area.c2 : c - 1; } }
      else { c += dc; if (c > area.c2) { c = area.c1; r = r >= area.r2 ? area.r1 : r + 1; } if (c < area.c1) { c = area.c2; r = r <= area.r1 ? area.r2 : r - 1; } }
      const into = mergeAt(sheet, r, c);
      if (!hidden(r, c) && (!into || (into.r1 === r && into.c1 === c))) break;
    }
    select({ ...sel, r, c });
  };

  /* ---------- typing ---------- */

  const startEdit = (r = sel.r, c = sel.c, text, from = "cell") => {
    const at = mergeAt(sheet, r, c);
    const [row, col] = [at?.r1 ?? r, at?.c1 ?? c];
    if (!allowed([{ r1: row, c1: col, r2: row, c2: col }])) return;
    const shown = text ?? editText(sheet.cells[refOf(row, col)], doc.region);
    if (row !== sel.r || col !== sel.c) select(cellSel(row, col));
    setChosen(null);
    setEdit({ r: row, c: col, sheet: index, text: shown, caret: shown.length, from, quick: text !== undefined, pointed: null });
  };
  const onEdit = (text, caret, from, moved) => setEdit((now) => (now ? { ...now, text, caret, from, pointed: moved && text === now.text && caret === now.caret ? now.pointed : null, quick: now.quick && !(moved && caret !== text.length) } : now));
  const stopEdit = () => { const back = edit; setEdit(null); if (back && back.sheet !== index) wb.open(back.sheet, cellSel(back.r, back.c)); grid.current?.focus(); };

  // Puts what was typed into its cell. Returns false when it isn't allowed there.
  const finishEdit = (dr = 0, dc = 0, everywhere = false) => {
    if (!edit) return true;
    const { r, c, sheet: home } = edit;
    const target = doc.sheets[home];
    const before = editText(target.cells[refOf(r, c)], doc.region);
    const text = finishFormula(edit.text);
    const leave = () => {
      setEdit(null);
      if (home !== index) wb.open(home, cellSel(r, c));
      if ((dr || dc) && home === index) advance(dr, dc);
      if (dr || dc || everywhere) grid.current?.focus();
    };
    if (text === before && !everywhere) { leave(); return true; }
    const spots = everywhere ? sel.areas.flatMap((item) => Array.from({ length: item.r2 - item.r1 + 1 }, (_, i) => Array.from({ length: item.c2 - item.c1 + 1 }, (__, j) => [item.r1 + i, item.c1 + j])).flat()) : [[r, c]];
    const write = (now) => withSheet(now, home, (item) => {
      const first = setCells(item, [[r, c, (cell) => typed(cell, text, doc.region)]]);
      return everywhere ? spots.reduce((done, [y, x]) => (y === r && x === c ? done : pasteBlock(done, { area: { r1: r, c1: c, r2: r, c2: c }, rows: [[first.cells[refOf(r, c)] || null]] }, { r1: y, c1: x, r2: y, c2: x }, { mode: "formulas" }).sheet), first) : first;
    });
    const check = text ? checkAt(target, r, c) : null;
    if (check) {
      const next = calculate(write(doc));
      const problem = checkProblem(next, home, check, next.read(home, r, c), r, c);
      if (problem && !check.warn) { toast.error(problem); return false; }
      if (problem) toast(problem);
    }
    commit(write);
    if (!everywhere) onTyped?.({ r, c, value: write(doc).sheets[home].cells[refOf(r, c)] || { v: undefined } });
    leave();
    return true;
  };

  // A click while a formula is open drops that cell's address into it.
  const onPoint = (where, again) => setEdit((now) => {
    if (!now) return now;
    const from = now.pointed && again ? now.pointed : { start: now.caret, end: now.caret };
    const full = where.r2 - where.r1 >= sheet.rows - 1 ? "cols" : where.c2 - where.c1 >= sheet.cols - 1 ? "rows" : where.r1 === where.r2 && where.c1 === where.c2 ? "cell" : "area";
    const point = (r, c) => ({ r, c, ar: false, ac: false });
    const word = refText({ kind: full, sheet: now.sheet === index ? null : sheet.name, a: point(where.r1, where.c1), b: point(where.r2, where.c2) });
    const text = now.text.slice(0, from.start) + word + now.text.slice(from.end);
    return { ...now, text, caret: from.start + word.length, pointed: { start: from.start, end: from.start + word.length, area: where } };
  });

  const onEditKey = (event) => {
    const { key, shiftKey, altKey } = event;
    const mod = event.ctrlKey || event.metaKey;
    if (key === "Enter" && altKey) { event.preventDefault(); onEdit(`${edit.text.slice(0, edit.caret)}\n${edit.text.slice(edit.caret)}`, edit.caret + 1, edit.from); return; }
    if (key === "Enter") { event.preventDefault(); finishEdit(mod ? 0 : shiftKey ? -1 : 1, 0, mod); return; }
    if (key === "Tab") { event.preventDefault(); finishEdit(0, shiftKey ? -1 : 1); return; }
    if (key === "Escape") { event.preventDefault(); stopEdit(); return; }
    const by = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, sheet.rtl ? 1 : -1], ArrowRight: [0, sheet.rtl ? -1 : 1] }[key];
    if (!by || mod || edit.from !== "cell") return;
    // Arrows pick cells while a formula waits for one, and otherwise finish a
    // quick entry. After F2 or a click inside the text they move the caret.
    if (edit.quick && (edit.pointed || canPoint(edit.text, edit.caret))) {
      event.preventDefault();
      const last = edit.pointed?.area || { r1: edit.r, c1: edit.c, r2: edit.r, c2: edit.c };
      const to = stepFrom(by[0] > 0 ? last.r2 : last.r1, by[1] > 0 ? last.c2 : last.c1, by[0], by[1]);
      onPoint(shiftKey && edit.pointed ? { r1: Math.min(last.r1, to.r), c1: Math.min(last.c1, to.c), r2: Math.max(last.r2, to.r), c2: Math.max(last.c2, to.c) } : { r1: to.r, c1: to.c, r2: to.r, c2: to.c }, true);
      return;
    }
    if (edit.quick && edit.text[0] !== "=") { event.preventDefault(); finishEdit(by[0], by[1]); }
  };

  /* ---------- the clipboard ---------- */

  const grab = (cut) => {
    const used = usedArea(sheet) || { r2: 0, c2: 0 };
    const extent = calc.extent(index);
    const from = { ...area, r2: Math.min(area.r2, Math.max(area.r1, used.r2, extent.rows - 1)), c2: Math.min(area.c2, Math.max(area.c1, used.c2, extent.cols - 1)) };
    // Rows a filter hides are left out of a copy, as people expect.
    const rows = [];
    for (let r = from.r1; r <= from.r2; r += 1) if (cut || !sheet.filtered?.[r]) rows.push(r);
    const cols = Array.from({ length: from.c2 - from.c1 + 1 }, (_, i) => from.c1 + i);
    const text = writeTable(rows.map((r) => cols.map((c) => calc.text(index, r, c))), "\t");
    const html = `<table>${rows.map((r) => `<tr>${cols.map((c) => { const { b, i, bg, color } = sheet.cells[refOf(r, c)]?.s || {}; return `<td style="${b ? "font-weight:bold;" : ""}${i ? "font-style:italic;" : ""}${bg ? `background:${bg};` : ""}${color ? `color:${color};` : ""}">${escape(calc.text(index, r, c)).replace(/\n/g, "<br>")}</td>`; }).join("")}</tr>`).join("")}</table>`;
    const block = readBlock(sheet, from).filter((_, i) => rows.includes(from.r1 + i));
    const answer = (value) => (value !== null && typeof value === "object" ? value.code : value);
    setClip({ text: text.replace(/\r\n/g, "\n"), sheet: index, id: sheet.id, area: from, cut, block: { area: from, rows: block, merges: rows.length === from.r2 - from.r1 + 1 ? sheet.merges.filter((item) => inside(from, item.r1, item.c1) && inside(from, item.r2, item.c2)) : [] }, values: rows.map((r) => cols.map((c) => answer(calc.read(index, r, c)))) });
    return { text, html };
  };
  const pasteOwn = (mode = "all") => {
    const from = doc.sheets.findIndex((item) => item.id === clip.id);
    if (clip.cut && mode === "all") {
      if (from < 0) return;
      const { area: a } = clip;
      const box = { r1: sel.r, c1: sel.c, r2: sel.r + a.r2 - a.r1, c2: sel.c + a.c2 - a.c1 };
      if (!allowed([box])) return;
      if (doc.sheets[from].locked || doc.sheets[from].pivot) { toast("Those cells are protected, so they can't be moved."); return; }
      commit((now) => moveBlock(now, from, a, index, sel.r, sel.c), { sel: { r: sel.r, c: sel.c, areas: [box] } });
      setClip(null);
      return;
    }
    const turn = mode === "turned";
    const [h, w] = [clip.block.rows.length, clip.block.rows[0].length];
    const target = { ...area, r2: Math.max(area.r2, area.r1 + (turn ? w : h) - 1), c2: Math.max(area.c2, area.c1 + (turn ? h : w) - 1) };
    if (!allowed([target])) return;
    const how = { mode: turn ? "all" : mode, turn, values: clip.values };
    const { area: done } = pasteBlock(sheet, clip.block, area, how);
    commit((now) => withSheet(now, index, (item) => pasteBlock(item, clip.block, area, how).sheet), { sel: { r: area.r1, c: area.c1, areas: [done] } });
  };
  const pasteText = (text, at = sel) => {
    const rows = readTable(text, "\t");
    const box = { r1: at.r, c1: at.c, r2: at.r + rows.length - 1, c2: at.c + Math.max(...rows.map((row) => row.length)) - 1 };
    if (!allowed([box])) return;
    commit((now) => withSheet(now, index, (item) => setCells(item, rows.flatMap((row, i) => row.map((value, j) => [at.r + i, at.c + j, (cell) => typed(cell, value, doc.region)])))), { sel: { r: box.r1, c: box.c1, areas: [box] } });
  };
  const same = (text) => clip && text.replace(/\r\n/g, "\n") === clip.text;
  const onCopy = (event) => { event.preventDefault(); const { text, html } = grab(false); event.clipboardData.setData("text/plain", text); event.clipboardData.setData("text/html", html); };
  const onCut = (event) => { event.preventDefault(); if (!allowed()) return; const { text, html } = grab(true); event.clipboardData.setData("text/plain", text); event.clipboardData.setData("text/html", html); };
  const addPicture = async (file) => { try { run("picture", await readPicture(file)); } catch { toast.error("That picture couldn't be read. Try a PNG or JPEG."); } };
  const onPaste = (event) => {
    const image = [...event.clipboardData.files].find((file) => file.type.startsWith("image/"));
    const text = event.clipboardData.getData("text/plain");
    event.preventDefault();
    if (same(text)) pasteOwn(); else if (text) pasteText(text); else if (image) addPicture(image);
  };
  const copyButton = async (cut) => { if (cut && !allowed()) return; const { text } = grab(cut); try { await navigator.clipboard.writeText(text); } catch { /* the copy still pastes inside this file */ } };
  const pasteButton = async (mode) => {
    let text = null;
    try { text = await navigator.clipboard.readText(); } catch { /* the browser keeps the clipboard to itself */ }
    if (clip && (text === null || same(text))) { pasteOwn(mode); return; }
    if (text) pasteText(text); else toast(text === null ? "Your browser keeps the clipboard private. Press Ctrl+V to paste." : "There is nothing to paste.");
  };

  const onFill = (target, copyOnly) => {
    let to = target;
    if (target === "down") {
      // A double click on the handle fills as far as the column beside it goes.
      const side = area.c1 > 0 && hasValue(sheet.cells[refOf(area.r2 + 1, area.c1 - 1)]) ? area.c1 - 1 : area.c2 + 1;
      let r = area.r2;
      while (r + 1 < sheet.rows && calc.read(index, r + 1, side) !== null) r += 1;
      if (r === area.r2) return;
      to = { ...area, r2: r };
    }
    if (allowed([to])) commit((now) => withSheet(now, index, (item) => fillArea(item, area, to, doc.region, copyOnly)), { sel: { r: area.r1, c: area.c1, areas: [to] } });
  };

  /* ---------- keys ---------- */

  const onKey = (event) => {
    const { key, shiftKey, altKey } = event;
    const mod = event.ctrlKey || event.metaKey;
    const low = key.toLowerCase();
    const by = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, sheet.rtl ? 1 : -1], ArrowRight: [0, sheet.rtl ? -1 : 1] }[key];
    const does = (work) => { event.preventDefault(); work(); };
    if (altKey && key === "ArrowDown") { does(() => { if (checkAt(sheet, sel.r, sel.c)?.type === "list") onChoices(sel.r, sel.c); }); return; }
    if (altKey && key === "=") { does(() => run("autoSum", "SUM")); return; }
    if (by) { does(() => move(by[0], by[1], { extend: shiftKey, far: mod })); return; }
    if (mod && shiftKey) {
      const code = { "!": "number", 1: "number", $: "currency", 4: "currency", "%": "percent", 5: "percent", "#": "date", 3: "date" }[key];
      if (code) { does(() => run("format", code)); return; }
      const more = { z: () => run("redo"), l: () => run("filter"), v: null, ":": () => run("stamp", "time"), ";": () => run("stamp", "time"), "+": () => run("insert", { axis: area.c2 - area.c1 === sheet.cols - 1 ? "row" : "col" }), "=": () => run("insert", { axis: area.c2 - area.c1 === sheet.cols - 1 ? "row" : "col" }), end: () => { const { rows, cols } = calc.extent(index); onArea(sel, { r: Math.max(0, rows - 1), c: Math.max(0, cols - 1) }, "extend"); }, home: () => onArea(sel, { r: 0, c: 0 }, "extend") }[low];
      if (more) does(more);
      return;
    }
    if (mod) {
      const work = {
        z: () => run("undo"), y: () => run("redo"), b: () => run("toggle", "b"), i: () => run("toggle", "i"), u: () => run("toggle", "u"), d: () => run("fill", "down"), r: () => run("fill", "right"), f: () => setPanel("find"), h: () => setPanel("find"), p: () => run("panel", "print"), s: onSave, k: onSearch, 1: () => setDialog("format"), ";": () => run("stamp", "date"), "`": () => run("formulas"),
        a: () => { const near = regionAround(sheet, sel.r, sel.c); const already = area.r1 <= near.r1 && area.r2 >= near.r2 && area.c1 <= near.c1 && area.c2 >= near.c2; onArea({ r: already ? 0 : near.r1, c: already ? 0 : near.c1 }, already ? { r: sheet.rows - 1, c: sheet.cols - 1 } : { r: near.r2, c: near.c2 }, "new"); },
        home: () => goTo(0, 0), end: () => { const { rows, cols } = calc.extent(index); goTo(Math.max(0, rows - 1), Math.max(0, cols - 1)); }, " ": () => onArea({ r: 0, c: area.c1 }, { r: sheet.rows - 1, c: area.c2 }, "new"), "-": () => run("remove", area.c2 - area.c1 === sheet.cols - 1 ? "row" : "col"),
        pageup: () => goSheet(-1), pagedown: () => goSheet(1),
      }[low];
      if (work) does(work);
      return;
    }
    if (key === "Tab") { does(() => advance(0, shiftKey ? -1 : 1)); return; }
    if (key === "Enter") { does(() => advance(shiftKey ? -1 : 1, 0)); return; }
    if (key === "F9") { does(() => run("calculate")); return; }
    if (key === "F2") { does(() => (shiftKey ? setDialog("note") : startEdit())); return; }
    if (key === "Home") { does(() => (shiftKey ? onArea(sel, { r: sel.r, c: 0 }, "extend") : goTo(sel.r, 0))); return; }
    if (key === "PageDown" || key === "PageUp") { does(() => { const to = Math.max(0, Math.min(sheet.rows - 1, sel.r + (key === "PageDown" ? 1 : -1) * (grid.current?.page || 20))); if (shiftKey) onArea(sel, { r: to, c: area.c2 }, "extend"); else goTo(to, sel.c); }); return; }
    if (key === "Delete" || key === "Backspace") { does(() => run("clear")); return; }
    if (key === "Escape") { setClip(null); setPaint(null); return; }
    if (key === " " && shiftKey) { does(() => onArea({ r: area.r1, c: 0 }, { r: area.r2, c: sheet.cols - 1 }, "new")); return; }
    if (key === " " && checkAt(sheet, sel.r, sel.c)?.type === "checkbox") { does(() => run("toggleBox", sel)); return; }
    if (key.length === 1 && !altKey) does(() => startEdit(sel.r, sel.c, key));
  };
  const goSheet = (by) => { let at = index + by; while (doc.sheets[at]?.hidden) at += by; if (doc.sheets[at]) wb.open(at); };

  return { edit, setEdit, clip, setClip, startEdit, onEdit, onEditKey, finishEdit, stopEdit, onPoint, onArea, onKey, onCopy, onCut, onPaste, onFill, copyButton, pasteButton, pasteText, addPicture, goTo };
}
