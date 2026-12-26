import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { sheetAi } from "@/lib/sheet-ai-fns";
import { usedArea } from "@/lib/sheet/model";
import { areaOf, refOf } from "@/lib/sheet/refs";

const LIMIT = 23000;

// The AI Tools tab: sends the cells a task needs, keeps the answer until the
// author decides what to do with it.
export default function useSheetAi({ wb, title }) {
  const call = useServerFn(sheetAi);
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState(null);
  const { sheet, calc, index, area, sel } = wb;
  const many = area.r1 !== area.r2 || area.c1 !== area.c2;

  // Cells as "B2: 4200 (=C2*D2)", a row to a line, as many as one request holds.
  const cellsText = (chosen) => {
    const used = usedArea(sheet);
    if (!used) return "";
    const from = chosen ? { ...area, r2: Math.min(area.r2, used.r2), c2: Math.min(area.c2, used.c2) } : used;
    let out = `Sheet "${sheet.name}", cells ${areaOf(from)}\n`;
    for (let r = from.r1; r <= from.r2; r += 1) {
      const line = [];
      for (let c = from.c1; c <= Math.min(from.c2, from.c1 + 40); c += 1) { const text = calc.text(index, r, c); const raw = sheet.cells[refOf(r, c)]?.v; if (text) line.push(`${refOf(r, c)}: ${text.slice(0, 200)}${typeof raw === "string" && raw[0] === "=" ? ` (${raw.slice(0, 200)})` : ""}`); }
      if (!line.length) continue;
      if (out.length + line.join(" | ").length > LIMIT) { out += "(more rows follow)"; break; }
      out += `${line.join(" | ")}\n`;
    }
    return out;
  };

  const run = async (task, request = "") => {
    if (busy) return null;
    let cells = cellsText(many && task !== "formula" && task !== "table");
    let before = null;
    let words = request;
    if (task === "explain") {
      const raw = sheet.cells[refOf(sel.r, sel.c)]?.v;
      if (typeof raw !== "string" || raw[0] !== "=") { toast("Select a cell with a formula first."); return null; }
      words = `The formula in ${refOf(sel.r, sel.c)} is ${raw} and it shows ${calc.text(index, sel.r, sel.c)}`;
    }
    if (task === "table") words = `${request}\nThe table starts at ${refOf(sel.r, sel.c)}.`;
    if (task === "fix") {
      const used = usedArea(sheet);
      if (!many || !used) { toast("Select the cells to clean up first."); return null; }
      const [r2, c2] = [Math.min(area.r2, used.r2), Math.min(area.c2, used.c2)];
      before = Array.from({ length: r2 - area.r1 + 1 }, (_, i) => Array.from({ length: c2 - area.c1 + 1 }, (__, j) => { const raw = sheet.cells[refOf(area.r1 + i, area.c1 + j)]?.v; return typeof raw === "string" && raw[0] === "=" ? raw : calc.text(index, area.r1 + i, area.c1 + j); }));
      cells = JSON.stringify(before);
      if (cells.length > 9000) { toast("That is a lot of cells for one go. Select fewer rows."); return null; }
    }
    if (["insights", "smartart"].includes(task) && !cells) { toast("There is nothing in this sheet to read yet."); return null; }
    setBusy(true);
    setAnswer(null);
    try {
      const result = await call({ data: { task, request: words.slice(0, 2000), title: String(title || "").slice(0, 300), cells: cells.slice(0, 24000) } });
      if (task === "smartart") return result.rows.filter((row) => row[0]).slice(0, 12).map(([t, d]) => ({ t, ...(d ? { d } : {}) }));
      if (before && (result.rows.length !== before.length || result.rows.some((row) => row.length !== before[0].length))) throw new Error("shape");
      if (!result.reply && !result.formula && !result.rows.length) throw new Error("empty");
      setAnswer({ ...result, before, at: { r: area.r1, c: area.c1, sheet: index } });
      return result;
    } catch (error) {
      toast.error(/quota|neuron|limit|429|allocation/i.test(String(error?.message)) ? "The AI allowance for today is used up. Try again tomorrow." : "The assistant couldn't finish that. Try again.");
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { busy, answer, run, clear: () => setAnswer(null) };
}
