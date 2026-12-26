import { useEffect, useRef, useState } from "react";
import { MessageSquare, Send, X } from "lucide-react";
import { CHAT_LIMIT } from "@/hooks/useMeetRoom";
import { clockLabel } from "@/lib/meet";

// The one panel open beside the stage; a full-height sheet on a phone.
export function RoomPanel({ title, onClose, children }) {
  return (
    <aside
      aria-label={title}
      className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-surface text-ink md:static md:z-auto md:w-[320px] md:shrink-0 md:rounded-2xl xl:w-[360px]"
    >
      <header className="flex items-center justify-between py-2.5 pl-4 pr-2.5">
        <h2 className="text-[16px] font-semibold">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${title.toLowerCase()}`}
          className="grid h-10 w-10 place-items-center rounded-full text-ink-muted outline-none transition-colors hover:bg-canvas hover:text-ink focus-visible:ring-2 focus-visible:ring-primary"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </aside>
  );
}

// Text only: links become anchors, everything else is rendered as plain text.
function MessageText({ text }) {
  return text.split(/(https?:\/\/[^\s<>"]+)/g).map((part, index) =>
    index % 2 ? (
      <a
        key={index}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className="break-all text-primary underline underline-offset-2"
      >
        {part}
      </a>
    ) : (
      part
    )
  );
}

export function ChatPanel({ messages, onSend }) {
  const [draft, setDraft] = useState("");
  const listRef = useRef(null);

  useEffect(() => {
    const node = listRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages.length]);

  const submit = (event) => {
    event?.preventDefault();
    if (!draft.trim()) return;
    onSend(draft);
    setDraft("");
  };

  return (
    <>
      <div ref={listRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-2" aria-live="polite">
        {messages.length ? (
          messages.map((message) => (
            <div key={message.id}>
              <p className="flex items-baseline gap-2 text-[12px]">
                <span className="truncate font-semibold text-ink">{message.self ? "You" : message.name}</span>
                <span className="shrink-0 text-ink-muted">{clockLabel(message.at)}</span>
              </p>
              <p className="mt-0.5 whitespace-pre-wrap break-words text-[14px] leading-snug text-ink">
                <MessageText text={message.text} />
              </p>
            </div>
          ))
        ) : (
          <div className="grid h-full place-items-center text-center text-[13px] text-ink-muted">
            <div>
              <MessageSquare className="mx-auto mb-2 h-6 w-6" aria-hidden="true" />
              Messages are seen by people in the call now, and are not kept afterwards.
            </div>
          </div>
        )}
      </div>
      <form onSubmit={submit} className="flex items-end gap-2 border-t border-line p-3">
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) submit(event);
          }}
          maxLength={CHAT_LIMIT}
          rows={2}
          aria-label="Message everyone"
          placeholder="Message everyone"
          className="max-h-32 min-w-0 flex-1 resize-none rounded-xl border border-line bg-canvas px-3 py-2 text-[14px] text-ink outline-none placeholder:text-ink-muted focus-visible:ring-2 focus-visible:ring-primary"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          aria-label="Send message"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-40"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </>
  );
}
