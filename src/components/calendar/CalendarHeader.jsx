import { ChevronLeft, ChevronRight, Loader2, Plus, RefreshCw } from "lucide-react";
import IntegrationLogo from "@/components/integrations/IntegrationLogo";
import { formatMonth } from "@/lib/mail-calendar";
import { cn } from "@/lib/utils";

// The calendar window's own bar: which connected calendar app and which calendar
// inside it, the month stepper and the two views. It sits inside the workspace frame.
export default function CalendarHeader({
  accounts,
  account,
  onAccount,
  calendars,
  calendarId,
  onCalendar,
  view,
  onView,
  cursor,
  onStep,
  onToday,
  onNewEvent,
  onRefresh,
  loading,
  onAddAccount,
}) {
  return (
    <header className="shrink-0 border-b border-line/70">
      <div className="flex h-14 items-center gap-3 px-4 md:h-[72px] md:px-6">
        <h1 className="shrink-0 text-[20px] font-medium tracking-[-0.02em] text-ink">Calendar</h1>

        <div className="ml-auto flex min-w-0 items-center gap-2">
          {account && (
            <div className="hidden h-9 min-w-0 items-center gap-2 rounded-full bg-surface pl-3 pr-2 shadow-soft ring-1 ring-line/70 sm:flex">
              <IntegrationLogo app={account} className="h-6 w-6 rounded-md border-0 bg-transparent" imageClassName="h-4 w-4" />
              <select
                value={account.toolkit}
                onChange={(event) => onAccount(event.target.value)}
                aria-label="Calendar app"
                className="h-6 min-w-0 max-w-[140px] cursor-pointer truncate bg-transparent text-[12.5px] font-medium text-ink outline-none"
              >
                {accounts.map((item) => (
                  <option key={item.id} value={item.toolkit}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {account && calendars.length > 0 && (
            <div className="hidden h-9 min-w-0 items-center gap-2 rounded-full bg-surface pl-3 pr-2 shadow-soft ring-1 ring-line/70 md:flex">
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full bg-brand-violet"
              />
              <select
                value={calendarId}
                onChange={(event) => onCalendar(event.target.value)}
                aria-label="Calendar"
                className="h-6 min-w-0 max-w-[170px] cursor-pointer truncate bg-transparent text-[12.5px] font-medium text-ink outline-none"
              >
                {calendars.map((calendar) => (
                  <option key={calendar.id} value={calendar.id}>
                    {calendar.name}
                    {calendar.primary ? " (primary)" : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={onAddAccount}
            aria-label="Connect another calendar app"
            className="round-button h-9 w-9"
          >
            <Plus className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh this calendar"
            className="round-button h-9 w-9"
          >
            <RefreshCw className={cn("h-[17px] w-[17px]", loading && "animate-spin")} strokeWidth={1.6} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onNewEvent}
            aria-label="New event"
            className="btn-brand inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium sm:px-4"
          >
            <Plus className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
            <span className="hidden sm:inline">New event</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 px-4 pb-3 md:px-6">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onStep(-1)}
            aria-label="Previous month"
            className="round-button h-8 w-8"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onToday}
            className="h-8 rounded-full border border-line bg-surface px-3.5 text-[12.5px] font-medium text-ink transition-colors hover:bg-canvas"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => onStep(1)}
            aria-label="Next month"
            className="round-button h-8 w-8"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>

        <h2 aria-live="polite" className="text-[15px] font-medium tracking-tight text-ink">
          {formatMonth(cursor)}
        </h2>

        <div className="ml-auto flex items-center gap-1 rounded-full bg-canvas p-1 ring-1 ring-line/60">
          {[
            { id: "month", label: "Month" },
            { id: "agenda", label: "Agenda" },
          ].map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => onView(option.id)}
              aria-current={view === option.id ? "true" : undefined}
              className={cn(
                "rounded-full px-3.5 py-1 text-[12.5px] font-medium transition-colors",
                view === option.id ? "bg-surface text-ink shadow-soft" : "text-ink-muted hover:text-ink"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-ink-muted" aria-hidden="true" />}
      </div>
    </header>
  );
}
