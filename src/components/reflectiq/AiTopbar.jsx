import { useNavigate } from "@tanstack/react-router";
import AiMark from "@/components/reflectiq/AiMark";
import { ChevronDown, History, MessageSquarePlus, Plug, Snowflake } from "lucide-react";
import { useReflectIQ } from "@/components/reflectiq/reflectiq-context";
import { useShell } from "@/components/shell/ShellContext";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

// The assistant page's bar: its own small menu, the page's name, a fresh chat.
export default function AiTopbar({ onNewChat }) {
  const navigate = useNavigate();
  const { openRecent } = useShell();
  const { busy, composing } = useReflectIQ();
  return (
    <header className="grid h-16 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 md:h-[78px] md:pl-8 md:pr-6">
      <DropdownMenu>
        <DropdownMenuTrigger className="flex h-9 items-center gap-1.5 justify-self-start rounded-full text-[12.5px] text-ink-muted hover:text-ink">
          <Snowflake className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
          Assistant
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-52 rounded-2xl p-1.5">
          <DropdownMenuItem onSelect={onNewChat}><MessageSquarePlus className="mr-2 h-4 w-4" aria-hidden="true" />New chat</DropdownMenuItem>
          <DropdownMenuItem onSelect={openRecent}><History className="mr-2 h-4 w-4" aria-hidden="true" />Recent chats</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => navigate({ to: "/integrations" })}><Plug className="mr-2 h-4 w-4" aria-hidden="true" />Connected apps</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <p className="text-[12.5px] font-medium text-ink">Daily ReflectIQ</p>
      <button type="button" onClick={onNewChat} disabled={busy || composing} className="btn-brand inline-flex h-9 items-center gap-2 justify-self-end rounded-full px-3.5 text-[12.5px] disabled:opacity-50">
        <AiMark className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
        New chat
      </button>
    </header>
  );
}
