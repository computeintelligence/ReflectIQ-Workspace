import { Link } from "@tanstack/react-router";
import { History, MessageSquarePlus, Sparkles, X } from "lucide-react";
import ChatHistory from "@/components/reflectiq/ChatHistory";
import { useIsMobile } from "@/hooks/use-mobile";

// Previous conversations, inside the assistant page itself: a column beside the
// chat on a wide screen, a drawer over it on a phone — the way a modern
// assistant keeps its history one tap away instead of in a separate window.
export default function AiHistoryPanel({ onClose, onNewChat }) {
  const isMobile = useIsMobile();

  return (
    <>
      <button
        type="button"
        aria-label="Close previous chats"
        onClick={onClose}
        className="absolute inset-0 z-30 bg-ink/25 backdrop-blur-[1px] md:hidden"
      />
      <aside
        aria-label="Previous chats"
        className="absolute inset-y-0 left-0 z-40 flex w-[86%] max-w-[320px] flex-col border-r border-line bg-surface shadow-[0_24px_60px_-30px_rgba(35,38,90,0.55)] md:relative md:inset-auto md:z-auto md:w-[272px] md:max-w-none md:shrink-0 md:shadow-none"
      >
        <div className="flex shrink-0 items-center gap-1 px-3 pb-1 pt-3">
          <History className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.7} aria-hidden="true" />
          <p className="min-w-0 flex-1 truncate px-1 text-[13px] font-medium text-ink">Previous chats</p>
          <button
            type="button"
            onClick={onNewChat}
            aria-label="Start a new chat"
            title="New chat"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
          >
            <MessageSquarePlus className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close previous chats"
            title="Close"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
          >
            <X className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4 pt-1">
          <ChatHistory onOpened={() => isMobile && onClose()} />
        </div>

        <div className="shrink-0 border-t border-line/70 p-2">
          <Link
            to="/billing"
            className="flex h-9 items-center justify-center gap-1.5 rounded-full bg-canvas text-[12px] font-medium text-ink ring-1 ring-line/70 transition-colors hover:bg-muted/70"
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
            Upgrade plan
          </Link>
        </div>
      </aside>
    </>
  );
}
