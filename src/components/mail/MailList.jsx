import { Loader2, MailOpen } from "lucide-react";
import { formatMailDate, initials, senderName } from "@/lib/mail-calendar";
import { cn } from "@/lib/utils";

// The mailbox itself: one row per message, the unread ones marked, the open one
// highlighted. Older pages arrive through "Load more".
export default function MailList({
  messages,
  selectedId,
  onSelect,
  loading,
  error,
  nextPageToken,
  onMore,
  loadingMore,
  folderLabel,
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
        <h2 className="text-[12.5px] font-semibold uppercase tracking-wide text-ink-muted">{folderLabel}</h2>
        <span className="text-[11.5px] text-ink-muted">
          {loading ? "Checking…" : `${messages.length} message${messages.length === 1 ? "" : "s"}`}
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {loading && (
          <div className="flex items-center gap-2 px-4 py-6 text-[13px] text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Reading your mailbox…
          </div>
        )}

        {!loading && error && (
          <p className="m-3 rounded-xl border border-line bg-canvas/70 p-3 text-[12.5px] leading-relaxed text-ink-muted">
            {error}
          </p>
        )}

        {!loading && !error && messages.length === 0 && (
          <div className="px-4 py-12 text-center">
            <MailOpen className="mx-auto h-7 w-7 text-ink-muted/60" aria-hidden="true" />
            <p className="mt-3 text-[13px] font-semibold text-ink">Nothing here</p>
            <p className="mt-1 text-[12px] text-ink-muted">
              This view is empty. Try another folder, or search for something else.
            </p>
          </div>
        )}

        {!loading && !error && messages.length > 0 && (
          <ul>
            {messages.map((message) => {
              const active = message.id === selectedId;
              const name = senderName(message.from);
              return (
                <li key={message.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(message)}
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "flex w-full gap-3 border-b border-line/70 px-4 py-3 text-left transition-colors",
                      active ? "bg-brand-violet/[0.07]" : "hover:bg-canvas/60"
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-[11px] font-bold",
                        message.unread ? "bg-brand-violet/15 text-brand-violet" : "bg-canvas text-ink-muted"
                      )}
                    >
                      {initials(name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span
                          className={cn(
                            "min-w-0 flex-1 truncate text-[13px]",
                            message.unread ? "font-bold text-ink" : "font-medium text-ink/90"
                          )}
                        >
                          {name}
                        </span>
                        <span className="shrink-0 text-[11px] text-ink-muted">{formatMailDate(message.date)}</span>
                      </span>
                      <span
                        className={cn(
                          "mt-0.5 block truncate text-[12.5px]",
                          message.unread ? "font-semibold text-ink" : "text-ink/80"
                        )}
                      >
                        {message.subject}
                      </span>
                      <span className="mt-0.5 block truncate text-[11.5px] text-ink-muted">{message.snippet}</span>
                    </span>
                    {message.unread && (
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand-violet" aria-label="Unread" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {!loading && !error && nextPageToken && (
          <div className="p-3">
            <button
              type="button"
              onClick={onMore}
              disabled={loadingMore}
              className="w-full rounded-xl border border-line bg-surface py-2 text-[12.5px] font-semibold text-ink transition-colors hover:bg-canvas disabled:opacity-60"
            >
              {loadingMore ? "Loading…" : "Load more"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
