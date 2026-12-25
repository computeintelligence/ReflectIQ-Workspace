import { Link } from "@tanstack/react-router";
import { ArrowLeft, ChevronLeft, ChevronRight, Loader2, Plus, RefreshCw } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import IntegrationLogo from "@/components/integrations/IntegrationLogo";
import { formatMonth } from "@/lib/mail-calendar";
import { cn } from "@/lib/utils";

// The calendar window's own bar: which connected calendar app and which calendar
// inside it, the month stepper and the two views. No workspace chrome behind it.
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
    <header className="shrink-0 border-b border-line bg-surface">
      <div className="flex h-14 items-center gap-2 px-3 sm:px-4">
        <Link
          to="/home"
          aria-label="Back to the workspace"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
        >
          <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
        </Link>
        <BrandLogo size={24} className="hidden sm:inline-flex" />
        <span className="text-[15px] font-bold tracking-tight text-ink">Calendar</span>

        <div className="ml-auto flex items-center gap-1.5">
          {account && (
            <div className="hidden items-center gap-2 rounded-lg border border-line bg-canvas/60 py-1 pl-1.5 pr-1 sm:flex">
              <IntegrationLogo app={account} className="h-6 w-6 rounded-md border-0 bg-transparent" imageClassName="h-4 w-4" />
              <select
                value={account.toolkit}
                onChange={(event) => onAccount(event.target.value)}
                aria-label="Calendar app"
                className="h-6 max-w-[140px] cursor-pointer bg-transparent text-[12.5px] font-medium text-ink outline-none"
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
            <div className="hidden items-center gap-2 rounded-lg border border-line bg-canvas/60 py-1 pl-2 pr-1 md:flex">
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full bg-brand-violet"
              />
              <select
                value={calendarId}
                onChange={(event) => onCalendar(event.target.value)}
                aria-label="Calendar"
                className="h-6 max-w-[170px] cursor-pointer bg-transparent text-[12.5px] font-medium text-ink outline-none"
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
            className="grid h-9 w-9 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
          >
            <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh this calendar"
            className="grid h-9 w-9 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
          >
            <RefreshCw className={cn("h-[17px] w-[17px]", loading && "animate-spin")} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onNewEvent}
            aria-label="New event"
            className="btn-brand inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold sm:px-3"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">New event</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-line px-3 py-2 sm:px-4">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onStep(-1)}
            aria-label="Previous month"
            className="grid h-8 w-8 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onToday}
            className="h-8 rounded-lg border border-line px-2.5 text-[12.5px] font-medium text-ink transition-colors hover:bg-canvas"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => onStep(1)}
            aria-label="Next month"
            className="grid h-8 w-8 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <h2 aria-live="polite" className="text-[14px] font-bold text-ink">
          {formatMonth(cursor)}
        </h2>

        <div className="ml-auto flex items-center gap-1 rounded-lg border border-line bg-canvas/60 p-0.5">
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
                "rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors",
                view === option.id ? "bg-surface text-ink shadow-sm" : "text-ink-muted hover:text-ink"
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
