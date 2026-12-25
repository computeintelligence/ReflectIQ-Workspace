import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, Download, Inbox, Loader2, Paperclip, Send } from "lucide-react";
import { mailAttachmentUrlFn } from "@/lib/mail-calendar-fns";
import { formatMailDateLong, senderEmail, senderName } from "@/lib/mail-calendar";
import MailBody from "@/components/mail/MailBody";
import WritingTools from "@/components/mail/WritingTools";
import { cn } from "@/lib/utils";

function fileSize(bytes) {
  const size = Number(bytes) || 0;
  if (!size) return "";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

// The open message: who sent it, what it says, and the box to answer it in. The
// reply goes back through the same connected app the mail arrived in.
export default function MailMessageView({ message, loading, error, onReply, sending, onBack, toolkit }) {
  const [reply, setReply] = useState("");
  const [opening, setOpening] = useState("");
  const attachmentUrl = useServerFn(mailAttachmentUrlFn);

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
  const attachments = message.attachments || [];

  const sendReply = async (event) => {
    event.preventDefault();
    if (!reply.trim()) return;
    const sent = await onReply(reply.trim());
    if (sent) setReply("");
  };

  const openAttachment = async (file) => {
    setOpening(file.id);
    try {
      const { url } = await attachmentUrl({
        data: { toolkit, messageId: message.id, attachmentId: file.id, fileName: file.filename },
      });
      window.open(url, "_blank", "noopener");
    } catch (problem) {
      toast.error(problem?.message || "That attachment couldn't be opened.");
    } finally {
      setOpening("");
    }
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
        <MailBody html={message.html} images={message.images} text={message.body || message.snippet} />

        {attachments.length > 0 && (
          <div className="mt-4 border-t border-line pt-3">
            <p className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">
              <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
              {attachments.length} {attachments.length === 1 ? "attachment" : "attachments"}
            </p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {attachments.map((file) => (
                <li key={file.id}>
                  <button
                    type="button"
                    onClick={() => openAttachment(file)}
                    disabled={opening === file.id}
                    className="inline-flex max-w-full items-center gap-2 rounded-lg border border-line bg-canvas/60 px-2.5 py-1.5 text-left text-[12px] text-ink transition-colors hover:border-brand-violet/35 hover:bg-canvas"
                  >
                    {opening === file.id ? (
                      <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
                    ) : (
                      <Download className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                    )}
                    <span className="min-w-0 truncate font-medium">{file.filename}</span>
                    {file.size > 0 && <span className="shrink-0 text-[11px] text-ink-muted">{fileSize(file.size)}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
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
        <div className="mt-2">
          <WritingTools value={reply} onChange={setReply} disabled={sending} />
        </div>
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
