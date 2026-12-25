import { Link } from "@tanstack/react-router";
import { ArrowLeft, History, Plus } from "lucide-react";
import { useReflectIQ } from "@/components/reflectiq/reflectiq-context";

const ICON_BUTTON =
  "grid h-9 w-9 shrink-0 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink";

// The chat window's own bar: it replaces the workspace menu, so it carries the
// way back, a fresh chat and, where the side panel is hidden, the recent chats.
export default function ChatHeader({ onNewChat, onShowHistory }) {
  const { session, busy, composing } = useReflectIQ();

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3 sm:px-4">
      <Link to="/home" aria-label="Back to the workspace" title="Back to the workspace" className={ICON_BUTTON}>
        <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
      </Link>
      <div className="min-w-0 flex-1">
        <h1 className="text-[13px] font-semibold leading-tight tracking-tight text-ink">ReflectIQ</h1>
        <p className="mt-0.5 truncate text-[11px] leading-tight text-ink-muted">
          {session?.label || "Workspace assistant"}
        </p>
      </div>
      <button
        type="button"
        onClick={onShowHistory}
        aria-label="Recent chats"
        title="Recent chats"
        className={`${ICON_BUTTON} min-[960px]:hidden`}
      >
        <History className="h-[18px] w-[18px]" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onNewChat}
        disabled={busy || composing}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-ink px-3 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        New chat
      </button>
    </header>
  );
}
