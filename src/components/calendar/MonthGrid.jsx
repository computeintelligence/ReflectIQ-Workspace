import { WEEKDAYS, eventStart, formatEventTime, sameDay } from "@/lib/mail-calendar";
import { cn } from "@/lib/utils";

// The month as a grid: six weeks of days, each holding the events that start on
// it. A day can be clicked to add something to it, an event to open it.
export default function MonthGrid({ days, cursor, eventsByDay, onSelectDay, onSelectEvent }) {
  const today = new Date();

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-auto p-2 sm:p-4 md:px-6 md:pb-6">
      <div className="flex shrink-0 grow flex-col overflow-hidden rounded-3xl bg-surface/70 shadow-soft ring-1 ring-line/70">
        <div className="grid grid-cols-7 border-b border-line/70">
          {WEEKDAYS.map((label) => (
            <div
              key={label}
              className="px-1 py-2.5 text-center text-[10.5px] font-medium text-ink-muted"
            >
              <span className="hidden sm:inline">{label}</span>
              <span className="sm:hidden">{label[0]}</span>
            </div>
          ))}
        </div>

        <div className="grid min-h-[420px] grow grid-cols-7 grid-rows-6">
          {days.map((day) => {
            const key = `${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`;
            const items = eventsByDay.get(key) || [];
            const outside = day.getMonth() !== cursor.getMonth();
            const isToday = sameDay(day, today);
            return (
              <div
                key={key}
                className={cn(
                  "min-w-0 border-b border-r border-line/60 p-1 [&:nth-child(7n)]:border-r-0 [&:nth-child(n+36)]:border-b-0",
                  outside ? "bg-canvas/50" : "bg-surface/70"
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelectDay(day)}
                  aria-label={`Add an event on ${day.toDateString()}`}
                  className="flex w-full items-center justify-between rounded-full px-0.5 py-0.5 text-left transition-colors hover:bg-canvas"
                >
                  <span
                    className={cn(
                      "grid h-6 min-w-6 place-items-center rounded-full px-1 text-[11.5px] font-medium",
                      isToday ? "bg-ink text-surface" : outside ? "text-ink-muted/70" : "text-ink"
                    )}
                  >
                    {day.getDate()}
                  </span>
                  {items.length > 0 && (
                    <span className="text-[10px] font-medium text-ink-muted">{items.length}</span>
                  )}
                </button>

                <ul className="mt-0.5 space-y-0.5">
                  {items.slice(0, 2).map((event) => (
                    <li key={event.id}>
                      <button
                        type="button"
                        onClick={() => onSelectEvent(event)}
                        title={`${formatEventTime(event)} · ${event.title}`}
                        className="flex w-full min-w-0 items-center gap-1 rounded-full bg-brand-violet/[0.08] px-1 py-0.5 text-left transition-colors hover:bg-brand-violet/15"
                      >
                        <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-violet" />
                        <span className="min-w-0 truncate text-[10.5px] font-medium text-ink">{event.title}</span>
                      </button>
                    </li>
                  ))}
                  {items.length > 2 && (
                    <li>
                      <button
                        type="button"
                        onClick={() => onSelectDay(day)}
                        className="px-1 text-[10px] font-medium text-ink-muted hover:text-ink"
                      >
                        +{items.length - 2} more
                      </button>
                    </li>
                  )}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// The next two months as a list, for the days a grid is too small to show.
export function AgendaList({ events, onSelectEvent, loading }) {
  if (loading) return null;
  if (!events.length) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <p className="text-[13.5px] font-medium text-ink">Nothing scheduled</p>
        <p className="mt-1 max-w-xs text-[12px] leading-relaxed text-ink-muted">
          The next two months are clear. Add an event and it shows up here and on the grid.
        </p>
      </div>
    );
  }

  const groups = new Map();
  for (const event of events) {
    const start = eventStart(event);
    if (!start) continue;
    const key = `${start.getFullYear()}-${start.getMonth()}-${start.getDate()}`;
    if (!groups.has(key)) groups.set(key, { date: start, items: [] });
    groups.get(key).items.push(event);
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 sm:px-6">
      <div className="mx-auto w-full max-w-3xl space-y-4">
        {[...groups.values()].map((group) => (
          <section key={`${group.date.getFullYear()}-${group.date.getMonth()}-${group.date.getDate()}`}>
            <h3 className="text-[13px] font-medium text-ink-muted">
              {new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" }).format(group.date)}
            </h3>
            <ul className="mt-1.5 space-y-1.5">
              {group.items.map((event) => (
                <li key={event.id}>
                  <button
                    type="button"
                    onClick={() => onSelectEvent(event)}
                    className="card-premium flex w-full items-center gap-3 px-4 py-3 text-left"
                  >
                    <span aria-hidden="true" className="h-8 w-1 shrink-0 rounded-full bg-brand-violet/60" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-ink">{event.title}</span>
                      <span className="mt-0.5 block truncate text-[11.5px] text-ink-muted">
                        {formatEventTime(event)}
                        {event.location ? ` · ${event.location}` : ""}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
