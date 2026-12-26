import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { calculate } from "@/lib/sheet/engine";
import { normalizeSheetDoc } from "@/lib/sheet/model";
import { colName, parseRef } from "@/lib/sheet/refs";

const Id = z.string().uuid();
const Key = z.string().min(20).max(80);
const MAX = 6_000_000;
const denied = () => Object.assign(new Error("This spreadsheet isn't shared with you."), { status: 403 });
const ownerOf = (record) => record.created_by_id || record.user_id || "";

async function readSheet(context, fileId) {
  const service = (await context.getBackend()).asServiceRole;
  const record = await service.entities.DocFile.get(fileId).catch((error) => { if (error?.status === 404) return null; throw new Error("We couldn't open that spreadsheet. Try again."); });
  return { service, record: record?.kind === "sheet" && record.snapshot && !record.snapshot.sealed ? record : null };
}

// What a "view" link shows: the answers in the visible cells. Formulas, hidden
// sheets, hidden rows and columns, comments, chat and versions stay behind.
export const getPublicSheet = createServerFn({ method: "GET" })
  .validator(z.object({ fileId: Id }))
  .handler(async ({ data, context }) => {
    const { record } = await readSheet(context, data.fileId);
    if (!record?.snapshot.share?.view) return null;
    const doc = normalizeSheetDoc(record.snapshot);
    const calc = calculate(doc);
    const sheets = doc.sheets.flatMap((sheet, index) => {
      if (sheet.hidden) return [];
      const { rows, cols } = calc.extent(index);
      const hidden = (at) => sheet.hiddenRows?.[at.row] || sheet.filtered?.[at.row] || sheet.hiddenCols?.[at.col];
      const cells = {};
      Object.entries(sheet.cells).forEach(([key, cell]) => {
        const at = parseRef(key);
        if (!at || hidden(at)) return;
        cells[key] = { ...(cell.s ? { s: cell.s } : {}), ...(cell.l ? { l: cell.l } : {}), ...(cell.sp ? { sp: cell.sp } : {}) };
      });
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          if (hidden({ row: r, col: c })) continue;
          const value = calc.read(index, r, c);
          if (value === null) continue;
          const key = `${colName(c)}${r + 1}`;
          const plain = typeof value === "object" ? value.code : value;
          const format = calc.format(index, r, c);
          cells[key] = { ...cells[key], v: typeof plain === "string" && /^[=']/.test(plain) ? `'${plain}` : plain, ...(format ? { s: { ...cells[key]?.s, format } } : {}) };
        }
      }
      const { id, name, colW, rowH, defW, defH, hiddenRows, hiddenCols, filtered, merges, rules, checks, objects, freeze, gridlines, zeros, rtl, print, breaks } = sheet;
      return [{ id, name, rows: sheet.rows, cols: sheet.cols, colW, rowH, defW, defH, hiddenRows, hiddenCols, filtered, merges, rules: rules.filter((rule) => !rule.formula), checks: checks.filter((check) => check.type === "checkbox"), objects: objects.filter((item) => item.kind !== "slicer"), freeze, gridlines, zeros, rtl, print, breaks, cells }];
    });
    return { title: record.title || "Spreadsheet", snapshot: { version: 2, active: 0, sheets, names: {}, region: doc.region } };
  });

// A colleague with the edit link opens the same file its owner sees.
export const openSharedSheet = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ fileId: Id, key: Key }))
  .handler(async ({ data, context }) => {
    const { record } = await readSheet(context, data.fileId);
    const share = record?.snapshot.share;
    if (!share?.edit || share.key !== data.key) throw denied();
    const { share: _share, versions: _versions, ...snapshot } = record.snapshot;
    return { id: record.id, kind: "sheet", title: record.title, snapshot, shared: true };
  });

export const saveSharedSheet = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ fileId: Id, key: Key, title: z.string().max(300).optional(), snapshot: z.record(z.string(), z.any()).optional() }))
  .handler(async ({ data, context }) => {
    const { service, record } = await readSheet(context, data.fileId);
    const share = record?.snapshot.share;
    if (!share?.edit || share.key !== data.key) throw denied();
    const patch = {};
    if (data.title !== undefined) patch.title = data.title;
    if (data.snapshot) {
      if (!Array.isArray(data.snapshot.sheets) || !data.snapshot.sheets.length || data.snapshot.sealed) throw new Error("That spreadsheet couldn't be read.");
      if (JSON.stringify(data.snapshot).length > MAX) throw new Error("This spreadsheet is too large to save.");
      // Sharing and history stay with the owner, whatever the caller sent.
      patch.snapshot = { ...data.snapshot, share, versions: record.snapshot.versions || [], collabKey: record.snapshot.collabKey };
    }
    await service.entities.DocFile.update(record.id, patch);
    return { ok: true };
  });

/* ---------- data from the web ---------- */

function safeUrl(text) {
  let url;
  try { url = new URL(text); } catch { throw new Error("Write a full web address that starts with https://"); }
  const host = url.hostname.toLowerCase();
  // Only public names: never an address, a port or a machine on a private network.
  if (url.protocol !== "https:" || url.port || url.username || !/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(host) || /(^|\.)(localhost|local|internal|intranet|lan|home|corp|test|invalid|localdomain|nip\.io|sslip\.io|localtest\.me)$/.test(host)) throw new Error("Use a public https:// address.");
  const google = /^docs\.google\.com$/.test(host) && /\/spreadsheets\/d\/([\w-]+)/.exec(url.pathname);
  if (google && !/\/(export|gviz|pub)/.test(url.pathname)) return new URL(`https://docs.google.com/spreadsheets/d/${google[1]}/export?format=csv&gid=${/gid=(\d+)/.exec(url.href)?.[1] || 0}`);
  return url;
}

export const fetchTable = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ url: z.string().min(8).max(2000) }))
  .handler(async ({ data }) => {
    let url = safeUrl(data.url.trim());
    let response;
    for (let hop = 0; hop < 5; hop += 1) {
      try { response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(15000), headers: { Accept: "text/csv,text/tab-separated-values,text/plain" } }); } catch { throw new Error("That address didn't answer."); }
      if (response.status < 300 || response.status > 399 || !response.headers.get("location")) break;
      url = safeUrl(new URL(response.headers.get("location"), url).href);
    }
    if (!response.ok) throw new Error(`That address answered with an error (${response.status}).`);
    if (/html/i.test(response.headers.get("content-type") || "")) throw new Error("That address is a web page, not a table. Use a link to a CSV or TSV file, or a Google Sheet anyone can view.");
    const reader = response.body.getReader();
    const parts = [];
    for (let size = 0; ;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 3_000_000) { await reader.cancel(); throw new Error("That file is over 3 MB. Download it and open it instead."); }
      parts.push(value);
    }
    return { text: await new Blob(parts).text(), tabs: /tab-separated/i.test(response.headers.get("content-type") || "") || /\.tsv$/i.test(url.pathname) };
  });
