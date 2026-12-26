import { boxOf } from "@/lib/sheet/geometry";
import { colName } from "@/lib/sheet/refs";

// Arrows from the cells a formula reads, and to the formulas a cell feeds.
export function TraceArrows({ arrows, index, geo }) {
  const mid = (area) => { const box = boxOf(geo, area); return [box.left + Math.min(box.width / 2, 40), box.top + Math.min(box.height / 2, 12)]; };
  if (!arrows.length) return null;
  return (
    <svg className="absolute left-0 top-0 overflow-visible" width="1" height="1" aria-hidden="true">
      <defs><marker id="sheet-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M0 0L8 4L0 8z" fill="#2563eb" /></marker></defs>
      {arrows.map((arrow, i) => {
        const [here, there] = [arrow.from.sheet === index, arrow.to.sheet === index];
        if (!here && !there) return null;
        const cell = { r1: arrow.to.r, c1: arrow.to.c, r2: arrow.to.r, c2: arrow.to.c };
        const near = here ? mid(arrow.from.area) : mid(cell).map((v) => Math.max(8, v - 46));
        const end = there ? mid(cell) : mid(arrow.from.area).map((v) => v + 46);
        const away = !here || !there;
        const box = here && (arrow.from.area.r1 !== arrow.from.area.r2 || arrow.from.area.c1 !== arrow.from.area.c2) ? boxOf(geo, arrow.from.area) : null;
        return (
          <g key={i}>
            {box && <rect x={box.left} y={box.top} width={box.width} height={box.height} fill="none" stroke="#2563eb" strokeWidth="1" />}
            <line x1={near[0]} y1={near[1]} x2={end[0]} y2={end[1]} stroke={away ? "#262626" : "#2563eb"} strokeWidth="1.4" strokeDasharray={away ? "4 3" : undefined} markerEnd="url(#sheet-arrow)" />
            {!away && <circle cx={near[0]} cy={near[1]} r="2.6" fill="#2563eb" />}
            {away && <rect x={(here ? end : near)[0] - 7} y={(here ? end : near)[1] - 6} width="14" height="11" fill="#fff" stroke="#262626" />}
          </g>
        );
      })}
    </svg>
  );
}

// Page Break Preview: grey outside the printed cells, a blue line where a page ends.
export function PageLines({ pages, area, geo, sheet, rtl }) {
  const all = boxOf(geo, area);
  const [w, h] = [geo.x[sheet.cols], geo.y[sheet.rows]];
  const byHand = (axis, line) => (sheet.breaks?.[axis] || []).includes(line);
  const shade = [[0, 0, all.left, h], [all.left + all.width, 0, w - all.left - all.width, h], [all.left, 0, all.width, all.top], [all.left, all.top + all.height, all.width, h - all.top - all.height]];
  return (
    <>
      {shade.map(([left, top, width, height], i) => (width > 0 && height > 0 ? <i key={i} className="absolute bg-[#7f7f7f]/30" style={{ left, top, width, height }} /> : null))}
      <i className="absolute border-2 border-[#1d4ed8]" style={{ left: all.left, top: all.top, width: all.width, height: all.height }} />
      {pages.rows.slice(1).map(([r]) => <i key={`r${r}`} className="absolute" style={{ left: all.left, top: geo.y[r] - 1, width: all.width, borderTop: `2px ${byHand("rows", r) ? "solid" : "dashed"} #1d4ed8` }} />)}
      {pages.cols.slice(1).map(([c]) => <i key={`c${c}`} className="absolute" style={{ left: geo.x[c] - 1, top: all.top, height: all.height, borderLeft: `2px ${byHand("cols", c) ? "solid" : "dashed"} #1d4ed8` }} />)}
      {pages.cols.flatMap(([c1, c2], j) => pages.rows.map(([r1, r2], i) => { const box = boxOf(geo, { r1, c1, r2, c2 }); return <span key={`${i}:${j}`} className="absolute flex items-center justify-center text-[28px] font-semibold text-[#9ca3af]/50" style={{ left: box.left, top: box.top, width: box.width, height: box.height, transform: rtl ? "scaleX(-1)" : undefined }}>Page {j * pages.rows.length + i + 1}</span>; }))}
    </>
  );
}

// The brackets beside grouped rows or above grouped columns, with their buttons.
export function Outline({ axis, groups, depth, edges, move, last, onFold, start, rtl }) {
  const row = axis === "row";
  return groups.map((group) => {
    const at = 4 + depth(group) * 14;
    const [from, to] = [edges[group.a] - move, edges[group.b + 1] - move];
    const next = group.b + 1 <= last ? (edges[group.b + 1] + Math.min(edges[group.b + 2] ?? edges[group.b + 1], edges[group.b + 1] + 20)) / 2 - move : to - 8;
    if (next < -20) return null;
    return (
      <span key={`${group.a}:${group.b}`}>
        {!group.shut && to > from && <i className="absolute border-[#6b7280]" style={row ? { left: at + 5, top: from + 3, height: Math.max(0, next - from - 6), width: 5, borderLeftWidth: 1, borderTopWidth: 1 } : { top: at + 5, left: from + 3, width: Math.max(0, next - from - 6), height: 5, borderLeftWidth: 1, borderTopWidth: 1 }} />}
        <button type="button" data-fold aria-expanded={!group.shut} aria-label={`${group.shut ? "Open" : "Close"} ${row ? `rows ${group.a + 1} to ${group.b + 1}` : `columns ${colName(group.a)} to ${colName(group.b)}`}`} onClick={() => onFold(group)} className="absolute z-20 flex h-[12px] w-[12px] items-center justify-center border border-[#6b7280] bg-white text-[11px] leading-none text-[#333] before:absolute before:-inset-1.5 before:content-['']" style={{ ...(row ? { left: at, top: next - 6 } : { top: at, left: next - 6 }), transform: rtl ? "scaleX(-1)" : undefined }}>{group.shut ? "+" : "−"}</button>
        {start}
      </span>
    );
  });
}
