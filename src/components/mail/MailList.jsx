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
      <div className="flex items-center justify-between gap-2 px-5 pb-2 pt-4">
        <h2 className="text-[15px] font-medium tracking-tight text-ink">{folderLabel}</h2>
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
          <p className="m-3 rounded-2xl bg-canvas/70 ring-1 ring-line/60 p-3 text-[12.5px] leading-relaxed text-ink-muted">
            {error}
          </p>
        )}

        {!loading && !error && messages.length === 0 && (
          <div className="px-4 py-12 text-center">
            <MailOpen className="mx-auto h-7 w-7 text-ink-muted/60" strokeWidth={1.6} aria-hidden="true" />
            <p className="mt-3 text-[13px] font-medium text-ink">Nothing here</p>
            <p className="mt-1 text-[12px] text-ink-muted">
              This view is empty. Try another folder, or search for something else.
            </p>
          </div>
        )}

        {!loading && !error && messages.length > 0 && (
          <ul className="space-y-0.5 px-2 pb-2">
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
                      "flex w-full gap-3 rounded-2xl px-3 py-3 text-left transition-colors",
                      active ? "bg-surface shadow-soft ring-1 ring-line/70" : "hover:bg-surface/70"
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-[11px] font-medium",
                        message.unread ? "bg-brand-violet/10 text-ink" : "bg-canvas text-ink-muted"
                      )}
                    >
                      {initials(name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span
                          className={cn(
                            "min-w-0 flex-1 truncate text-[13px]",
                            message.unread ? "font-semibold text-ink" : "text-ink/90"
                          )}
                        >
                          {name}
                        </span>
                        <span className="shrink-0 text-[11px] text-ink-muted">{formatMailDate(message.date)}</span>
                      </span>
                      <span
                        className={cn(
                          "mt-0.5 block truncate text-[12.5px]",
                          message.unread ? "font-medium text-ink" : "text-ink/80"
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
              className="w-full rounded-full bg-surface py-2.5 shadow-soft ring-1 ring-line/70 text-[12.5px] font-medium text-ink transition-colors hover:bg-canvas disabled:opacity-60"
            >
              {loadingMore ? "Loading…" : "Load more"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
