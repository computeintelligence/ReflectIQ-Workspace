import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { Input } from "@/components/ui/input";
import { clockLabel } from "@/lib/meet";
import { cn } from "@/lib/utils";

// The meeting chat. Messages travel over the room's realtime channel, so the
// other people on the link see them as they are sent.
export default function ChatPanel({ messages, onSend }) {
  const [draft, setDraft] = useState("");
  const listRef = useRef(null);

  useEffect(() => {
    const node = listRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages.length]);

  const submit = (event) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onSend(text);
    setDraft("");
  };

  return (
    <section className="flex min-h-[260px] flex-1 flex-col rounded-2xl border border-line bg-surface shadow-soft">
      <header className="px-3.5 pb-1.5 pt-3">
        <h2 className="text-[13px] font-semibold text-ink">Message</h2>
      </header>

      <div ref={listRef} className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-2">
        {messages.length === 0 ? (
          <p className="px-1 py-6 text-center text-[11.5px] leading-relaxed text-ink-muted">
            No messages yet. Say hello — everyone on this link sees it here.
          </p>
        ) : null}

        {messages.map((message) => (
          <div key={message.id} className={cn("flex flex-col", message.self ? "items-end" : "items-start")}>
            <span className="mb-0.5 px-1 text-[10.5px] text-ink-muted">
              {message.self ? "You" : message.author} · {clockLabel(message.at)}
            </span>
            <p
              className={cn(
                "max-w-[85%] whitespace-pre-wrap break-words px-3 py-2 text-[12.5px] leading-snug",
                message.self
                  ? "rounded-2xl rounded-tr-md bg-primary text-white"
                  : "rounded-2xl rounded-tl-md bg-muted text-ink"
              )}
            >
              {message.body}
            </p>
          </div>
        ))}
      </div>

      <form onSubmit={submit} className="flex items-center gap-2 border-t border-line p-2.5">
        <Input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Type a Message"
          aria-label="Message"
          className="h-9 rounded-xl border-line bg-canvas/60 text-[12.5px]"
        />
        <button
          type="submit"
          aria-label="Send message"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-white transition-colors hover:bg-brand-blue"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
