import { toast } from "sonner";
import { cellSel } from "./useWorkbook";
import useSheetTools from "./useSheetTools";
import { applyFilter, checkAt, hasHeader, pivotCells, removeDuplicates, sortArea, splitText, withoutTotals } from "@/lib/sheet/data";
import { changeDecimals, nowSerial } from "@/lib/sheet/format";
import { fitColumn } from "@/lib/sheet/geometry";
import {
  applyStyle, blankSheet, changeLines, clearArea, copySheet, fillArea, freeName, hasValue, merge, mergeAt, moveSheet, nameTarget, newId, nextSheetName, regionAround, removeSheet, renameSheet, roomFor, setBorders, setCells, sheetNameError, unmerge, usedArea, withSheet,
} from "@/lib/sheet/model";
import { newObject, smartArtData } from "@/lib/sheet/objects";
import { inside, overlaps, refOf } from "@/lib/sheet/refs";
import { cellStyles, mix, themeOf } from "@/lib/sheet/themes";

const TABLE_LOOKS = { blue: ["#2f5fb8", "#eef3fc"], green: ["#15803d", "#effaf2"], violet: ["#6d28d9", "#f5f1fe"], amber: ["#b45309", "#fef8ec"], grey: ["#374151", "#f4f5f7"] };
const PLAIN = ["b", "i", "u", "st", "color", "bg", "size", "font", "align", "va", "wrap", "indent", "rot", "format", "bt", "bb", "bl", "br", "pos"];

// Everything the ribbon, the menus, the keyboard and the command search can do.
// One place, so a command behaves the same however it is reached.
export default function useSheetActions({ wb, me, view, setView, chosen, picked, setPicked, setPanel, setDialog, grid, setPaint, opened }) {
  const { doc, sheet, calc, index, sel, area, commit } = wb;
  const setChosen = (id) => setPicked(id ? [id] : []);

  // Says why something can't be changed, or nothing when it can.
  const fixed = () => { if (doc.locked) toast("The workbook's structure is protected. Turn that off in the Protection tab first."); return Boolean(doc.locked); };
  const blocked = (areas = sel.areas) => {
    if (sheet.pivot) return "This sheet is a live summary. Change it from Data › Summary table.";
    if (!sheet.locked) return "";
    const open = areas.every(({ r1, c1, r2, c2 }) => { if ((r2 - r1 + 1) * (c2 - c1 + 1) > 5000) return false; for (let r = r1; r <= r2; r += 1) for (let c = c1; c <= c2; c += 1) if (!sheet.cells[refOf(r, c)]?.s?.open && !(sheet.ranges || []).some((range) => inside(range.area, r, c) && (!range.pass || opened.has(range.id)))) return false; return true; });
    return open ? "" : "This sheet is protected. Turn protection off in the Protection tab to change it.";
  };
  const allowed = (areas) => { const why = blocked(areas); if (why) toast(why); return !why; };
  const free = () => { if (sheet.locked || sheet.pivot) { allowed([{ r1: 0, c1: 0, r2: 99999, c2: 0 }]); return false; } return true; };
  const change = (fn, options) => commit((now) => withSheet(now, index, fn), options);
  const eachArea = (fn) => (now) => sel.areas.reduce((done, item) => fn(done, item), now);
  const style = (patch, options) => { if (allowed()) change(eachArea((now, item) => applyStyle(now, item, patch)), options); };

  const active = sheet.cells[refOf(sel.r, sel.c)];
  const s = active?.s || {};
  const single = area.r1 === area.r2 && area.c1 === area.c2;
  const table = () => { const found = single || mergeAt(sheet, sel.r, sel.c) ? regionAround(sheet, sel.r, sel.c) : { ...area }; const used = usedArea(sheet); if (used) { found.r2 = Math.min(found.r2, Math.max(found.r1, used.r2)); found.c2 = Math.min(found.c2, Math.max(found.c1, used.c2)); } return found; };
  const rows = () => withoutTotals(sheet, table());
  const isEmpty = (item) => { for (let r = item.r1; r <= item.r2; r += 1) for (let c = item.c1; c <= item.c2; c += 1) if (calc.read(index, r, c) !== null) return false; return true; };
  const place = () => { const near = regionAround(sheet, sel.r, sel.c); return (isEmpty(near) ? grid.current?.spot() : grid.current?.beside(near)) || { x: 40, y: 40 }; };
  const addObject = (kind, data, more) => {
    if (!free()) return;
    const item = newObject(kind, data, { ...place(), ...more });
    // New things land below whatever is already there instead of on top of it.
    for (let i = 0; i < 20; i += 1) { const under = sheet.objects.find((one) => one.kind !== "ink" && one.x < item.x + item.w && item.x < one.x + one.w && one.y < item.y + item.h && item.y < one.y + one.h); if (!under) break; item.y = under.y + under.h + 16; }
    change((now) => roomFor({ ...now, objects: [...now.objects, item] }, item));
    setChosen(item.id);
    setPanel("object");
  };

  function autoSum(kind) {
    const number = (r, c) => r >= 0 && c >= 0 && typeof calc.read(index, r, c) === "number";
    const patches = [];
    if (single) {
      let r = sel.r - 1;
      let c = sel.c - 1;
      while (number(r, sel.c)) r -= 1;
      while (number(sel.r, c)) c -= 1;
      if (r < sel.r - 1) patches.push([sel.r, sel.c, `=${kind}(${refOf(r + 1, sel.c)}:${refOf(sel.r - 1, sel.c)})`]);
      else if (c < sel.c - 1) patches.push([sel.r, sel.c, `=${kind}(${refOf(sel.r, c + 1)}:${refOf(sel.r, sel.c - 1)})`]);
      else { toast("Select the numbers to add up, or a cell below or beside them."); return; }
    } else if (area.r1 === area.r2) {
      const end = calc.read(index, area.r1, area.c2) === null ? area.c2 : area.c2 + 1;
      patches.push([area.r1, end, `=${kind}(${refOf(area.r1, area.c1)}:${refOf(area.r1, end - 1)})`]);
    } else {
      const used = Math.min(area.r2, calc.extent(index).rows - 1);
      const clear = isEmpty({ ...area, r1: used, r2: used });
      const end = clear ? used : used + 1;
      for (let c = area.c1; c <= area.c2; c += 1) if (!isEmpty({ r1: area.r1, r2: end - 1, c1: c, c2: c })) patches.push([end, c, `=${kind}(${refOf(area.r1, c)}:${refOf(end - 1, c)})`]);
    }
    if (!patches.length || !allowed(patches.map(([r, c]) => ({ r1: r, c1: c, r2: r, c2: c })))) return;
    if (patches.some(([r, c]) => hasValue(sheet.cells[refOf(r, c)]) && !single)) { toast("The cells for the totals are not empty."); return; }
    change((now) => setCells(now, patches.map(([r, c, v]) => [r, c, (cell) => ({ ...cell, v })])), { sel: cellSel(patches[0][0], patches[0][1]) });
  }

  function sortBy(keys, target = table(), header = hasHeader(calc, index, target)) {
    const body = withoutTotals(sheet, { ...target, r1: target.r1 + (header ? 1 : 0) });
    if (!allowed([body]) || body.r1 >= body.r2) return false;
    if (sheet.filtered && Object.keys(sheet.filtered).length) { toast("Clear the filter before sorting, so hidden rows move too."); return false; }
    try { change((now) => sortArea(now, calc, index, body, keys), { sel: { r: target.r1, c: target.c1, areas: [target] } }); return true; } catch (error) { toast(error.message); return false; }
  }

  // Filters read the answers of the cells, so the sheet is worked out first.
  const refilter = (filter) => change((now) => (filter ? applyFilter({ ...now, filter }, calc, index) : { ...now, filter: undefined, filtered: {} }));

  const lines = (axis) => (axis === "row" ? [area.r1, area.r2] : [area.c1, area.c2]);
  const flag = (axis, key, value) => change((now) => { const map = { ...now[key] }; const [a, b] = lines(axis); for (let i = Math.max(0, a - (value ? 0 : 1)); i <= b + (value ? 0 : 1); i += 1) { if (value) map[i] = value; else delete map[i]; } return { ...now, [key]: map }; });

  const actions = {
    undo: () => wb.undo(),
    redo: () => wb.redo(),

    /* looks */
    style: (patch) => style(patch),
    toggle: (key) => style({ [key]: s[key] ? undefined : true }),
    look: (id) => style({ ...Object.fromEntries(PLAIN.filter((key) => key !== "format").map((key) => [key, undefined])), ...cellStyles(themeOf(doc).colors).flatMap(([, list]) => list).find(([name]) => name === id)?.[1] }),
    format: (format) => style({ format: format === "general" ? undefined : format }),
    hAlign: (align) => style({ align: s.align === align ? undefined : align }),
    decimals: (by) => { const now = calc.format(index, sel.r, sel.c); style({ format: changeDecimals(now, by, calc.read(index, sel.r, sel.c), doc.region) }); },
    size: (by) => style({ size: Math.max(6, Math.min(96, (Number(s.size) || 11) + by)) }),
    indent: (by) => style({ indent: Math.max(0, Math.min(10, (s.indent || 0) + by)) || undefined }),
    borders: ({ where, line = "1px solid #1f2430" }) => { if (allowed()) change(eachArea((now, item) => setBorders(now, item, where, line))); },
    paint: () => setPaint({ block: { area, sheet: index } }),
    merge: (mode) => {
      if (!allowed()) return;
      if (mode === "none" || (mode === "toggle" && sheet.merges.some((item) => overlaps(item, area)))) { change((now) => unmerge(now, area)); return; }
      if (single) { toast("Select two or more cells to merge."); return; }
      let filled = 0;
      for (let r = area.r1; r <= Math.min(area.r2, sheet.rows); r += 1) for (let c = area.c1; c <= area.c2; c += 1) if (hasValue(sheet.cells[refOf(r, c)])) filled += 1;
      change((now) => { const next = merge(now, area, mode === "across"); return mode === "toggle" ? applyStyle(next, { ...area, r2: area.r1, c2: area.c1 }, { align: "center" }) : next; });
      if (filled > 1) toast("Merged. Only the first value was kept.", { action: { label: "Undo", onClick: wb.undo } });
    },
    table: (id) => {
      const [dark, pale] = id[0] === "#" ? [id, mix(id, 0.85)] : TABLE_LOOKS[id];
      const target = table();
      if (!allowed([target])) return;
      change((now) => {
        const next = applyStyle(now, target, (cell, r) => (r === target.r1 ? { bg: dark, color: "#ffffff", b: true, bb: undefined } : { bg: (r - target.r1) % 2 ? undefined : pale, color: undefined, bb: r === target.r2 ? `1px solid ${dark}` : undefined }));
        return target.r2 > target.r1 && !now.filter ? { ...next, filter: { area: withoutTotals(sheet, target), cols: {} }, filtered: {} } : next;
      }, { sel: { r: target.r1, c: target.c1, areas: [target] } });
    },

    /* contents */
    clear: (what = "values") => { if (allowed()) change(eachArea((now, item) => { const next = clearArea(now, item, what); return what === "all" ? unmerge(next, item) : next; })); },
    fill: (way) => {
      const source = way === "down" ? { ...area, r2: area.r1 } : { ...area, c2: area.c1 };
      let from = source;
      let target = area;
      if (way === "down" && area.r1 === area.r2) { if (!area.r1) return; from = { ...area, r1: area.r1 - 1, r2: area.r1 - 1 }; target = { ...area, r1: area.r1 - 1 }; }
      if (way === "right" && area.c1 === area.c2) { if (!area.c1) return; from = { ...area, c1: area.c1 - 1, c2: area.c1 - 1 }; target = { ...area, c1: area.c1 - 1 }; }
      if (allowed()) change((now) => fillArea(now, from, target, doc.region, true));
    },
    stamp: (kind) => { if (allowed()) { const at = nowSerial(); change((now) => setCells(now, [[sel.r, sel.c, (cell) => ({ ...cell, v: kind === "time" ? Math.round((at % 1) * 1440) / 1440 : Math.floor(at), s: { ...cell.s, format: kind } })]])); } },
    autoSum,

    /* rows and columns */
    insert: ({ axis, side = "before" }) => {
      if (!free()) return;
      const [a, b] = lines(axis);
      const count = Math.min(500, b - a + 1);
      const at = side === "before" ? a : b + 1;
      commit((now) => changeLines(now, index, axis, at, count), { sel: axis === "row" ? { r: at, c: 0, areas: [{ r1: at, c1: 0, r2: at + count - 1, c2: sheet.cols - 1 }] } : { r: 0, c: at, areas: [{ r1: 0, c1: at, r2: sheet.rows - 1, c2: at + count - 1 }] } });
    },
    remove: (axis) => {
      if (!free()) return;
      const [a, b] = lines(axis);
      if (b - a + 1 >= (axis === "row" ? sheet.rows : sheet.cols)) { toast(`Leave at least one ${axis === "row" ? "row" : "column"} in the sheet.`); return; }
      commit((now) => changeLines(now, index, axis, a, -(b - a + 1)), { sel: cellSel(axis === "row" ? Math.min(a, sheet.rows - (b - a + 1) - 1) : sel.r, axis === "col" ? Math.min(a, sheet.cols - (b - a + 1) - 1) : sel.c) });
    },
    addRows: (count = 100) => { if (free()) change((now) => ({ ...now, rows: Math.min(100000, now.rows + count) })); },
    hide: (axis) => { if (!free()) return; const [a, b] = lines(axis); if (b - a + 1 >= (axis === "row" ? sheet.rows : sheet.cols)) { toast("Something has to stay visible."); return; } flag(axis, axis === "row" ? "hiddenRows" : "hiddenCols", 1); },
    unhide: (axis) => { if (free()) flag(axis, axis === "row" ? "hiddenRows" : "hiddenCols", 0); },
    setSize: ({ axis, line, size }) => {
      if (!free()) return;
      const key = axis === "row" ? "rowH" : "colW";
      const [a, b] = lines(axis);
      const all = axis === "row" ? area.c2 - area.c1 === sheet.cols - 1 : area.r2 - area.r1 === sheet.rows - 1;
      const [from, to] = line === undefined || (all && line >= a && line <= b) ? [a, b] : [line, line];
      change((now) => { const map = { ...now[key] }; for (let i = from; i <= to; i += 1) { if (size) map[i] = Math.max(6, Math.min(axis === "row" ? 600 : 1200, size)); else delete map[i]; } return { ...now, [key]: map }; });
    },
    fit: ({ axis, line } = {}) => {
      if (!free()) return;
      if (axis === "row") { actions.setSize({ axis, line, size: 0 }); return; }
      const [a, b] = lines("col");
      const [from, to] = line === undefined || (line >= a && line <= b) ? [a, Math.min(b, calc.extent(index).cols)] : [line, line];
      change((now) => { const map = { ...now.colW }; for (let c = from; c <= to; c += 1) map[c] = fitColumn(now, calc, index, c); return { ...now, colW: map }; });
    },

    /* data */
    sort: (down) => { const target = table(); if (sortBy([{ col: Math.min(target.c2, Math.max(target.c1, sel.c)), down }], target)) toast.success(down ? "Sorted, largest first" : "Sorted, smallest first", { action: { label: "Undo", onClick: wb.undo } }); },
    sortBy,
    filter: () => {
      if (sheet.filter) { refilter(null); return; }
      const target = rows();
      if (!free()) return;
      if (target.r1 === target.r2) { toast("Click inside a table with headings and at least one row first."); return; }
      refilter({ area: target, cols: {} });
    },
    filterColumn: ({ c, test }) => { const cols = { ...sheet.filter.cols }; if (test) cols[c] = test; else delete cols[c]; refilter({ ...sheet.filter, cols }); },
    refilter: () => { if (sheet.filter) refilter(sheet.filter); },
    clearFilter: () => { if (sheet.filter) refilter({ ...sheet.filter, cols: {} }); },
    dedupe: () => {
      const target = rows();
      if (!allowed([target])) return;
      const { sheet: next, removed } = removeDuplicates(sheet, calc, index, target, hasHeader(calc, index, target));
      if (!removed) { toast("No repeated rows found."); return; }
      change(() => next, { sel: { r: target.r1, c: target.c1, areas: [target] } });
      toast.success(`${removed} repeated ${removed === 1 ? "row" : "rows"} removed`, { action: { label: "Undo", onClick: wb.undo } });
    },
    split: (by) => {
      const target = { ...area, r2: Math.min(area.r2, calc.extent(index).rows - 1) };
      if (area.c1 !== area.c2) { toast("Select one column of text to split."); return; }
      let wide = 1;
      for (let r = target.r1; r <= target.r2; r += 1) wide = Math.max(wide, (by === " " ? calc.text(index, r, target.c1).trim().split(/\s+/) : calc.text(index, r, target.c1).split(by)).length);
      if (wide === 1) { toast("That separator isn't in the selected cells."); return; }
      if (!isEmpty({ ...target, c1: target.c1 + 1, c2: target.c1 + wide - 1 })) { toast(`Splitting needs ${wide - 1} empty ${wide === 2 ? "column" : "columns"} to the right.`); return; }
      if (allowed([{ ...target, c2: target.c1 + wide - 1 }])) change((now) => splitText(now, calc, index, target, by, doc.region));
    },
    tidy: (how) => {
      if (!allowed()) return;
      const fix = { sentence: (v) => v.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (_, a, b) => a + b.toUpperCase()), toggle: (v) => [...v].map((ch) => (ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase())).join(""), trim: (v) => v.replace(/\s+/g, " ").trim(), upper: (v) => v.toUpperCase(), lower: (v) => v.toLowerCase(), proper: (v) => v.toLowerCase().replace(/(^|[^\p{L}'’])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()) }[how];
      change(eachArea((now, item) => { const patches = []; for (let r = item.r1; r <= item.r2; r += 1) for (let c = item.c1; c <= item.c2; c += 1) { const v = now.cells[refOf(r, c)]?.v; if (typeof v === "string" && v && !/^[=']/.test(v)) patches.push([r, c, (cell) => ({ ...cell, v: fix(v) })]); } return setCells(now, patches); }));
    },
    addRule: (rule) => { if (free()) change((now) => ({ ...now, rules: [...now.rules, { id: newId("r"), area, ...rule }] })); },
    setRules: (rules, key) => { if (free()) change((now) => ({ ...now, rules }), { key }); },
    addCheck: (check) => { if (!free()) return; change((now) => { const checks = [...now.checks.filter((item) => !(item.area.r1 >= area.r1 && item.area.r2 <= area.r2 && item.area.c1 >= area.c1 && item.area.c2 <= area.c2)), { id: newId("c"), area, ...check }]; const next = { ...now, checks }; if (check.type !== "checkbox") return next; const patches = []; for (let r = area.r1; r <= area.r2; r += 1) for (let c = area.c1; c <= area.c2; c += 1) if (!hasValue(next.cells[refOf(r, c)])) patches.push([r, c, (cell) => ({ ...cell, v: false })]); return setCells(next, patches); }); },
    removeCheck: () => { if (free()) change((now) => ({ ...now, checks: now.checks.filter((item) => !overlaps(item.area, area)) })); },
    toggleBox: ({ r, c }) => { const box = checkAt(sheet, r, c); if (box?.type === "checkbox" && allowed([{ r1: r, c1: c, r2: r, c2: c }])) { const raw = sheet.cells[refOf(r, c)]?.v; if (typeof raw === "string" && raw[0] === "=") { toast("This box is set by a formula."); return; } change((now) => setCells(now, [[r, c, (cell) => ({ ...cell, v: cell.v !== true })]])); } },
    pivot: (pivot) => {
      let made;
      try { made = pivotCells(calc, pivot); } catch { toast("Choose a range that still exists."); return; }
      commit((now) => ({ ...now, sheets: [...now.sheets, { ...blankSheet(freeName(now, "Summary")), cells: made.cells, pivot, colW: { 0: 150 }, freeze: { r: 1, c: 0 } }], active: now.sheets.length }), { sel: cellSel(0, 0) });
      setPanel("pivot");
    },
    setPivot: (pivot) => change((now) => ({ ...now, pivot }), { key: "pivot" }),
    defineName: ({ name, target = nameTarget(sheet, area) }) => commit((now) => ({ ...now, names: { ...now.names, [name]: target } })),
    removeName: (name) => commit((now) => { const names = { ...now.names }; delete names[name]; return { ...now, names }; }),
    region: (region) => commit((now) => ({ ...now, region })),

    /* things on top of the cells */
    chart: (type) => {
      const target = rows();
      if (isEmpty(target)) { toast("Click inside a table of numbers first, then add a chart."); return; }
      addObject("chart", { type, title: "", source: nameTarget(sheet, target), palette: "blue", legend: true });
    },
    smartart: (layout) => {
      const words = [];
      if (!single) for (let r = area.r1; r <= Math.min(area.r2, calc.extent(index).rows - 1) && words.length < 12; r += 1) { const text = Array.from({ length: area.c2 - area.c1 + 1 }, (_, i) => calc.text(index, r, area.c1 + i)).filter(Boolean); if (text.length) words.push(text); }
      const data = smartArtData(layout, words.length > 1 ? words.map(([t]) => t) : []);
      if (words.length > 1) data.items = data.items.map((item, i) => (words[i][1] ? { ...item, d: words[i].slice(1).join(", ") } : item));
      addObject("smartart", data);
    },
    smartartFrom: (items) => addObject("smartart", { ...smartArtData("process"), items }),
    shape: (shape) => addObject("shape", { shape, fill: themeOf(doc).colors[0], line: "#2f528f", color: "#ffffff", text: "" }),
    picture: ({ src, w, h, alt }) => addObject("image", { src, alt: alt || "" }, { w, h }),
    setObject: (id, patch, key) => { const old = sheet.objects.find((item) => item.id === id); if (!old || sheet.pivot || (sheet.locked && !old.free)) { free(); return; } change((now) => { const next = { ...now, objects: now.objects.map((item) => (item.id === id ? { ...item, ...patch } : item)) }; return patch.data ? next : roomFor(next, next.objects.find((item) => item.id === id)); }, { key: key && `${key}:${id}` }); },
    removeObject: (id) => { if (!free()) return; change((now) => ({ ...now, objects: now.objects.filter((item) => item.id !== id) })); if (chosen === id) setChosen(null); setPanel(null); grid.current?.focus(); },
    copyObject: (id) => { const from = sheet.objects.find((item) => item.id === id); if (!from) return; const item = { ...from, id: newId("o"), x: from.x + 24, y: from.y + 24 }; change((now) => ({ ...now, objects: [...now.objects, item] })); setChosen(item.id); },
    orderObject: ({ id, front }) => change((now) => { const item = now.objects.find((one) => one.id === id); const rest = now.objects.filter((one) => one.id !== id); return { ...now, objects: front ? [...rest, item] : [item, ...rest] }; }),

    /* the view */
    freeze: (kind) => change((now) => ({ ...now, freeze: { row: { r: 1, c: 0 }, col: { r: 0, c: 1 }, here: { r: sel.r, c: sel.c }, none: undefined }[kind] })),
    gridlines: () => change((now) => ({ ...now, gridlines: now.gridlines === false ? undefined : false })),
    protect: () => setPanel("protectSheet"),
    openCells: () => { if (sheet.locked) { toast("Turn protection off first."); return; } style({ open: s.open ? undefined : true }); },
    print: (print) => change((now) => ({ ...now, print: { ...now.print, ...print } })),
    zoom: (zoom) => setView({ ...view, zoom: Math.max(0.5, Math.min(2, Math.round(zoom * 20) / 20)) }),
    formulas: () => setView({ ...view, formulas: !view.formulas }),
    headings: () => setView({ ...view, headings: !view.headings }),
    show: (key, value = !view[key]) => setView({ ...view, [key]: value }),

    /* sheets */
    addSheet: () => !fixed() && commit((now) => ({ ...now, sheets: [...now.sheets, blankSheet(nextSheetName(now))], active: now.sheets.length }), { sel: cellSel(0, 0) }),
    renameSheet: ({ at, name }) => { if (fixed()) return false; const why = sheetNameError(doc, name, at); if (why) { toast(why); return false; } if (name.trim() !== doc.sheets[at].name) commit((now) => renameSheet(now, at, name.trim())); return true; },
    removeSheet: (at) => {
      if (fixed()) return;
      if (doc.sheets.filter((item, i) => i !== at && !item.hidden).length === 0) { toast("A workbook needs at least one visible sheet."); return; }
      const { name } = doc.sheets[at];
      commit((now) => removeSheet(now, at), { sel: cellSel(0, 0) });
      toast(`“${name}” deleted`, { action: { label: "Undo", onClick: wb.undo } });
    },
    copySheet: (at) => !fixed() && commit((now) => copySheet(now, at), { sel: cellSel(0, 0) }),
    moveSheet: ({ at, to }) => !fixed() && commit((now) => moveSheet(now, at, to)),
    hideSheet: (at) => { if (fixed()) return; const next = doc.sheets.findIndex((item, i) => i !== at && !item.hidden); if (next < 0) { toast("A workbook needs at least one visible sheet."); return; } commit((now) => ({ ...withSheet(now, at, (item) => ({ ...item, hidden: true })), active: at === now.active ? next : now.active }), at === index ? { sel: cellSel(0, 0) } : {}); },
    showSheet: (at) => !fixed() && commit((now) => ({ ...withSheet(now, at, (item) => ({ ...item, hidden: undefined })), active: at }), { sel: cellSel(0, 0) }),
    tabColour: ({ at, tab }) => commit((now) => withSheet(now, at, (item) => ({ ...item, tab }))),

    panel: (name) => setPanel(name),
    dialog: (name) => setDialog(name),
  };
  Object.assign(actions, useSheetTools({ wb, me, chosen, picked, setPicked, setPanel, change, allowed, free, addObject }));
  return { run: (name, ...args) => actions[name]?.(...args), actions, allowed, free, blocked, table, rows };
}
