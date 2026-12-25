import { useState } from "react";
import { ArrowLeft, Inbox, Loader2, Send } from "lucide-react";
import { formatMailDateLong, senderEmail, senderName } from "@/lib/mail-calendar";
import { cn } from "@/lib/utils";

// The open message: who sent it, what it says, and the box to answer it in. The
// reply goes back through the same connected app the mail arrived in.
export default function MailMessageView({ message, loading, error, onReply, sending, onBack }) {
  const [reply, setReply] = useState("");

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center gap-2 text-[13px] text-ink-muted">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        Opening the message…
      </div>
    );
  }

  if (error) {
    return <p className="m-5 rounded-xl border border-line bg-canvas/70 p-3 text-[12.5px] text-ink-muted">{error}</p>;
  }

  if (!message) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <Inbox className="h-8 w-8 text-ink-muted/50" aria-hidden="true" />
        <p className="mt-3 text-[13.5px] font-semibold text-ink">Pick a message</p>
        <p className="mt-1 max-w-xs text-[12px] leading-relaxed text-ink-muted">
          Choose something from the list to read it here, and answer it without leaving the page.
        </p>
      </div>
    );
  }

  const name = senderName(message.from);
  const address = senderEmail(message.from);

  const sendReply = async (event) => {
    event.preventDefault();
    if (!reply.trim()) return;
    const sent = await onReply(reply.trim());
    if (sent) setReply("");
  };

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex items-start gap-3 border-b border-line px-4 py-3 sm:px-5">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to the message list"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink md:hidden"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-bold leading-snug text-ink">{message.subject}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[12px] text-ink-muted">
            <span className="font-semibold text-ink/85">{name}</span>
            {address && <span className="truncate">&lt;{address}&gt;</span>}
            <span aria-hidden="true">·</span>
            <span>{formatMailDateLong(message.date)}</span>
          </p>
          {message.to && <p className="mt-0.5 truncate text-[11.5px] text-ink-muted">To: {message.to}</p>}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
        <p className="whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-ink/90">
          {message.body || message.snippet || "This message has no text in it."}
        </p>
      </div>

      <form onSubmit={sendReply} className="shrink-0 border-t border-line bg-canvas/40 px-4 py-3 sm:px-5">
        <label htmlFor="mail-reply" className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">
          Reply to {name}
        </label>
        <textarea
          id="mail-reply"
          value={reply}
          onChange={(event) => setReply(event.target.value)}
          rows={3}
          placeholder="Write your reply…"
          className="mt-1.5 w-full resize-y rounded-xl border border-line bg-surface p-2.5 text-[13px] text-ink outline-none placeholder:text-ink-muted/80 focus:border-brand-violet/40"
        />
        <div className="mt-2 flex justify-end">
          <button
            type="submit"
            disabled={!reply.trim() || sending}
            className={cn(
              "btn-brand inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-[13px] font-semibold",
              (!reply.trim() || sending) && "opacity-60"
            )}
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
            Send reply
          </button>
        </div>
      </form>
    </div>
  );
}
