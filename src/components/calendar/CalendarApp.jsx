import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  createCalendarEvent,
  deleteCalendarEvent,
  listCalendarAccountsFn,
  listCalendarEvents,
  listCalendarList,
  updateCalendarEvent,
} from "@/lib/mail-calendar-fns";
import {
  addMonths,
  combineDateTime,
  dateValue,
  eventEnd,
  eventStart,
  localTimeZone,
  monthDays,
  timeValue,
} from "@/lib/mail-calendar";
import CalendarHeader from "@/components/calendar/CalendarHeader";
import MonthGrid, { AgendaList } from "@/components/calendar/MonthGrid";
import EventDialog from "@/components/calendar/EventDialog";
import EventDetailDialog from "@/components/calendar/EventDetailDialog";
import ConnectAppPanel from "@/components/integrations/ConnectAppPanel";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// Calendar, the whole window: a connected calendar app, one of its calendars, and
// the month or agenda built from its events — added, changed and deleted here.
export default function CalendarApp({ connected }) {
  const loadAccounts = useServerFn(listCalendarAccountsFn);
  const loadCalendars = useServerFn(listCalendarList);
  const loadEvents = useServerFn(listCalendarEvents);
  const createEvent = useServerFn(createCalendarEvent);
  const updateEvent = useServerFn(updateCalendarEvent);
  const removeEvent = useServerFn(deleteCalendarEvent);

  const api = useRef({});
  api.current = { loadAccounts, loadCalendars, loadEvents, createEvent, updateEvent, removeEvent };

  const [accounts, setAccounts] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [accountsError, setAccountsError] = useState("");
  const [toolkit, setToolkit] = useState("");
  const [calendars, setCalendars] = useState([]);
  const [calendarId, setCalendarId] = useState("");
  const [view, setView] = useState("month");
  const [cursor, setCursor] = useState(() => new Date());
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ open: false, draft: null });
  const [saving, setSaving] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [connectOpen, setConnectOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const active = accounts.filter((account) => account.status === "ACTIVE");
  const account = active.find((item) => item.toolkit === toolkit) || null;

  const refreshAccounts = useCallback(async () => {
    setAccountsLoading(true);
    try {
      const list = await api.current.loadAccounts();
      setAccounts(list);
      setAccountsError("");
      const usable = list.filter((item) => item.status === "ACTIVE");
      setToolkit((current) => (usable.some((item) => item.toolkit === current) ? current : usable[0]?.toolkit || ""));
      return list;
    } catch (problem) {
      setAccountsError(problem?.message || "We couldn't read your connected calendar apps.");
      return [];
    } finally {
      setAccountsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAccounts();
  }, [refreshAccounts]);

  useEffect(() => {
    if (!connected) return;
    toast.success("Calendar app connected.");
    refreshAccounts();
  }, [connected, refreshAccounts]);

  // Which calendars the chosen app offers — including any custom ones made in it.
  useEffect(() => {
    if (!toolkit) return undefined;
    let alive = true;
    setCalendars([]);
    setCalendarId("");
    api.current
      .loadCalendars({ data: { toolkit } })
      .then((list) => {
        if (!alive) return;
        setCalendars(list);
        const primary = list.find((calendar) => calendar.primary) || list[0];
        setCalendarId(primary?.id || "");
      })
      .catch((problem) => {
        if (!alive) return;
        setError(problem?.message || "That app didn't return its calendars.");
      });
    return () => {
      alive = false;
    };
  }, [toolkit]);

  // The window of time on screen: the visible weeks of the month, or the next two
  // months in the agenda.
  const range = useMemo(() => {
    if (view === "agenda") {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setDate(end.getDate() + 60);
      return { start, end };
    }
    const days = monthDays(cursor);
    const start = new Date(days[0]);
    start.setHours(0, 0, 0, 0);
    const end = new Date(days[days.length - 1]);
    end.setDate(end.getDate() + 1);
    return { start, end };
  }, [view, cursor]);

  useEffect(() => {
    if (!toolkit || !calendarId) return undefined;
    let alive = true;
    setLoading(true);
    setError("");
    api.current
      .loadEvents({
        data: {
          toolkit,
          calendarId,
          timeMin: range.start.toISOString(),
          timeMax: range.end.toISOString(),
        },
      })
      .then((list) => alive && setEvents(list))
      .catch((problem) => {
        if (!alive) return;
        setEvents([]);
        setError(problem?.message || "That calendar didn't return its events.");
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [toolkit, calendarId, range.start.getTime(), range.end.getTime(), reloadKey]);

  const eventsByDay = useMemo(() => {
    const map = new Map();
    for (const event of events) {
      const start = eventStart(event);
      if (!start) continue;
      const key = `${start.getFullYear()}-${start.getMonth()}-${start.getDate()}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(event);
    }
    for (const list of map.values()) {
      list.sort((a, b) => (eventStart(a)?.getTime() || 0) - (eventStart(b)?.getTime() || 0));
    }
    return map;
  }, [events]);

  const upcoming = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return events
      .filter((event) => (eventStart(event)?.getTime() || 0) >= today.getTime())
      .sort((a, b) => (eventStart(a)?.getTime() || 0) - (eventStart(b)?.getTime() || 0));
  }, [events]);

  const openCreate = (day) => {
    const date = day || new Date();
    setForm({
      open: true,
      draft: {
        title: "",
        date: dateValue(date),
        start: "09:00",
        end: "10:00",
        location: "",
        description: "",
        attendees: "",
      },
    });
  };

  const openEdit = (event) => {
    const start = eventStart(event) || new Date();
    const end = eventEnd(event) || new Date(start.getTime() + 60 * 60 * 1000);
    setDetailOpen(false);
    setForm({
      open: true,
      draft: {
        eventId: event.id,
        title: event.title,
        date: dateValue(start),
        start: timeValue(start),
        end: timeValue(end),
        location: event.location || "",
        description: event.description || "",
        attendees: (event.attendees || []).join(", "),
      },
    });
  };

  const saveEvent = async (values) => {
    const guests = String(values.attendees || "")
      .split(/[,;]/)
      .map((address) => address.trim())
      .filter(Boolean);
    const invalid = guests.filter((address) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(address));
    if (invalid.length) {
      toast.error(`Check these addresses: ${invalid.join(", ")}`);
      return;
    }

    const start = combineDateTime(values.date, values.start);
    const end = combineDateTime(values.date, values.end);
    const payload = {
      toolkit,
      calendarId,
      title: values.title,
      description: values.description || "",
      location: values.location || "",
      start: start.toISOString(),
      end: end.toISOString(),
      timeZone: localTimeZone(),
      attendees: guests,
    };

    setSaving(true);
    try {
      if (values.eventId) await api.current.updateEvent({ data: { ...payload, eventId: values.eventId } });
      else await api.current.createEvent({ data: payload });
      toast.success(values.eventId ? "Event updated." : "Event added to your calendar.");
      setForm({ open: false, draft: null });
      setReloadKey((key) => key + 1);
    } catch (problem) {
      toast.error(problem?.message || "The event wasn't saved.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (event) => {
    setDeleting(true);
    try {
      await api.current.removeEvent({ data: { toolkit, calendarId, eventId: event.id } });
      toast.success("Event deleted.");
      setDetailOpen(false);
      setViewing(null);
      setReloadKey((key) => key + 1);
    } catch (problem) {
      toast.error(problem?.message || "That event couldn't be deleted.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <CalendarHeader
        accounts={active}
        account={account}
        onAccount={setToolkit}
        calendars={calendars}
        calendarId={calendarId}
        onCalendar={setCalendarId}
        view={view}
        onView={setView}
        cursor={cursor}
        onStep={(direction) => setCursor((current) => addMonths(current, direction))}
        onToday={() => setCursor(new Date())}
        onNewEvent={() => openCreate(new Date())}
        onRefresh={() => setReloadKey((key) => key + 1)}
        loading={loading}
        onAddAccount={() => setConnectOpen(true)}
      />

      {accountsLoading && (
        <p className="px-4 py-6 text-[13px] text-ink-muted">Looking up the calendar apps you've connected…</p>
      )}

      {!accountsLoading && !account && (
        <div className="min-h-0 flex-1 overflow-y-auto">
          {accountsError && (
            <p className="mx-auto mt-6 max-w-3xl rounded-2xl bg-surface p-4 shadow-soft ring-1 ring-line/60 text-[12.5px] text-ink-muted">
              {accountsError}
            </p>
          )}
          <ConnectAppPanel
            category="calendar"
            returnTo="/calendar"
            heading="Connect the calendar you plan in"
            description="Google Calendar, or any other calendar app in the catalog. Pick which calendar of that account this page shows — including one you made yourself — and switch whenever you like."
          />
        </div>
      )}

      {!accountsLoading && account && (
        <>
          {error && (
            <p className="mx-4 mt-3 rounded-2xl bg-surface p-4 shadow-soft ring-1 ring-line/60 text-[12.5px] text-ink-muted">
              {error}
            </p>
          )}

          {view === "month" ? (
            <MonthGrid
              days={monthDays(cursor)}
              cursor={cursor}
              eventsByDay={eventsByDay}
              onSelectDay={openCreate}
              onSelectEvent={(event) => {
                setViewing(event);
                setDetailOpen(true);
              }}
            />
          ) : (
            <AgendaList
              events={upcoming}
              loading={loading}
              onSelectEvent={(event) => {
                setViewing(event);
                setDetailOpen(true);
              }}
            />
          )}
        </>
      )}

      <EventDialog
        open={form.open}
        onOpenChange={(open) => setForm((current) => ({ ...current, open }))}
        draft={form.draft}
        onSave={saveEvent}
        saving={saving}
      />

      <EventDetailDialog
        event={viewing}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onEdit={openEdit}
        onDelete={handleDelete}
        deleting={deleting}
      />

      <Dialog open={connectOpen} onOpenChange={setConnectOpen}>
        <DialogContent className="max-h-[92svh] overflow-y-auto rounded-3xl border-line bg-surface p-0 sm:max-w-3xl">
          <DialogHeader className="sr-only">
            <DialogTitle>Connect another calendar app</DialogTitle>
          </DialogHeader>
          <ConnectAppPanel
            category="calendar"
            returnTo="/calendar"
            heading="Connect another calendar"
            description="Pick the calendar app this page should show. It appears in the calendar menu as soon as it's connected."
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
