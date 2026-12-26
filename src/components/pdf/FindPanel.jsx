import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const FIELD = "h-10 w-full rounded-xl border border-line bg-surface px-3 text-[13.5px] text-ink outline-none focus:border-brand-violet/50";

export default function FindPanel({ doc, stamp, onClose, onGo, onReplace }) {
  const [find, setFind] = useState("");
  const [swap, setSwap] = useState("");
  const [matchCase, setMatchCase] = useState(false);
  const [found, setFound] = useState([]);
  const [busy, setBusy] = useState(false);

  // Waits for a pause in the typing: a long file is read page by page.
  useEffect(() => {
    const timer = setTimeout(() => setFound(doc.doc ? doc.search(find.trim(), matchCase) : []), 250);
    return () => clearTimeout(timer);
  }, [doc, find, matchCase, stamp]);

  const replace = async () => {
    setBusy(true);
    const count = await onReplace(find.trim(), swap, matchCase);
    setBusy(false);
    if (count !== undefined) toast.success(count ? `Replaced ${count} ${count === 1 ? "match" : "matches"}` : "Nothing to replace");
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="space-y-2.5 border-b border-line p-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-bold text-ink">Find and replace</h2>
          <button type="button" onClick={onClose} aria-label="Close find" className="grid h-8 w-8 place-items-center rounded-lg text-ink-muted hover:bg-canvas hover:text-ink"><X className="h-4 w-4" aria-hidden="true" /></button>
        </div>
        <input autoFocus value={find} onChange={(event) => setFind(event.target.value)} placeholder="Find" aria-label="Find" className={FIELD} />
        <input value={swap} onChange={(event) => setSwap(event.target.value)} placeholder="Replace with" aria-label="Replace with" className={FIELD} />
        <label className="flex items-center gap-2 text-[13px] text-ink"><input type="checkbox" checked={matchCase} onChange={(event) => setMatchCase(event.target.checked)} className="h-4 w-4 accent-[hsl(var(--brand-violet))]" />Match capital letters</label>
        <Button onClick={replace} disabled={busy || !found.length} className="btn-brand h-10 w-full rounded-full">{busy ? "Replacing…" : "Replace all"}</Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {find.trim() ? (
          <p className="px-2 py-1.5 text-[12.5px] text-ink-muted">{found.length ? `Found on ${found.length} ${found.length === 1 ? "line" : "lines"}` : "No matches"}</p>
        ) : (
          <p className="px-2 py-8 text-center text-[13px] text-ink-muted"><Search className="mx-auto mb-2 h-5 w-5" aria-hidden="true" />Matches are listed here.</p>
        )}
        {found.slice(0, 200).map((item) => (
          <button key={`${item.page}-${item.id}`} type="button" onClick={() => onGo(item)} className="block w-full rounded-lg px-2 py-2 text-left hover:bg-canvas">
            <span className="line-clamp-2 text-[13px] text-ink">{item.text}</span>
            <span className="text-[12px] text-ink-muted">Page {item.page + 1}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
