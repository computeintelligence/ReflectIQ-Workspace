import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import GridCells from "./GridCells";
import GridObjects from "./GridObjects";
import FormulaField from "./FormulaField";
import { Outline, PageLines, TraceArrows } from "./GridOverlays";
import InkLayer from "./InkLayer";
import { checkAt, ruleStyles } from "@/lib/sheet/data";
import { FONT, HEAD_H, boxOf, layout, lineAt, sizeOf, textWidth } from "@/lib/sheet/geometry";
import { mergeAt, rowOf } from "@/lib/sheet/model";
import { depthOf, groupsOf, levelsOf } from "@/lib/sheet/outline";
import { paginate, printArea } from "@/lib/sheet/pages";
import { areaOf, colName, inside, refOf, sameName } from "@/lib/sheet/refs";
import { canPoint, refsIn } from "@/lib/sheet/typing";
import { cn } from "@/lib/utils";

const rect = (a, b) => ({ r1: Math.min(a.r, b.r), c1: Math.min(a.c, b.c), r2: Math.max(a.r, b.r), c2: Math.max(a.c, b.c) });
const coarse = () => window.matchMedia("(pointer: coarse)").matches;

// The grid: it draws only what is in view, however long the sheet is. Frozen
// rows and columns are separate panes over the same coordinates.
export default function SheetGrid({ wb, heights, zoom, formulas, headings, marks, edit, onEdit, onEditKey, onStartEdit, onFinishEdit, onPoint, onArea, onFill, onResize, onFit, onKey, onCopy, onCut, onPaste, onMenu, onFilter, onToggleBox, onChoices, clip, chosen, picked, onChoose, run, arrows, people, pageView, ink, readOnly, gridRef }) {
  const { sheet, calc, index, sel, area } = wb;
  const scroller = useRef(null);
  const field = useRef(null);
  const [scroll, setScroll] = useState({ x: 0, y: 0 });
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [guide, setGuide] = useState(null);
  const [filling, setFilling] = useState(null);
  const drag = useRef(null);
  const timer = useRef(null);
  const tapped = useRef({ key: "", at: 0, press: null });

  const geo = useMemo(() => layout(sheet, heights, zoom), [sheet, heights, zoom]);
  const look = useMemo(() => ruleStyles(calc, index), [calc, index]);
  const { x, y } = geo;
  const { rtl } = sheet;
  const flip = rtl ? "scaleX(-1)" : undefined;
  const pages = useMemo(() => { if (!pageView) return null; const where = printArea(sheet, calc, index, geo); return { area: where, ...paginate(sheet, geo, where) }; }, [pageView, sheet, calc, index, geo]);
  // Room for the brackets of grouped rows and columns.
  const [rowGroups, colGroups] = [groupsOf(sheet, "row"), groupsOf(sheet, "col")];
  const [sideRoom, topRoom] = [levelsOf(rowGroups), levelsOf(colGroups)].map((deep) => (deep && headings ? deep * 14 + 6 : 0));
  const headW = sheet.rows > 9999 ? 48 : sheet.rows > 999 ? 38 : 30;
  const [hw, hh] = headings ? [headW + sideRoom, HEAD_H + topRoom] : [0, 0];
  const fr = Math.min(sheet.freeze?.r || 0, sheet.rows - 1);
  const fc = Math.min(sheet.freeze?.c || 0, sheet.cols - 1);
  // Panes that would fill the whole window are let go, so the sheet can still scroll.
  const [fh, fw] = [y[fr] < size.h - hh - 60 ? y[fr] : 0, x[fc] < size.w - hw - 60 ? x[fc] : 0];
  const [pr, pc] = [fh ? fr : 0, fw ? fc : 0];

  useLayoutEffect(() => {
    const el = scroller.current;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  useLayoutEffect(() => {
    scroller.current.scrollTo(0, 0);
    setScroll({ x: 0, y: 0 });
  }, [index]);
  useEffect(() => () => clearInterval(timer.current), []);

  // Rows and columns in view, with a few more on each side.
  const top = Math.max(pr, lineAt(y, scroll.y + fh) - 4);
  const bottom = Math.min(sheet.rows - 1, lineAt(y, scroll.y + size.h - hh) + 5);
  const left = Math.max(pc, lineAt(x, scroll.x + fw) - 3);
  const right = Math.min(sheet.cols - 1, lineAt(x, scroll.x + size.w - hw) + 3);

  const reveal = useCallback((r, c) => {
    const el = scroller.current;
    if (!el) return;
    if (r >= pr) {
      const [a, b] = [y[r], y[r + 1]];
      if (a < el.scrollTop + fh) el.scrollTop = a - fh;
      else if (b > el.scrollTop + el.clientHeight - hh) el.scrollTop = b - el.clientHeight + hh + 2;
    }
    if (c >= pc) {
      const [a, b] = [x[c], x[c + 1]];
      if (a < el.scrollLeft + fw) el.scrollLeft = a - fw;
      else if (b > el.scrollLeft + el.clientWidth - hw) el.scrollLeft = Math.min(a - fw, b - el.clientWidth + hw + 2);
    }
  }, [x, y, fh, fw, hh, hw, pr, pc]);

  useEffect(() => {
    gridRef.current = {
      focus: () => scroller.current?.focus({ preventScroll: true }),
      page: Math.max(1, Math.floor((size.h - hh - fh) / (rowOf(sheet) * zoom)) - 1),
      // Where a new chart or picture lands: the corner of what is in view.
      spot: () => ({ x: Math.round((scroller.current.scrollLeft + fw + 40) / zoom), y: Math.round((scroller.current.scrollTop + fh + 40) / zoom) }),
      // Next to a table when there is room in view, otherwise under it.
      beside: (item) => {
        const box = boxOf(geo, item);
        const el = scroller.current;
        const fits = box.left + box.width + 24 + 480 * zoom <= el.scrollLeft + el.clientWidth - hw;
        return fits ? { x: Math.round((box.left + box.width + 24) / zoom), y: Math.round(box.top / zoom) } : { x: Math.round(box.left / zoom) + 8, y: Math.round((box.top + box.height + 16) / zoom) };
      },
      boxAt: (r, c) => {
        const el = scroller.current.getBoundingClientRect();
        const at = hw + x[c] - (c >= pc ? scroll.x : 0);
        return { left: rtl ? el.right - at - (x[c + 1] - x[c]) : el.left + at, bottom: el.top + hh + y[r + 1] - (r >= pr ? scroll.y : 0) };
      },
    };
  });

  // Keep the moving end of the selection in view.
  const whole = area.r2 - area.r1 >= sheet.rows - 1 || area.c2 - area.c1 >= sheet.cols - 1;
  const endR = whole ? sel.r : area.r1 === sel.r ? area.r2 : area.r1;
  const endC = whole ? sel.c : area.c1 === sel.c ? area.c2 : area.c1;
  useEffect(() => { if (!drag.current && !whole) reveal(endR, endC); }, [endR, endC, whole, reveal]);
  const here = Boolean(edit) && edit.sheet === index;
  useLayoutEffect(() => { if (here && edit.from === "cell") field.current?.focus({ preventScroll: true }); }, [here, edit?.from]);

  const spotOf = (event) => {
    const box = scroller.current.getBoundingClientRect();
    const [px, py] = [(rtl ? box.right - event.clientX : event.clientX - box.left) - hw, event.clientY - box.top - hh];
    const at = { px, py, gx: px < fw ? px : px + scroller.current.scrollLeft, gy: py < fh ? py : py + scroller.current.scrollTop };
    return { ...at, r: lineAt(y, at.gy), c: lineAt(x, at.gx) };
  };
  // The heading whose far edge is close enough to grab, or -1.
  const edgeNear = (edges, pos, touch) => {
    const i = lineAt(edges, pos);
    const near = touch ? 12 : 5;
    if (Math.abs(edges[i + 1] - pos) <= near) return i;
    return i > 0 && pos - edges[i] <= near ? i - 1 : -1;
  };

  const follow = (event) => {
    const now = drag.current;
    if (!now) return;
    now.event = { clientX: event.clientX, clientY: event.clientY };
    const spot = spotOf(event);
    if (now.kind === "size") {
      const edges = now.axis === "col" ? x : y;
      now.to = Math.max(edges[now.line] + 6, now.axis === "col" ? spot.gx : spot.gy);
      setGuide({ axis: now.axis, at: now.to });
    } else if (now.kind === "area") {
      onArea(now.start, { r: now.lines === "col" ? sheet.rows - 1 : spot.r, c: now.lines === "row" ? sheet.cols - 1 : spot.c }, "drag");
    } else if (now.kind === "point") {
      onPoint(rect(now.start, spot), true);
    } else if (now.kind === "fill") {
      const { r1, c1, r2, c2 } = area;
      const dr = spot.r > r2 ? spot.r - r2 : spot.r < r1 ? spot.r - r1 : 0;
      const dc = spot.c > c2 ? spot.c - c2 : spot.c < c1 ? spot.c - c1 : 0;
      const down = dr && Math.abs(dr) * 24 >= Math.abs(dc) * 96;
      now.to = down ? { r1: Math.min(r1, spot.r), c1, r2: Math.max(r2, spot.r), c2 } : dc ? { r1, c1: Math.min(c1, spot.c), r2, c2: Math.max(c2, spot.c) } : null;
      setFilling(now.to);
    }
  };
  const drop = () => {
    drag.current = null;
    clearInterval(timer.current);
    setGuide(null);
    setFilling(null);
  };
  const release = (event) => {
    const now = drag.current;
    if (!now) return;
    drop();
    if (now.kind === "size" && now.to !== undefined) onResize(now.axis, now.line, Math.round((now.to - (now.axis === "col" ? x : y)[now.line]) / zoom));
    if (now.kind === "fill" && now.to) onFill(now.to, event.ctrlKey || event.metaKey);
  };
  const hold = (event, next) => {
    drag.current = next;
    scroller.current.setPointerCapture(event.pointerId);
    clearInterval(timer.current);
    // Dragging past an edge keeps scrolling.
    timer.current = setInterval(() => {
      const last = drag.current?.event;
      if (!last || drag.current.kind === "size") return;
      const box = scroller.current.getBoundingClientRect();
      const push = (pos, low, high) => (pos < low ? Math.max(-60, pos - low) : pos > high ? Math.min(60, pos - high) : 0);
      const [dx, dy] = [rtl ? -push(last.clientX, box.left + 16, box.right - hw - fw) : push(last.clientX, box.left + hw + fw, box.right - 16), push(last.clientY, box.top + hh + fh, box.bottom - 16)];
      if (!dx && !dy) return;
      scroller.current.scrollLeft += dx * 0.6;
      scroller.current.scrollTop += dy * 0.6;
      follow(last);
    }, 40);
  };

  // Selects the cell, row, column or whole sheet under the pointer.
  const pick = (event, spot) => {
    const [inTop, inSide] = [spot.py < 0, spot.px < 0];
    if (inTop && inSide) { onArea({ r: 0, c: 0 }, { r: sheet.rows - 1, c: sheet.cols - 1 }, "new"); return null; }
    const mode = event.shiftKey ? "extend" : event.ctrlKey || event.metaKey ? "add" : "new";
    const start = mode === "extend" ? { r: inTop ? 0 : sel.r, c: inSide ? 0 : sel.c } : { r: inTop ? 0 : spot.r, c: inSide ? 0 : spot.c };
    onArea(start, { r: inTop ? sheet.rows - 1 : spot.r, c: inSide ? sheet.cols - 1 : spot.c }, mode);
    return { kind: "area", start, lines: inTop ? "col" : inSide ? "row" : null };
  };
  const down = (event) => {
    if (event.target.closest("[data-object],textarea,[data-filter],[data-fold]")) return;
    const touch = event.pointerType === "touch";
    const spot = spotOf(event);
    // A press on a scrollbar is not a press on a cell.
    if (spot.px + hw > size.w || spot.py + hh > size.h) return;
    const heading = spot.py < 0 !== spot.px < 0;
    if (event.button === 2) {
      const covers = sel.areas.some((item) => inside(item, spot.py < 0 ? item.r1 : spot.r, spot.px < 0 ? item.c1 : spot.c) && (spot.py >= 0 || item.r2 - item.r1 === sheet.rows - 1) && (spot.px >= 0 || item.c2 - item.c1 === sheet.cols - 1));
      if (!covers && !edit) pick(event, spot);
      return;
    }
    if (event.button) return;
    if (chosen) onChoose(null);
    if (event.target.closest("[data-handle]")) {
      event.preventDefault();
      hold(event, touch ? { kind: "area", start: { r: sel.r, c: sel.c } } : { kind: "fill" });
      return;
    }
    if (heading && !readOnly) {
      const axis = spot.py < 0 ? "col" : "row";
      const line = edgeNear(axis === "col" ? x : y, axis === "col" ? spot.gx : spot.gy, touch);
      if (line >= 0) { event.preventDefault(); hold(event, { kind: "size", axis, line }); return; }
    }
    if (edit && (edit.pointed || canPoint(edit.text, edit.caret))) {
      event.preventDefault();
      onPoint(rect({ r: spot.py < 0 ? 0 : spot.r, c: spot.px < 0 ? 0 : spot.c }, { r: spot.py < 0 ? sheet.rows - 1 : spot.r, c: spot.px < 0 ? sheet.cols - 1 : spot.c }), Boolean(edit.pointed));
      if (!heading) hold(event, { kind: "point", start: { r: spot.r, c: spot.c } });
      return;
    }
    if (edit && !onFinishEdit()) { event.preventDefault(); return; }
    if (touch) { tapped.current.press = { x: event.clientX, y: event.clientY }; return; }
    event.preventDefault();
    scroller.current.focus({ preventScroll: true });
    const next = pick(event, spot);
    if (event.target.closest("[data-box]") && !event.shiftKey) { onToggleBox(spot.r, spot.c); return; }
    if (next) hold(event, next);
  };
  const up = (event) => {
    const { press, key: before, at } = tapped.current;
    tapped.current.press = null;
    // A tap selects; a finger that moved was scrolling. A second tap edits.
    if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) < 10) {
      const spot = spotOf(event);
      const key = `${spot.r}:${spot.c}`;
      const again = before === key && Date.now() - at < 450 && spot.px >= 0 && spot.py >= 0;
      tapped.current = { key, at: Date.now(), press: null };
      if (again && !event.target.closest("[data-box]")) { onStartEdit(spot.r, spot.c); return; }
      scroller.current.focus({ preventScroll: true });
      pick(event, spot);
      if (event.target.closest("[data-box]")) onToggleBox(spot.r, spot.c);
      return;
    }
    release(event);
  };
  const twice = (event) => {
    if (event.target.closest("[data-object],textarea,[data-filter],[data-box],[data-fold]")) return;
    const spot = spotOf(event);
    if (spot.px >= 0 && spot.py >= 0) {
      if (event.target.closest("[data-handle]")) onFill("down");
      else if (!edit) onStartEdit(spot.r, spot.c);
      return;
    }
    const axis = spot.py < 0 ? "col" : "row";
    const line = edgeNear(axis === "col" ? x : y, axis === "col" ? spot.gx : spot.gy);
    if (line >= 0) onFit(axis, line);
  };

  const active = mergeAt(sheet, sel.r, sel.c) || { r1: sel.r, c1: sel.c, r2: sel.r, c2: sel.c };
  const many = (item) => item.r1 !== active.r1 || item.r2 !== active.r2 || item.c1 !== active.c1 || item.c2 !== active.c2;
  const activeCheck = !edit && !readOnly ? checkAt(sheet, sel.r, sel.c) : null;
  const refs = edit ? refsIn(edit.text).filter(({ ref }) => (ref.sheet ? sameName(ref.sheet, sheet.name) : here)) : [];
  const spanOf = (ref) => ({ r1: Math.min(ref.a.r, ref.b.r, sheet.rows - 1), c1: Math.min(ref.a.c, ref.b.c, sheet.cols - 1), r2: Math.min(Math.max(ref.a.r, ref.b.r), sheet.rows - 1), c2: Math.min(Math.max(ref.a.c, ref.b.c), sheet.cols - 1) });
  const frame = (key, where, className, style) => {
    const box = boxOf(geo, where);
    return <i key={key} className={cn("absolute", className)} style={{ left: box.left - 1, top: box.top - 1, width: box.width + 1, height: box.height + 1, ...style }} />;
  };

  const editor = (style, move) => {
    const s = sheet.cells[refOf(edit.r, edit.c)]?.s;
    const box = boxOf(geo, mergeAt(sheet, edit.r, edit.c) || { r1: edit.r, c1: edit.c, r2: edit.r, c2: edit.c });
    const px = Math.max(sizeOf(s) * zoom, coarse() ? 16 : 0);
    const lines = edit.text.split("\n");
    const width = (line) => (textWidth(line, s) / sizeOf(s)) * px;
    const most = Math.max(box.width, style.width - (box.left - move[0]) - 4);
    const room = Math.max(box.width, Math.min(Math.max(...lines.map(width)) + 18, most));
    const deep = lines.reduce((sum, line) => sum + Math.max(1, Math.ceil((width(line) + 10) / room)), 0);
    return (
      <FormulaField
        ref={field}
        label={`Cell ${refOf(edit.r, edit.c)}`}
        value={edit.text}
        caret={edit.caret}
        names={wb.doc.names}
        active={edit.from === "cell"}
        onChange={(text, caret, moved) => onEdit(text, caret, "cell", moved)}
        onKey={onEditKey}
        onFocus={() => { if (edit.from !== "cell") onEdit(edit.text, edit.caret, "cell", true); }}
        className="pointer-events-auto absolute z-10 overflow-hidden border-2 border-[#217346] px-[3px] py-[1px] shadow-md"
        style={{ left: box.left - 1, top: box.top - 1, width: room + 1, height: Math.max(box.height + 1, deep * px * 1.25 + 7), fontFamily: s?.font ? `"${s.font}", ${FONT}` : FONT, fontSize: px, lineHeight: 1.25, fontWeight: s?.b ? 700 : 400, background: s?.bg || "#ffffff", color: s?.color || "#1f2430", transform: flip }}
      />
    );
  };

  const pane = (name, rows, cols, style, move) => {
    if (rows[1] < rows[0] || cols[1] < cols[0] || style.width <= 0 || style.height <= 0) return null;
    const holds = here && edit.r < pr === (name[0] === "t") && edit.c < pc === (name[1] === "l");
    const corner = boxOf(geo, area);
    const cellBox = boxOf(geo, active);
    return (
      <div key={name} className="absolute overflow-hidden bg-white" style={style}>
        <div className="absolute left-0 top-0" style={{ transform: `translate(${-move[0]}px, ${-move[1]}px)` }}>
          <GridCells sheet={sheet} calc={calc} index={index} geo={geo} look={look} r1={rows[0]} r2={rows[1]} c1={cols[0]} c2={cols[1]} formulas={formulas} marks={marks} canEdit={!readOnly} />
          <div className="pointer-events-none absolute left-0 top-0">
            {pages && <PageLines pages={pages} area={pages.area} geo={geo} sheet={sheet} rtl={rtl} />}
            <GridObjects sheet={sheet} calc={calc} index={index} zoom={zoom} picked={picked} onChoose={onChoose} onMove={(patches, tag) => run("moveObjects", patches, tag)} onRemove={() => run("dropObjects")} onMenu={onMenu} run={run} readOnly={readOnly} rtl={rtl} shows={(item) => (name[0] === "t" ? item.y * zoom < fh : (item.y + item.h) * zoom > fh) && (name[1] === "l" ? item.x * zoom < fw : (item.x + item.w) * zoom > fw)} />
            {!chosen && sel.areas.map((item, i) => (many(item) ? frame(`a${i}`, item, "border border-[#217346] bg-[#217346]/10") : null))}
            {!chosen && !here && frame("active", active, "border-2 border-[#217346]")}
            {people.filter((person) => person.sheet === sheet.id && person.area).map((person) => { const box = boxOf(geo, person.area); return <i key={person.id} className="absolute border-2" style={{ left: box.left - 1, top: box.top - 1, width: box.width + 1, height: box.height + 1, borderColor: person.color }}><b className="absolute -top-[17px] left-[-2px] whitespace-nowrap rounded-t px-1 text-[10px] font-semibold not-italic leading-[15px] text-white" style={{ background: person.color, transform: flip }}>{person.name}</b></i>; })}
            <TraceArrows arrows={arrows} index={index} geo={geo} />
            {clip?.sheet === index && frame("clip", clip.area, "animate-pulse border-2 border-dashed border-[#217346]")}
            {filling && frame("fill", filling, "border-2 border-dashed border-[#217346]")}
            {refs.map(({ ref, color }, i) => frame(`ref${i}`, spanOf(ref), "border-2", { borderColor: color, background: `${color}14` }))}
            {!chosen && !edit && !readOnly && !whole && (
              <i data-handle className="pointer-events-auto absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 cursor-crosshair touch-none items-center justify-center [@media(pointer:fine)]:h-3 [@media(pointer:fine)]:w-3" style={{ left: corner.left + corner.width - 1, top: corner.top + corner.height - 1 }}>
                <b className="h-3.5 w-3.5 rounded-full border-2 border-white bg-[#217346] [@media(pointer:fine)]:h-[8px] [@media(pointer:fine)]:w-[8px] [@media(pointer:fine)]:rounded-none [@media(pointer:fine)]:border" />
              </i>
            )}
            {activeCheck?.type === "list" && (
              <button type="button" aria-label="Show the choices" onPointerDown={(event) => { event.preventDefault(); event.stopPropagation(); }} onClick={() => onChoices(sel.r, sel.c)} className="pointer-events-auto absolute flex h-[20px] w-[20px] items-center justify-center rounded border border-[#c3c9d5] bg-white text-[#1f2430] shadow-sm" style={{ transform: flip, left: cellBox.left + cellBox.width + 3, top: cellBox.top + (cellBox.height - 20) / 2 }}>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
            {holds && editor(style, move)}
          </div>
        </div>
      </div>
    );
  };

  const heads = (axis, from, to, move) => {
    const col = axis === "col";
    const edges = col ? x : y;
    const out = [];
    for (let i = from; i <= to; i += 1) {
      const long = edges[i + 1] - edges[i];
      if (!long) continue;
      const touching = sel.areas.filter((item) => (col ? i >= item.c1 && i <= item.c2 : i >= item.r1 && i <= item.r2));
      const full = touching.some((item) => (col ? item.r2 - item.r1 === sheet.rows - 1 : item.c2 - item.c1 === sheet.cols - 1));
      const skipped = i > 0 && edges[i] === edges[i - 1];
      out.push(
        <span key={i} role={col ? "columnheader" : "rowheader"} className={cn("absolute flex items-center justify-center border-[#c9c9c9] text-[12px]", col ? "bottom-0 border-r" : "right-0 border-b", full ? "bg-[#c8dfd1] font-semibold text-[#14532d]" : touching.length ? "bg-[#d9d9d9] font-medium text-[#14532d]" : "bg-[#f1f1f1] text-[#444]", skipped && (col ? "border-l-[3px] border-l-[#8fb8a0]" : "border-t-[3px] border-t-[#8fb8a0]"))} style={col ? { left: edges[i] - move, width: long, height: HEAD_H } : { top: edges[i] - move, height: long, width: headW }}>
          <span style={{ transform: flip }}>{col ? colName(i) : i + 1}</span>
          {!readOnly && <i className={cn("absolute", col ? "-right-1 top-0 z-10 h-full w-2 cursor-col-resize" : "-bottom-1 left-0 z-10 h-2 w-full cursor-row-resize")} />}
        </span>
      );
    }
    return out;
  };

  const [paneW, paneH] = [Math.min(size.w - hw - fw, x[sheet.cols] - scroll.x - fw), Math.min(size.h - hh - fh, y[sheet.rows] - scroll.y - fh)];
  const stop = () => { tapped.current.press = null; drop(); };

  return (
    <div
      ref={scroller}
      tabIndex={0}
      role="grid"
      aria-label={`${sheet.name}, cell ${areaOf(area)}: ${calc.text(index, sel.r, sel.c) || "empty"}`}
      aria-rowcount={sheet.rows}
      aria-colcount={sheet.cols}
      data-grid
      className="relative h-full w-full overflow-auto overscroll-contain bg-[#e6e6e6] outline-none"
      style={{ transform: flip }}
      onScroll={(event) => setScroll({ x: event.currentTarget.scrollLeft, y: event.currentTarget.scrollTop })}
      onKeyDown={(event) => { if (event.target === scroller.current) onKey(event); }}
      onCopy={(event) => { if (event.target === scroller.current) onCopy(event); }}
      onCut={(event) => { if (event.target === scroller.current) onCut(event); }}
      onPaste={(event) => { if (event.target === scroller.current) onPaste(event); }}
      onPointerDown={down}
      onPointerMove={follow}
      onPointerUp={up}
      onPointerCancel={stop}
      onDoubleClick={twice}
      onClick={(event) => { const button = event.target.closest("[data-filter]"); if (button) onFilter(Number(button.dataset.filter), button.getBoundingClientRect()); }}
      onContextMenu={(event) => { if (event.target.closest("textarea")) return; event.preventDefault(); const spot = spotOf(event); onMenu(event, { heading: spot.py < 0 ? "col" : spot.px < 0 ? "row" : null }); }}
    >
      <div style={{ width: hw + x[sheet.cols] + 30, height: hh + y[sheet.rows] + 30 }}>
        <div className="sticky left-0 top-0 overflow-hidden" style={{ width: size.w, height: size.h }}>
          {pane("br", [top, bottom], [left, right], { left: hw + fw, top: hh + fh, width: paneW, height: paneH }, [scroll.x + fw, scroll.y + fh])}
          {fh > 0 && pane("tr", [0, pr - 1], [left, right], { left: hw + fw, top: hh, width: paneW, height: fh }, [scroll.x + fw, 0])}
          {fw > 0 && pane("bl", [top, bottom], [0, pc - 1], { left: hw, top: hh + fh, width: fw, height: paneH }, [0, scroll.y + fh])}
          {fh > 0 && fw > 0 && pane("tl", [0, pr - 1], [0, pc - 1], { left: hw, top: hh, width: fw, height: fh }, [0, 0])}
          {fh > 0 && <i className="absolute h-[2px] bg-[#7f7f7f]" style={{ left: 0, top: hh + fh - 1, width: size.w }} />}
          {fw > 0 && <i className="absolute w-[2px] bg-[#7f7f7f]" style={{ left: hw + fw - 1, top: 0, height: size.h }} />}
          {headings && (
            <>
              <div className="absolute top-0 select-none overflow-hidden border-b border-[#bdbdbd] bg-[#f1f1f1]" style={{ left: hw + fw, width: size.w - hw - fw, height: hh }}>{heads("col", left, right, scroll.x + fw)}{topRoom > 0 && <Outline axis="col" groups={colGroups} depth={(group) => depthOf(colGroups, group)} edges={x} move={scroll.x + fw} last={sheet.cols - 1} rtl={rtl} onFold={(group) => run("fold", { axis: "col", group })} />}</div>
              <div className="absolute left-0 select-none overflow-hidden border-r border-[#bdbdbd] bg-[#f1f1f1]" style={{ top: hh + fh, width: hw, height: size.h - hh - fh }}>{heads("row", top, bottom, scroll.y + fh)}{sideRoom > 0 && <Outline axis="row" groups={rowGroups} depth={(group) => depthOf(rowGroups, group)} edges={y} move={scroll.y + fh} last={sheet.rows - 1} rtl={rtl} onFold={(group) => run("fold", { axis: "row", group })} />}</div>
              {fw > 0 && <div className="absolute top-0 select-none overflow-hidden border-b border-[#bdbdbd]" style={{ left: hw, width: fw, height: hh }}>{heads("col", 0, pc - 1, 0)}</div>}
              {fh > 0 && <div className="absolute left-0 select-none overflow-hidden border-r border-[#bdbdbd]" style={{ top: hh, width: hw, height: fh }}>{heads("row", 0, pr - 1, 0)}</div>}
              <div className="absolute left-0 top-0 border-b border-r border-[#bdbdbd] bg-[#f1f1f1]" style={{ width: hw, height: hh }}><i className="absolute bottom-[3px] right-[3px] h-0 w-0 border-b-[10px] border-l-[10px] border-b-[#9a9a9a] border-l-transparent" /></div>
            </>
          )}
          {ink && ink.tool !== "select" && <InkLayer tool={ink.tool} pen={ink.pen} spotOf={spotOf} zoom={zoom} left={hw} top={hh} rtl={rtl} onInk={(points, pen) => run("ink", points, pen)} onErase={(px, py) => run("eraseInk", px, py)} />}
          {guide && <i className="absolute bg-[#217346]" style={guide.axis === "col" ? { left: hw + guide.at - (guide.at < fw ? 0 : scroll.x), top: 0, width: 2, height: size.h } : { top: hh + guide.at - (guide.at < fh ? 0 : scroll.y), left: 0, height: 2, width: size.w }} />}
        </div>
      </div>
    </div>
  );
}
