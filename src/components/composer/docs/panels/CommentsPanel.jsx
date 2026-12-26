import { useEffect, useState } from "react";
import { Check, MessageSquarePlus, RotateCcw, Trash2 } from "lucide-react";
import { field, ghost, solid } from "@/components/slides/studio/ui";
import { cn } from "@/lib/utils";

const when = (at) => new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const Said = ({ by, at, text }) => (
  <div>
    <p className="text-[11.5px] text-[#666]"><b className="text-[#262626]">{by}</b> · {when(at)}</p>
    <p className="whitespace-pre-wrap break-words">{text}</p>
  </div>
);

export default function CommentsPanel({ comments, active, draft, quote, author, onAdd, onUpdate, onJump }) {
  const [text, setText] = useState("");
  const [reply, setReply] = useState("");
  const [done, setDone] = useState(false);
  useEffect(() => setReply(""), [active]);
  const now = () => ({ by: author, at: new Date().toISOString() });
  const shown = comments.filter((item) => Boolean(item.thread.done) === done);

  return (
    <div className="space-y-2.5 p-3">
      <form className="space-y-1.5" onSubmit={(event) => { event.preventDefault(); if (onAdd({ text: text.trim(), replies: [], ...now() })) setText(""); }}>
        {quote ? <p className="line-clamp-2 border-l-2 border-[#f0b429] pl-2 text-[12px] text-[#666]">{quote}</p> : <p className="text-[12px] text-[#666]">Select the words you want to comment on.</p>}
        <textarea key={draft} autoFocus={Boolean(quote)} aria-label="New comment" value={text} onChange={(event) => setText(event.target.value)} maxLength={2000} rows={2} placeholder="Write a comment" className={cn(field, "h-auto resize-y py-1.5")} />
        <button type="submit" disabled={!text.trim() || !quote} className={cn(solid, "w-full bg-[#2f5fb8] hover:bg-[#264e9b]")}><MessageSquarePlus className="h-4 w-4" aria-hidden="true" />Add comment</button>
      </form>
      <div className="grid grid-cols-2 gap-1" role="group" aria-label="Show comments">
        {[[false, "Open"], [true, "Resolved"]].map(([value, label]) => <button key={label} type="button" aria-pressed={done === value} onClick={() => setDone(value)} className={cn(ghost, "h-7", done === value && "border-[#2f5fb8] bg-[#eaf0fb]")}>{label} ({comments.filter((item) => Boolean(item.thread.done) === value).length})</button>)}
      </div>
      {!shown.length && <p className="py-3 text-center text-[#666]">{done ? "Nothing resolved yet." : "No open comments."}</p>}
      {shown.map(({ id, thread, quote: words }) => (
        <article key={id} className={cn("space-y-1.5 rounded-lg border p-2", id === active ? "border-[#f0b429] bg-[#fffaf0]" : "border-[#e2e5ec]")}>
          <button type="button" onClick={() => onJump(id)} className="line-clamp-2 w-full border-l-2 border-[#f0b429] pl-2 text-left text-[12px] text-[#666] hover:underline">{words}</button>
          <Said {...thread} />
          {(thread.replies || []).map((item, i) => <div key={i} className="border-l border-[#e2e5ec] pl-2"><Said {...item} /></div>)}
          {id === active && !thread.done && (
            <form className="flex gap-1" onSubmit={(event) => { event.preventDefault(); if (!reply.trim()) return; const next = { text: reply.trim(), ...now() }; onUpdate(id, (old) => ({ ...old, replies: [...(old.replies || []), next] })); setReply(""); }}>
              <input aria-label="Reply" value={reply} onChange={(event) => setReply(event.target.value)} maxLength={2000} placeholder="Reply" className={field} />
              <button type="submit" className={ghost}>Send</button>
            </form>
          )}
          <div className="flex gap-1">
            <button type="button" className={cn(ghost, "h-7 px-2 text-[12px]")} onClick={() => onUpdate(id, (old) => ({ ...old, done: !old.done }))}>{thread.done ? <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> : <Check className="h-3.5 w-3.5" aria-hidden="true" />}{thread.done ? "Reopen" : "Resolve"}</button>
            <button type="button" aria-label="Delete comment" className={cn(ghost, "h-7 px-2")} onClick={() => onUpdate(id, () => null)}><Trash2 className="h-3.5 w-3.5" aria-hidden="true" /></button>
          </div>
        </article>
      ))}
    </div>
  );
}
