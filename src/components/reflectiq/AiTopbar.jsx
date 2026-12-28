import { useNavigate } from "@tanstack/react-router";
import { ChevronDown, History, MessageSquarePlus, Plug, Snowflake } from "lucide-react";
import AiMark from "@/components/reflectiq/AiMark";
import { useReflectIQ } from "@/components/reflectiq/reflectiq-context";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

// The assistant page's bar: its own small menu, the page's name, the way back to
// previous chats and a fresh chat. Upgrade and the credits left sit under the
// message box, where a request is actually started.
export default function AiTopbar({ onNewChat, onOpenHistory, historyOpen }) {
  const navigate = useNavigate();
  const { busy, composing } = useReflectIQ();

  return (
    <header className="grid h-14 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 sm:h-16 md:h-[78px] md:pl-8 md:pr-6">
      <DropdownMenu>
        <DropdownMenuTrigger className="flex h-9 items-center gap-1.5 justify-self-start rounded-full text-[12.5px] text-ink-muted hover:text-ink">
          <Snowflake className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
          Assistant
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-52 rounded-2xl p-1.5">
          <DropdownMenuItem onSelect={onNewChat}><MessageSquarePlus className="mr-2 h-4 w-4" aria-hidden="true" />New chat</DropdownMenuItem>
          <DropdownMenuItem onSelect={onOpenHistory}><History className="mr-2 h-4 w-4" aria-hidden="true" />Previous chats</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => navigate({ to: "/integrations" })}><Plug className="mr-2 h-4 w-4" aria-hidden="true" />Connected apps</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <p className="hidden truncate text-[12.5px] font-medium text-ink sm:block">Daily ReflectIQ</p>

      <div className="flex items-center gap-1.5 justify-self-end">
        <button
          type="button"
          onClick={onOpenHistory}
          aria-label="Previous chats"
          aria-pressed={Boolean(historyOpen)}
          title="Previous chats"
          className={cn(
            "grid h-9 w-9 place-items-center rounded-full ring-1 transition-colors",
            historyOpen ? "bg-canvas text-ink ring-ink/20" : "text-ink-muted ring-line/70 hover:text-ink"
          )}
        >
          <History className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
        </button>
        <button type="button" onClick={onNewChat} disabled={busy || composing} className="btn-brand inline-flex h-9 items-center gap-2 rounded-full px-3 text-[12.5px] disabled:opacity-50 sm:px-3.5">
          <AiMark className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
          New chat
        </button>
      </div>
    </header>
  );
}
