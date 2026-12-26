import { memo } from "react";
import { ChevronDown, ListFilter } from "lucide-react";
import { checkAt } from "@/lib/sheet/data";
import { FONT, fitNumber, sizeOf, textWidth } from "@/lib/sheet/geometry";
import { hasValue } from "@/lib/sheet/model";
import { sparkSvg, sparkValues } from "@/lib/sheet/sparkline";
import { overlaps, refOf } from "@/lib/sheet/refs";
import { cn } from "@/lib/utils";

const SIDE = { justify: "flex-start", left: "flex-start", center: "center", right: "flex-end" };
const RISE = { top: "flex-start", middle: "center", bottom: "flex-end" };

// The cells of one pane. It draws only the rows and columns in view, and only
// again when those, the sheet or its answers change — never while selecting.
function GridCells({ sheet, calc, index, geo, look, r1, r2, c1, c2, formulas, marks, canEdit }) {
  const { x, y, zoom } = geo;
  const { rtl } = sheet;
  const flip = rtl ? "scaleX(-1)" : undefined;
  const lines = [];
  const fills = [];
  const cells = [];
  const right = x[c2 + 1];
  const bottom = y[r2 + 1];
  if (sheet.gridlines !== false) {
    for (let r = r1; r <= r2; r += 1) if (y[r + 1] > y[r]) lines.push(<i key={`r${r}`} className="absolute bg-[#d4d4d4]" style={{ left: x[c1], top: y[r + 1] - 1, width: right - x[c1], height: 1 }} />);
    for (let c = c1; c <= c2; c += 1) if (x[c + 1] > x[c]) lines.push(<i key={`c${c}`} className="absolute bg-[#d4d4d4]" style={{ left: x[c + 1] - 1, top: y[r1], width: 1, height: bottom - y[r1] }} />);
  }
  const view = { r1, c1, r2, c2 };
  const covered = new Map();
  sheet.merges.filter((area) => overlaps(area, view)).forEach((area) => {
    for (let r = Math.max(area.r1, r1); r <= Math.min(area.r2, r2); r += 1) for (let c = Math.max(area.c1, c1); c <= Math.min(area.c2, c2); c += 1) covered.set(`${r}:${c}`, area);
  });
  const drawn = new Set();
  const busy = (r, c) => hasValue(sheet.cells[refOf(r, c)]) || calc.read(index, r, c) !== null || covered.has(`${r}:${c}`);

  const draw = (r, c, merged) => {
    const key = refOf(r, c);
    const cell = sheet.cells[key];
    const value = calc.read(index, r, c);
    const rule = look(r, c);
    const check = sheet.checks.length ? checkAt(sheet, r, c) : null;
    const box = check?.type === "checkbox" && (value === null || typeof value === "boolean");
    const filter = sheet.filter && r === sheet.filter.area.r1 && c >= sheet.filter.area.c1 && c <= sheet.filter.area.c2;
    const mark = marks?.get(key);
    if (!cell && value === null && !rule && !box && !filter) return;
    const area = merged || { r1: r, c1: c, r2: r, c2: c };
    const [left, top] = [x[area.c1], y[area.r1]];
    const [w, h] = [x[area.c2 + 1] - left, y[area.r2 + 1] - top];
    if (!w || !h) return;
    const s = rule ? { ...cell?.s, ...(rule.bg ? { bg: rule.bg } : {}), ...(rule.color ? { color: rule.color } : {}), ...(rule.b ? { b: true } : {}) } : cell?.s || {};
    const raw = cell?.v;
    const written = formulas && !(sheet.locked && cell?.s?.hide) && typeof raw === "string" && raw[0] === "=";
    const format = calc.format(index, r, c);
    let { text, colour } = written ? { text: raw } : calc.show(index, r, c);
    if (sheet.zeros === false && value === 0 && !written) text = "";
    const px = sizeOf(s) * zoom;
    const number = typeof value === "number" && !written;
    const failed = value !== null && typeof value === "object";
    const align = s.align || (number ? "right" : typeof value === "boolean" || failed ? "center" : rtl || s.dir === "rtl" ? "right" : "left");
    const indent = (s.indent || 0) * 10 * zoom;
    const room = w - 6 * zoom - indent - (rule?.icon ? px + 4 : 0) - (filter ? 18 : 0);
    if (number) text = fitNumber(value, format, text, room / zoom, s, calc.region);
    const link = cell?.l || (typeof raw === "string" && /^=\s*HYPERLINK\(/i.test(raw));

    // Long text runs on over empty neighbours, the way people expect.
    let [from, to] = [left, left + w];
    if (text && !number && !merged && !s.wrap && !s.rot && !box && !filter && !text.includes("\n")) {
      const need = textWidth(text, s) * zoom + 8 * zoom + indent;
      if (need > w) {
        const side = align === "center" || align === "justify" ? "" : (align === "left") === !rtl ? "on" : "back";
        if (side === "on") for (let next = c + 1; to - from < need && next < sheet.cols && !busy(r, next); next += 1) to = x[next + 1];
        if (side === "back") for (let next = c - 1; to - from < need && next >= 0 && !busy(r, next); next -= 1) from = x[next];
      }
      if (to - from > w) fills.push(<i key={key} className="absolute bg-white" style={{ left: from === left ? left + w - 1 : from, top, width: to - from - w, height: h - 1 }} />);
    }
    cells.push(
      <div
        key={key}
        data-cell={key}
        className="absolute"
        style={{ left: left - 1, top: top - 1, width: w + 1, height: h + 1, transform: flip, background: s.bg || undefined, borderTop: s.bt, borderBottom: s.bb, borderLeft: s.bl, borderRight: s.br }}
      >
        {rule?.bar && <i className="absolute bottom-[3px] top-[3px] rounded-[1px]" style={{ left: `${2 + rule.bar.from * 96}%`, width: `${Math.max(1, rule.bar.size * 96)}%`, background: rule.bar.color, opacity: 0.75 }} />}
        <div
          className="absolute flex overflow-hidden"
          style={{ left: rtl ? left + w - to : from - left, top: 0, width: to - from, height: h, paddingLeft: 3 * zoom + (align === "right" ? 0 : indent), paddingRight: 3 * zoom + (align === "right" ? indent : 0) + (filter ? 18 : 0), alignItems: RISE[s.va || "bottom"], justifyContent: SIDE[align], fontFamily: s.font ? `"${s.font}", ${FONT}` : FONT, fontSize: px, lineHeight: 1.25, color: s.color || colour || (failed ? "#b42318" : link ? "#1d4ed8" : "#1f2430"), fontWeight: s.b ? 700 : 400, fontStyle: s.i ? "italic" : undefined, textDecoration: [s.u || (link && !failed) ? "underline" : "", s.st ? "line-through" : ""].join(" ").trim() || undefined, textAlign: align, direction: s.dir }}
        >
          {cell?.sp && <span className="absolute inset-0" dangerouslySetInnerHTML={{ __html: sparkSvg(sparkValues(calc, index, cell.sp.source), cell.sp, w, h) }} />}
          {rule?.icon && <span className="mr-auto shrink-0 pr-1" style={{ color: rule.iconColor }}>{rule.icon}</span>}
          {box ? (
            <span className={cn("mx-auto flex items-center justify-center self-center rounded-[3px] border-[1.5px]", value ? "border-[#217346] bg-[#217346] text-white" : "border-[#7a8296] bg-white")} style={{ width: 14 * zoom, height: 14 * zoom, fontSize: 11 * zoom }} data-box={canEdit ? key : undefined}>{value ? "✓" : ""}</span>
          ) : (
            <span style={{ whiteSpace: s.wrap ? "pre-wrap" : "pre", overflowWrap: s.wrap ? "anywhere" : undefined, transform: s.rot ? `rotate(${-s.rot}deg)` : undefined, flexShrink: s.wrap ? 1 : 0, width: align === "justify" ? "100%" : undefined, paddingBottom: 1, ...(s.pos ? { fontSize: "0.7em", position: "relative", top: s.pos === "sup" ? "-0.45em" : "0.15em" } : {}) }}>{text}</span>
          )}
        </div>
        {cell?.n && <i className="absolute right-0 top-0 h-0 w-0 border-l-[7px] border-t-[7px] border-l-transparent border-t-[#d92d20]" title={cell.n} />}
        {cell?.c?.some((item) => !item.done) && <i data-comment className="absolute right-0 top-0 h-0 w-0 border-l-[8px] border-t-[8px] border-l-transparent border-t-[#f59e0b]" title={cell.c.filter((item) => !item.done).map((item) => `${item.by}: ${item.text}`).join("\n")} />}
        {mark && <i className="absolute inset-0 border-b-2 border-dotted border-[#d92d20]" title={mark} />}
        {filter && (
          <button type="button" data-filter={c} aria-label={`Filter ${text || key}`} className={cn("absolute bottom-[3px] right-[2px] flex h-[17px] w-[17px] items-center justify-center rounded-[3px] border bg-white", sheet.filter.cols?.[c] ? "border-[#217346] text-[#217346]" : "border-[#c3c9d5] text-[#4b5262]")}>
            {sheet.filter.cols?.[c] ? <ListFilter className="h-3 w-3" aria-hidden="true" /> : <ChevronDown className="h-3 w-3" aria-hidden="true" />}
          </button>
        )}
      </div>
    );
  };
  for (let r = r1; r <= r2; r += 1) {
    if (y[r + 1] === y[r]) continue;
    for (let c = c1; c <= c2; c += 1) {
      const area = covered.get(`${r}:${c}`);
      if (!area) { if (x[c + 1] > x[c]) draw(r, c); continue; }
      const name = `${area.r1}:${area.c1}`;
      if (drawn.has(name)) continue;
      drawn.add(name);
      fills.push(<i key={`m${name}`} className="absolute bg-white" style={{ left: x[area.c1], top: y[area.r1], width: x[area.c2 + 1] - x[area.c1] - 1, height: y[area.r2 + 1] - y[area.r1] - 1 }} />);
      draw(area.r1, area.c1, area);
    }
  }
  return <>{lines}{fills}{cells}</>;
}
export default memo(GridCells);
