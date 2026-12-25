// The small pieces the Email and Calendar pages share: what each mailbox view
// asks for, how an address is shown, and the date maths a month grid needs.
// Every formatter names its locale explicitly, so the same day reads the same
// way on every render.

export const MAIL_FOLDERS = [
  { id: "inbox", label: "Inbox", query: "in:inbox" },
  { id: "unread", label: "Unread", query: "in:inbox is:unread" },
  { id: "sent", label: "Sent", query: "in:sent" },
  { id: "all", label: "All mail", query: "" },
];

// What the page sends to the provider: the view's own filter, then whatever the
// person typed in the search box.
export function mailQuery(folderId, search = "") {
  const folder = MAIL_FOLDERS.find((item) => item.id === folderId) || MAIL_FOLDERS[0];
  return [folder.query, String(search || "").trim()].filter(Boolean).join(" ");
}

export function senderEmail(from = "") {
  const angled = String(from).match(/<([^>]+)>/);
  if (angled) return angled[1].trim();
  const bare = String(from).match(/[\w.+-]+@[\w.-]+\.\w+/);
  return bare ? bare[0] : "";
}

export function senderName(from = "") {
  const text = String(from).trim();
  const angled = text.match(/^"?([^"<]+)"?\s*</);
  if (angled) return angled[1].trim();
  if (text.includes("@")) return text.split("@")[0];
  return text || "Unknown sender";
}

export function initials(text = "") {
  return (
    String(text)
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase() || "")
      .join("") || "?"
  );
}

function parseDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

// The list shows a time for today's mail and a short date for everything older.
export function formatMailDate(value) {
  const date = parseDate(value);
  if (!date) return "";
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(date);
  }
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
}

export function formatMailDateLong(value) {
  const date = parseDate(value);
  if (!date) return "";
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function addMonths(date, count) {
  return new Date(date.getFullYear(), date.getMonth() + count, 1);
}

// Six weeks of days, always starting on a Sunday, so the grid never reflows
// between months.
export function monthDays(cursor) {
  const first = startOfMonth(cursor);
  const start = new Date(first);
  start.setDate(first.getDate() - first.getDay());
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return day;
  });
}

export function sameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
  );
}

export function formatMonth(date) {
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(date);
}

export function formatDayLong(date) {
  return new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" }).format(date);
}

export function formatDayShort(date) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
}

// An event's own start. An all-day event arrives as "YYYY-MM-DD", which the
// browser would read as midnight UTC, so it is built from its parts instead.
export function eventStart(event) {
  if (!event?.start) return null;
  if (event.allDay || /^\d{4}-\d{2}-\d{2}$/.test(event.start)) {
    const [year, month, day] = event.start.split("-").map(Number);
    return new Date(year, (month || 1) - 1, day || 1);
  }
  return parseDate(event.start);
}

export function eventEnd(event) {
  if (!event?.end) return null;
  if (event.allDay || /^\d{4}-\d{2}-\d{2}$/.test(event.end)) {
    const [year, month, day] = event.end.split("-").map(Number);
    return new Date(year, (month || 1) - 1, day || 1);
  }
  return parseDate(event.end);
}

export function formatEventTime(event) {
  if (event?.allDay) return "All day";
  const start = eventStart(event);
  if (!start) return "";
  const end = eventEnd(event);
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
  return end ? `${time.format(start)} – ${time.format(end)}` : time.format(start);
}

export function formatEventRange(event) {
  const start = eventStart(event);
  if (!start) return "";
  return `${formatDayLong(start)} · ${formatEventTime(event)}`;
}

// The value a time input expects, and the ISO instant the provider is given.
export function timeValue(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function dateValue(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function combineDateTime(dateString, timeString) {
  const [year, month, day] = String(dateString).split("-").map(Number);
  const [hours, minutes] = String(timeString || "09:00").split(":").map(Number);
  return new Date(year, (month || 1) - 1, day || 1, hours || 0, minutes || 0);
}

export function localTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    return "";
  }
}
