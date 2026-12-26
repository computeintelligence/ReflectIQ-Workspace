// What changed between two states of a workbook, small enough to send to the
// other people who have it open, and how to put it into theirs.
const TOP = ["names", "region", "chat", "macros", "theme", "watch", "links", "manual", "locked", "lockPass"];

export function diffDoc(before, now) {
  const patch = {};
  TOP.forEach((name) => { if (before[name] !== now[name]) patch[name] = now[name] ?? null; });
  if (before.sheets !== now.sheets) {
    const old = new Map(before.sheets.map((sheet) => [sheet.id, sheet]));
    if (before.sheets.length !== now.sheets.length || before.sheets.some((sheet, i) => sheet.id !== now.sheets[i].id)) patch.order = now.sheets.map((sheet) => sheet.id);
    now.sheets.forEach((sheet) => {
      const was = old.get(sheet.id);
      if (was === sheet) return;
      patch.sheets ||= {};
      if (!was) { patch.sheets[sheet.id] = { all: sheet }; return; }
      const part = { rest: {}, cells: {} };
      new Set([...Object.keys(was), ...Object.keys(sheet)]).forEach((key) => { if (key !== "cells" && was[key] !== sheet[key]) part.rest[key] = sheet[key] ?? null; });
      if (was.cells !== sheet.cells) {
        Object.entries(sheet.cells).forEach(([key, cell]) => { if (was.cells[key] !== cell) part.cells[key] = cell; });
        Object.keys(was.cells).forEach((key) => { if (!(key in sheet.cells)) part.cells[key] = null; });
      }
      patch.sheets[sheet.id] = part;
    });
  }
  return Object.keys(patch).length ? patch : null;
}

export function applyDiff(doc, patch) {
  const next = { ...doc };
  TOP.forEach((name) => { if (name in patch) { if (patch[name] === null) delete next[name]; else next[name] = patch[name]; } });
  if (patch.sheets || patch.order) {
    const open = doc.sheets[doc.active]?.id;
    const all = new Map(doc.sheets.map((sheet) => [sheet.id, sheet]));
    Object.entries(patch.sheets || {}).forEach(([id, part]) => {
      if (part.all) { all.set(id, part.all); return; }
      const sheet = all.get(id);
      if (!sheet) return;
      const cells = Object.keys(part.cells).length ? { ...sheet.cells } : sheet.cells;
      Object.entries(part.cells).forEach(([key, cell]) => { if (cell === null) delete cells[key]; else cells[key] = cell; });
      const made = { ...sheet, cells };
      Object.entries(part.rest).forEach(([key, value]) => { if (value === null) delete made[key]; else made[key] = value; });
      all.set(id, made);
    });
    const sheets = (patch.order || doc.sheets.map((sheet) => sheet.id)).map((id) => all.get(id)).filter(Boolean);
    if (sheets.length) next.sheets = sheets;
    const at = next.sheets.findIndex((sheet) => sheet.id === open);
    next.active = at >= 0 ? at : Math.min(doc.active, next.sheets.length - 1);
  }
  return next;
}
