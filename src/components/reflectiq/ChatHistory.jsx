import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MessageSquare } from "lucide-react";
import { useReflectIQ } from "@/components/reflectiq/reflectiq-context";
import { CHATS_QUERY_KEY, listChats } from "@/lib/assistant-chats";
import { cn } from "@/lib/utils";

const DAY = 86400000;
const COLLAPSED_COUNT = 8;

// Calendar days, not elapsed hours: a chat from 11pm belongs to yesterday.
function dayGap(iso) {
  const then = new Date(iso);
  const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return Math.round((startOfDay(new Date()) - startOfDay(then)) / DAY);
}

function groupLabel(chat) {
  const gap = dayGap(chat.updated_date);
  if (gap <= 0) return "Today";
  if (gap === 1) return "Yesterday";
  return gap < 7 ? "Previous 7 days" : "Earlier";
}

// Chats arrive newest first, so each group's entries are already in order.
function groupByDay(chats) {
  const groups = new Map();
  for (const chat of chats) {
    const label = groupLabel(chat);
    groups.set(label, [...(groups.get(label) || []), chat]);
  }
  return [...groups];
}

// The person's previous conversations. Picking one brings it back to continue.
export default function ChatHistory({ onOpened }) {
  const { chatId, openChat, busy, composing } = useReflectIQ();
  const [expanded, setExpanded] = useState(false);
  const { data: chats, isPending, isError, refetch } = useQuery({ queryKey: CHATS_QUERY_KEY, queryFn: listChats });

  if (isPending) return <p className="px-2 text-[11px] text-ink-muted">Loading your chats…</p>;

  if (isError) {
    return (
      <p className="px-2 text-[11px] text-ink-muted">
        We couldn't load your chats.{" "}
        <button type="button" onClick={() => refetch()} className="font-semibold text-ink underline">
          Try again
        </button>
      </p>
    );
  }

  if (!chats.length) {
    return (
      <p className="px-2 text-[11px] leading-relaxed text-ink-muted">No chats yet. Your conversations appear here.</p>
    );
  }

  const open = async (id) => {
    if (await openChat(id)) onOpened?.();
  };

  return (
    <div className="space-y-3">
      {groupByDay(expanded ? chats : chats.slice(0, COLLAPSED_COUNT)).map(([label, entries]) => (
        <div key={label}>
          <p className="px-2 pb-1 text-[11px] font-semibold text-ink-muted/80">{label}</p>
          <ul className="space-y-0.5">
            {entries.map((chat) => (
              <li key={chat.id}>
                <button
                  type="button"
                  onClick={() => open(chat.id)}
                  disabled={busy || composing}
                  aria-current={chat.id === chatId ? "true" : undefined}
                  title={chat.title}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] font-medium transition-colors hover:bg-canvas hover:text-ink disabled:opacity-60",
                    chat.id === chatId ? "bg-canvas text-ink" : "text-ink-muted"
                  )}
                >
                  <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{chat.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {chats.length > COLLAPSED_COUNT && (
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          className="px-2 text-[11px] font-semibold text-ink-muted transition-colors hover:text-ink"
        >
          {expanded ? "Show fewer" : `Show all ${chats.length}`}
        </button>
      )}
    </div>
  );
}
