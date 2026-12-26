import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ghost, solid } from "@/components/slides/studio/ui";
import { cn } from "@/lib/utils";

// LanguageTool reads the page's plain text; each finding knows where on the page
// its words are, so a fix changes those words and nothing else.
export default function GrammarPanel({ editor }) {
  const [state, setState] = useState({ busy: false, issues: null, short: false });

  const check = async () => {
    const { text, spots } = editor().plain();
    if (!text.trim()) { toast("There is no text to check yet."); return; }
    setState({ busy: true, issues: null, short: false });
    try {
      const response = await fetch("https://api.languagetool.org/v2/check", { method: "POST", body: new URLSearchParams({ text: text.slice(0, 18000), language: "auto" }) });
      if (!response.ok) throw new Error("unavailable");
      const { matches } = await response.json();
      const issues = matches.map((match, id) => {
        const spot = spots.find((item) => match.offset >= item.at && match.offset + match.length <= item.at + item.size);
        const from = spot && spot.pos + match.offset - spot.at;
        return spot && { id, from, to: from + match.length, bad: text.slice(match.offset, match.offset + match.length), message: match.message, options: match.replacements.slice(0, 4).map((item) => item.value) };
      }).filter(Boolean);
      setState({ busy: false, issues, short: text.length > 18000 });
    } catch {
      setState({ busy: false, issues: null, short: false });
      toast.error("LanguageTool didn't answer. Its free service allows a few checks a minute.");
    }
  };

  const fix = (issue, value) => {
    const done = editor().replaceAt(issue.from, issue.to, issue.bad, value);
    if (!done) toast("Those words have changed since the check.");
    const by = done ? value.length - issue.bad.length : 0;
    setState((now) => ({ ...now, issues: now.issues.filter((item) => item.id !== issue.id).map((item) => (item.from > issue.from ? { ...item, from: item.from + by, to: item.to + by } : item)) }));
  };

  return (
    <div className="space-y-2.5 p-3">
      <button type="button" className={cn(solid, "w-full bg-[#2f5fb8] hover:bg-[#264e9b]")} disabled={state.busy} onClick={check}>{state.busy && <Loader2 className="h-4 w-4 animate-spin" />}Check document</button>
      <p className="text-[11.5px] text-[#666]">Sends the text to LanguageTool's free service when you press Check.</p>
      {state.short && <p className="text-[12px]">This document is long, so the first 18,000 characters were checked.</p>}
      {state.issues && !state.issues.length && <p role="status">No issues found.</p>}
      {state.issues?.map((issue) => (
        <div key={issue.id} className="rounded-lg border border-[#e2e5ec] p-2">
          <b className="text-[#c0392b]">{issue.bad}</b>
          <p className="text-[12px]">{issue.message}</p>
          <div className="mt-1.5 flex flex-wrap gap-1">{issue.options.map((value) => <button key={value} type="button" className={cn(ghost, "h-6 px-2 text-[12px]")} onClick={() => fix(issue, value)}>{value.trim() || "Remove"}</button>)}</div>
        </div>
      ))}
    </div>
  );
}
