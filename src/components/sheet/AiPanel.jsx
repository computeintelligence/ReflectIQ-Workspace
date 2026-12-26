import { useState } from "react";
import { Copy, CornerDownLeft, Send } from "lucide-react";
import { toast } from "sonner";
import { field, ghost, solid } from "@/components/slides/studio/ui";
import { parseFormula } from "@/lib/sheet/engine";
import { refOf } from "@/lib/sheet/refs";
import { cn } from "@/lib/utils";

const ASKS = [["ask", "Answer a question"], ["formula", "Write a formula"], ["table", "Make a table"]];
const HINTS = { ask: "Which month had the highest costs?", formula: "Average of column C for rows where B is North", table: "A 6-month marketing budget with totals" };

// The assistant's side panel. Nothing in the sheet changes until its answer is
// put there with a button.
export default function AiPanel({ wb, ai, onRun, onFormula, onRows }) {
  const [task, setTask] = useState(ai.start || "ask");
  const [words, setWords] = useState("");
  const { answer, busy } = ai;
  const at = refOf(wb.sel.r, wb.sel.c);
  const works = answer?.formula && parseFormula(answer.formula.slice(1)).k !== "err";

  return (
    <div className="space-y-3 p-3">
      <form className="space-y-1.5" onSubmit={(event) => { event.preventDefault(); if (words.trim()) onRun(task, words.trim()); }}>
        <div className="grid grid-cols-3 gap-1" role="group" aria-label="What to do">{ASKS.map(([id, name]) => <button key={id} type="button" aria-pressed={task === id} onClick={() => setTask(id)} className={cn(ghost, "h-auto min-h-8 px-1 py-1 text-[11.5px] leading-tight", task === id && "border-[#217346] bg-[#e6f2ea]")}>{name}</button>)}</div>
        <textarea autoFocus aria-label="Your request" rows={3} maxLength={1500} value={words} placeholder={HINTS[task]} onChange={(event) => setWords(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form.requestSubmit(); } }} className={cn(field, "h-auto resize-y py-1.5")} />
        <button type="submit" disabled={busy || !words.trim()} className={cn(solid, "w-full bg-[#217346] hover:bg-[#1a5c38]")}><Send className="h-4 w-4" aria-hidden="true" />{busy ? "Working…" : "Ask"}</button>
      </form>
      <div aria-live="polite" className="space-y-3">
        {answer?.reply && <p className="whitespace-pre-wrap break-words leading-relaxed">{answer.reply}</p>}
        {answer?.formula && (
          <div className="space-y-1.5">
            <p className="break-words rounded border border-[#d5dae3] bg-[#f6f7fa] p-2 font-mono text-[12px]">{answer.formula}</p>
            {works ? <button type="button" className={cn(ghost, "w-full")} onClick={() => onFormula(answer.formula)}><CornerDownLeft className="h-4 w-4" aria-hidden="true" />Put it in {at}</button> : <p className="text-[12px] text-[#b42318]">This formula doesn&apos;t work here. Ask again with more detail.</p>}
          </div>
        )}
        {answer?.rows?.length > 0 && (
          <div className="space-y-1.5">
            <div className="max-h-[260px] overflow-auto rounded border border-[#d5dae3]"><table className="w-full border-collapse text-[11.5px]"><tbody>{answer.rows.slice(0, 40).map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j} className={cn("whitespace-nowrap border border-[#e7e9ee] px-1.5 py-1", answer.before && answer.before[i]?.[j] !== cell && "bg-[#fef3c7]")}>{cell}</td>)}</tr>)}</tbody></table></div>
            {answer.before && <p className="text-[12px] text-[#4b5262]">Changed cells are highlighted.</p>}
            <button type="button" className={cn(solid, "w-full bg-[#217346] hover:bg-[#1a5c38]")} onClick={() => onRows(answer)}>{answer.before ? "Use the cleaned cells" : `Put the table at ${at}`}</button>
          </div>
        )}
        {answer?.reply && <button type="button" className={cn(ghost, "w-full")} onClick={() => navigator.clipboard.writeText(answer.reply).then(() => toast("Copied"), () => toast("Your browser blocked the clipboard"))}><Copy className="h-4 w-4" aria-hidden="true" />Copy the answer</button>}
      </div>
    </div>
  );
}
