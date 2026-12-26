import { toast } from "sonner";
import { cellSel } from "./useWorkbook";
import { applyStyle, fillArea, hasValue, nameTarget, newId, roomFor, setCells, usedArea, withSheet } from "@/lib/sheet/model";
import { hashPass, passFits } from "@/lib/sheet/crypt";
import { boundsOf, inkObject, objectNear } from "@/lib/sheet/objects";
import { addGroup, clearGroups, dropGroup, foldAll, foldGroup, shiftCells } from "@/lib/sheet/outline";
import { inside, overlaps, parseRef, refOf } from "@/lib/sheet/refs";
import { changeTheme, themeOf } from "@/lib/sheet/themes";
import { SHAPES } from "@/lib/deck/shapes";

const VIEW_KEYS = ["filter", "filtered", "hiddenRows", "hiddenCols", "freeze"];
const pick = (sheet) => Object.fromEntries(VIEW_KEYS.map((key) => [key, sheet[key]]));

// The second half of what the ribbon can do: comments, pages, groups, drawing,
// protection, themes, views and the small charts inside cells.
export default function useSheetTools({ wb, me, chosen, picked, setPicked, setPanel, change, allowed, free, addObject }) {
  const { doc, sheet, calc, index, sel, area, commit } = wb;
  const key = refOf(sel.r, sel.c);
  const cell = sheet.cells[key];
  const inCell = (r, c, patch) => change((now) => setCells(now, [[r, c, (old) => ({ ...old, ...(typeof patch === "function" ? patch(old) : patch) })]]));
  const comments = (r, c, fn) => inCell(r, c, (old) => ({ c: fn(old.c || []) }));
  const chosenItems = sheet.objects.filter((item) => picked.includes(item.id));
  const setItems = (fn, options) => { if (free()) change((now) => ({ ...now, objects: fn(now.objects) }), options); };
  const print = (patch) => change((now) => ({ ...now, print: { ...now.print, ...patch } }));

  return {
    /* cells pushed aside */
    shiftCells: (way) => {
      if (!free()) return;
      if (sheet.merges.some((item) => overlaps(item, way === "down" || way === "up" ? { ...area, r2: 1e6 } : { ...area, c2: 1e6 }))) { toast("Merged cells are in the way. Unmerge them first."); return; }
      commit((now) => shiftCells(now, index, area, way));
    },
    fillWay: (way) => {
      if (!allowed()) return;
      if (way === "series") {
        const down = area.r2 - area.r1 >= area.c2 - area.c1;
        let n = 0;
        while (n < 2 && hasValue(sheet.cells[down ? refOf(area.r1 + n, area.c1) : refOf(area.r1, area.c1 + n)])) n += 1;
        if (!n) { toast("Put the first value at the start of the selection."); return; }
        change((now) => fillArea(now, down ? { ...area, r2: area.r1 + n - 1 } : { ...area, c2: area.c1 + n - 1 }, area, doc.region));
        return;
      }
      const source = { up: { ...area, r1: area.r2 }, left: { ...area, c1: area.c2 } }[way];
      change((now) => fillArea(now, source, area, doc.region, true));
    },
    justifyWrap: () => change((now) => applyStyle(now, area, (old) => (old.s?.align === "justify" ? { align: undefined } : { align: "justify", wrap: true }))),

    /* groups */
    group: (axis) => { if (!free()) return; const [a, b] = axis === "row" ? [area.r1, area.r2] : [area.c1, area.c2]; if (b >= (axis === "row" ? sheet.rows : sheet.cols) - 1 && a === 0) { toast("Leave at least one line outside the group."); return; } try { change((now) => addGroup(now, axis, a, b)); } catch (error) { toast(error.message); } },
    ungroup: (axis) => { if (!free()) return; const [a, b] = axis === "row" ? [area.r1, area.r2] : [area.c1, area.c2]; const next = dropGroup(sheet, axis, a, b); if (next === sheet) toast("Those lines aren't in a group."); else change(() => next); },
    fold: ({ axis, group }) => change((now) => foldGroup(now, axis, group)),
    foldAll: ({ axis, shut }) => change((now) => foldAll(now, axis, shut)),
    clearOutline: () => { if (free()) change((now) => clearGroups(clearGroups(now, "row"), "col")); },

    /* comments */
    addComment: ({ r = sel.r, c = sel.c, text }) => comments(r, c, (list) => [...list, { id: newId("m"), text: text.slice(0, 2000), by: me.name, userId: me.id, at: new Date().toISOString() }]),
    replyComment: ({ r, c, id, text }) => comments(r, c, (list) => list.map((item) => (item.id === id ? { ...item, replies: [...(item.replies || []), { id: newId("m"), text: text.slice(0, 1000), by: me.name, at: new Date().toISOString() }] } : item))),
    resolveComment: ({ r, c, id, done }) => comments(r, c, (list) => list.map((item) => (item.id === id ? { ...item, done } : item))),
    deleteComment: ({ r, c, id }) => comments(r, c, (list) => list.filter((item) => item.id !== id)),
    allComments: (what) => {
      const mine = (item) => what !== "deleteMine" || item.userId === me.id;
      change((now) => ({ ...now, cells: Object.fromEntries(Object.entries(now.cells).flatMap(([at, old]) => { if (!old.c) return [[at, old]]; if (what === "resolve") return [[at, { ...old, c: old.c.map((item) => ({ ...item, done: true })) }]]; const left = old.c.filter((item) => !mine(item)); const { c: _c, ...rest } = old; return left.length ? [[at, { ...rest, c: left }]] : Object.keys(rest).length ? [[at, rest]] : []; })) }));
    },
    chat: (text) => wb.quiet((now) => ({ ...now, chat: [...(now.chat || []), { id: newId("t"), by: me.name, userId: me.id, text: text.slice(0, 1000), at: new Date().toISOString() }].slice(-200) })),

    /* small charts in cells */
    sparkline: ({ type, source, color }) => { if (allowed()) inCell(sel.r, sel.c, { sp: { type, source, color: color || themeOf(doc).colors[0] } }); },
    sparklines: (list) => { if (allowed(list.map(({ r, c }) => ({ r1: r, c1: c, r2: r, c2: c })))) change((now) => setCells(now, list.map(({ r, c, sp }) => [r, c, (old) => ({ ...old, sp })]))); },
    writeCells: (list) => { if (allowed(list.map(([r, c]) => ({ r1: r, c1: c, r2: r, c2: c })))) change((now) => setCells(now, list.map(([r, c, v]) => [r, c, (old) => ({ ...old, v })]))); },
    clearSparkline: () => { if (allowed()) change((now) => setCells(now, Object.keys(now.cells).length ? sel.areas.flatMap((item) => { const out = []; for (let r = item.r1; r <= item.r2; r += 1) for (let c = item.c1; c <= item.c2; c += 1) if (now.cells[refOf(r, c)]?.sp) out.push([r, c, (old) => ({ ...old, sp: undefined })]); return out; }) : [])); },

    /* pages */
    pageBreak: (what) => {
      if (what === "clear") { change((now) => ({ ...now, breaks: undefined })); return; }
      if (what === "remove") { change((now) => ({ ...now, breaks: { rows: (now.breaks?.rows || []).filter((line) => line !== sel.r), cols: (now.breaks?.cols || []).filter((line) => line !== sel.c) } })); return; }
      const line = what === "rows" ? sel.r : sel.c;
      if (!line) { toast(what === "rows" ? "Select a cell below the first row." : "Select a cell to the right of the first column."); return; }
      change((now) => ({ ...now, breaks: { ...now.breaks, [what]: [...new Set([...(now.breaks?.[what] || []), line])].sort((a, b) => a - b) } }));
    },
    printArea: (what) => { print({ area: what === "clear" ? undefined : what === "add" && sheet.print?.area ? { r1: Math.min(sheet.print.area.r1, area.r1), c1: Math.min(sheet.print.area.c1, area.c1), r2: Math.max(sheet.print.area.r2, area.r2), c2: Math.max(sheet.print.area.c2, area.c2) } : { ...area } }); },
    printTitles: (what) => print({ titles: what === "clear" ? undefined : { ...sheet.print?.titles, [what]: what === "rows" ? [area.r1, area.r2] : [area.c1, area.c2] } }),

    /* the sheet as a whole */
    rtl: () => change((now) => ({ ...now, rtl: now.rtl ? undefined : true })),
    zeros: () => change((now) => ({ ...now, zeros: now.zeros === false ? undefined : false })),
    theme: (id) => commit((now) => changeTheme(now, id)),
    manual: (on) => commit((now) => ({ ...now, manual: on || undefined })),
    calculate: () => { wb.recalc(); toast.success("Everything is calculated"); },
    sheetView: ({ what, id, name }) => {
      if (what === "new") change((now) => { const next = { id: newId("w"), name: name || `View ${(now.views?.length || 0) + 1}`, state: pick(now) }; return { ...now, plain: now.view ? now.plain : pick(now), views: [...(now.views || []), next], view: next.id }; });
      if (what === "open") change((now) => { const kept = now.view ? (now.views || []).map((item) => (item.id === now.view ? { ...item, state: pick(now) } : item)) : now.views; const to = kept.find((item) => item.id === id); return { ...now, ...to.state, plain: now.view ? now.plain : pick(now), views: kept, view: id }; });
      if (what === "close") change((now) => (now.view ? { ...now, ...now.plain, plain: undefined, views: now.views.map((item) => (item.id === now.view ? { ...item, state: pick(now) } : item)), view: undefined } : now));
      if (what === "delete") change((now) => ({ ...now, ...(now.view === id ? { ...now.plain, plain: undefined, view: undefined } : {}), views: now.views.filter((item) => item.id !== id) }));
    },
    watch: () => commit((now) => ({ ...now, watch: [...new Set([...(now.watch || []), nameTarget(sheet, { r1: sel.r, c1: sel.c, r2: sel.r, c2: sel.c })])].slice(0, 200) })),
    unwatch: (target) => commit((now) => ({ ...now, watch: (now.watch || []).filter((item) => item !== target) })),
    setLinks: (links) => commit((now) => ({ ...now, links })),
    setMacros: (macros) => wb.quiet((now) => ({ ...now, macros })),

    /* protection */
    lockSheet: async (password) => { const pass = password ? await hashPass(password) : undefined; change((now) => ({ ...now, locked: true, pass })); toast.success("The sheet is protected"); },
    unlockSheet: async (password) => { if (sheet.pass && !(await passFits(password || "", sheet.pass))) { toast.error("That password isn't right."); return false; } change((now) => ({ ...now, locked: undefined, pass: undefined })); toast("Protection is off"); return true; },
    lockWorkbook: async (password) => { const lockPass = password ? await hashPass(password) : undefined; commit((now) => ({ ...now, locked: true, lockPass })); toast.success("The workbook's structure is protected"); },
    unlockWorkbook: async (password) => { if (doc.lockPass && !(await passFits(password || "", doc.lockPass))) { toast.error("That password isn't right."); return false; } commit((now) => ({ ...now, locked: undefined, lockPass: undefined })); toast("The structure can be changed again"); return true; },
    addRange: async ({ name, password }) => { const pass = password ? await hashPass(password) : undefined; change((now) => ({ ...now, ranges: [...(now.ranges || []), { id: newId("g"), name, area: { ...area }, ...(pass ? { pass } : {}) }] })); },
    removeRange: (id) => change((now) => ({ ...now, ranges: now.ranges.filter((item) => item.id !== id) })),
    hideFormulas: () => { if (sheet.locked) { toast("Turn protection off first."); return; } change((now) => applyStyle(now, area, { hide: cell?.s?.hide ? undefined : true })); },
    lockObject: (part) => { if (sheet.locked) { toast("Turn protection off first."); return; } setItems((list) => list.map((item) => (picked.includes(item.id) ? { ...item, [part]: item[part] ? undefined : true } : item))); },

    /* things on top of the cells */
    textBox: () => addObject("shape", { shape: "rect", fill: "#ffffff", line: "#7f7f7f", color: "#262626", text: "Text", size: 14 }, { w: 200, h: 80 }),
    textArt: (look) => addObject("shape", { shape: "rect", fill: "none", line: "none", text: "Your text here", size: 40, b: true, ...look }, { w: 340, h: 80 }),
    equation: (text) => addObject("shape", { shape: "rect", fill: "none", line: "none", color: "#262626", text, size: 20, font: "Cambria Math, Times New Roman, serif", i: true }, { w: 320, h: 60 }),
    slicer: (c) => addObject("slicer", { col: c, title: calc.text(index, sheet.filter.area.r1, c) || "Column" }, { w: 170, h: 210 }),
    ink: (points, pen) => { if (free()) change((now) => { const item = inkObject(points, pen); return roomFor({ ...now, objects: [...now.objects, item] }, item); }); },
    eraseInk: (x, y) => { const hit = [...sheet.objects].reverse().find((item) => item.kind === "ink" && objectNear(item, x, y)); if (hit) setItems((list) => list.filter((item) => item.id !== hit.id), { key: "erase" }); },
    moveObjects: (patches, tag) => { if (!sheet.pivot && !(sheet.locked && patches.some(([id]) => !sheet.objects.find((item) => item.id === id)?.free))) change((now) => ({ ...now, objects: now.objects.map((item) => { const found = patches.find(([id]) => id === item.id); return found ? { ...item, ...found[1] } : item; }) }), { key: tag }); },
    stepObject: (by) => setItems((list) => { const at = list.findIndex((item) => item.id === chosen); const to = Math.max(0, Math.min(list.length - 1, at + by)); const next = [...list]; next.splice(to, 0, next.splice(at, 1)[0]); return next; }),
    alignObjects: (how) => {
      const box = chosenItems.length > 1 ? boundsOf(chosenItems) : { x: 0, y: 0, w: 0, h: 0 };
      if (chosenItems.length < 2) { toast("Hold Shift and click two or more objects first."); return; }
      const spot = (item) => ({ left: { x: box.x }, center: { x: box.x + (box.w - item.w) / 2 }, right: { x: box.x + box.w - item.w }, top: { y: box.y }, middle: { y: box.y + (box.h - item.h) / 2 }, bottom: { y: box.y + box.h - item.h } }[how]);
      const spread = (at, size) => { const order = [...chosenItems].sort((a, b) => a[at] - b[at]); const gap = (box[size] - order.reduce((sum, item) => sum + item[size], 0)) / (order.length - 1); let pos = box[at]; return new Map(order.map((item) => { const value = pos; pos += item[size] + gap; return [item.id, { [at]: Math.round(value) }]; })); };
      const map = how === "across" ? spread("x", "w") : how === "down" ? spread("y", "h") : null;
      setItems((list) => list.map((item) => (picked.includes(item.id) ? { ...item, ...(map ? map.get(item.id) : spot(item)) } : item)));
    },
    groupObjects: (on) => { if (on && picked.length < 2) { toast("Hold Shift and click two or more objects first."); return; } const id = newId("g"); setItems((list) => list.map((item) => (picked.includes(item.id) ? { ...item, group: on ? id : undefined } : item))); },
    mergeShapes: (op) => {
      const parts = chosenItems.filter((item) => item.kind === "shape" && SHAPES[item.data.shape]);
      if (parts.length < 2) { toast("Hold Shift and click two or more shapes first."); return; }
      const box = boundsOf(parts);
      const item = { id: newId("o"), kind: "shape", ...box, data: { ...parts[0].data, text: "", merged: { op, parts: parts.map((part) => ({ x: (part.x - box.x) / box.w, y: (part.y - box.y) / box.h, w: part.w / box.w, h: part.h / box.h, shape: part.data.shape })) } } };
      setItems((list) => [...list.filter((one) => !parts.includes(one)), item]);
      setPicked([item.id]);
    },
    dropObjects: () => { const gone = picked; setItems((list) => list.filter((item) => !gone.includes(item.id))); setPicked([]); setPanel(null); },

    symbol: (mark) => { if (allowed()) inCell(sel.r, sel.c, (old) => ({ v: typeof old.v === "string" && old.v[0] === "=" ? `${old.v}&"${mark}"` : `${old.v ?? ""}${mark}` })); },
    type: ({ r, c, value }) => { if (allowed([{ r1: r, c1: c, r2: r, c2: c }])) inCell(r, c, value); },
    clearNotes: () => { if (allowed()) change((now) => setCells(now, Object.entries(now.cells).filter(([, old]) => old.n || old.c).map(([at]) => parseRef(at)).filter((at) => sel.areas.some((item) => inside(item, at.row, at.col))).map((at) => [at.row, at.col, (old) => ({ ...old, n: undefined, c: undefined })]))); },
    clearLinks: () => { if (allowed()) change((now) => setCells(now, Object.entries(now.cells).filter(([, old]) => old.l).map(([at]) => parseRef(at)).filter((at) => sel.areas.some((item) => inside(item, at.row, at.col))).map((at) => [at.row, at.col, (old) => ({ ...old, l: undefined })]))); },
    selectAll: () => wb.select({ r: 0, c: 0, areas: [{ r1: 0, c1: 0, r2: sheet.rows - 1, c2: sheet.cols - 1 }] }),
    selectUsed: () => { const used = usedArea(sheet); if (used) wb.select({ r: 0, c: 0, areas: [used] }); else wb.select(cellSel(0, 0)); },
  };
}
