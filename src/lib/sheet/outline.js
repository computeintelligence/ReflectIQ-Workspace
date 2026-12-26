// Grouped rows and columns, and cells pushed aside to make or close a gap.
import { clearArea, moveBlock, usedArea, withSheet } from "./model.js";

const MAPS = { row: "hiddenRows", col: "hiddenCols" };
export const groupsOf = (sheet, axis) => sheet.outline?.[axis] || [];
// How deep a group sits inside the others, from 0.
export const depthOf = (list, group) => list.filter((other) => other !== group && other.a <= group.a && other.b >= group.b && (other.a < group.a || other.b > group.b)).length;
export const levelsOf = (list) => (list.length ? Math.max(...list.map((group) => depthOf(list, group))) + 1 : 0);

const put = (sheet, axis, list) => ({ ...sheet, outline: { ...sheet.outline, [axis]: list } });

export function addGroup(sheet, axis, a, b) {
  const list = groupsOf(sheet, axis);
  if (list.some((group) => group.a === a && group.b === b)) return sheet;
  if (list.some((group) => (group.a < a && group.b >= a && group.b < b) || (group.a > a && group.a <= b && group.b > b))) throw new Error("Groups can sit inside one another, but they can't overlap halfway.");
  const next = [...list, { a, b }];
  if (levelsOf(next) > 7) throw new Error("Groups can be nested up to seven deep.");
  return put(sheet, axis, next);
}

// Opens or closes one group. Smaller groups inside it that are closed stay closed.
export function foldGroup(sheet, axis, group, shut = !group.shut) {
  const list = groupsOf(sheet, axis).map((item) => (item.a === group.a && item.b === group.b ? { a: item.a, b: item.b, ...(shut ? { shut: true } : {}) } : item));
  const map = { ...sheet[MAPS[axis]] };
  for (let i = group.a; i <= group.b; i += 1) { if (shut || list.some((item) => item.shut && i >= item.a && i <= item.b)) map[i] = 1; else delete map[i]; }
  return { ...put(sheet, axis, list), [MAPS[axis]]: map };
}
export const foldAll = (sheet, axis, shut) => groupsOf(sheet, axis).reduce((now, group) => foldGroup(now, axis, group, shut), sheet);

// Removes the innermost group that holds these lines, and shows them again.
export function dropGroup(sheet, axis, a, b) {
  const list = groupsOf(sheet, axis);
  const found = list.filter((group) => group.a <= a && group.b >= b).sort((x, y) => x.b - x.a - (y.b - y.a))[0];
  if (!found) return sheet;
  const open = foldGroup(sheet, axis, found, false);
  return put(open, axis, groupsOf(open, axis).filter((group) => group.a !== found.a || group.b !== found.b));
}
export const clearGroups = (sheet, axis) => put(foldAll(sheet, axis, false), axis, []);

// Inserts empty cells (down, right) or deletes the chosen ones (up, left).
export function shiftCells(doc, index, area, way) {
  const used = usedArea(doc.sheets[index]);
  const [h, w] = [area.r2 - area.r1 + 1, area.c2 - area.c1 + 1];
  const adding = way === "down" || way === "right";
  const next = adding ? doc : withSheet(doc, index, (sheet) => clearArea(sheet, area, "all"));
  if (!used) return next;
  const upright = way === "down" || way === "up";
  const rest = upright ? { ...area, r1: adding ? area.r1 : area.r2 + 1, r2: used.r2 } : { ...area, c1: adding ? area.c1 : area.c2 + 1, c2: used.c2 };
  if (rest.r1 > rest.r2 || rest.c1 > rest.c2) return next;
  const by = adding ? 1 : -1;
  return moveBlock(next, index, rest, index, rest.r1 + (upright ? by * h : 0), rest.c1 + (upright ? 0 : by * w));
}
