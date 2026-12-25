import { listConnectedApps, listTools, runTool } from "@/lib/composio.server";

// The Email and Calendar pages drive whichever mail or calendar app a person
// connected on the Integrations page. Every provider names its tools its own
// way — Gmail's inbox read is GMAIL_FETCH_EMAILS, Outlook's is another slug — so
// each action is looked up by name once per app and remembered, and the pages
// only ever see the small, flat shapes below.
const toolCache = new Map();

async function toolkitTools(toolkit) {
  if (!toolCache.has(toolkit)) {
    toolCache.set(toolkit, await listTools(toolkit).catch(() => []));
  }
  return toolCache.get(toolkit);
}

const MAIL_ACTIONS = {
  list: [/^GMAIL_FETCH_EMAILS$/, /FETCH_EMAILS$/, /LIST_(EMAILS|MESSAGES)$/, /(GET|FETCH)_MAILS?$/],
  message: [/^GMAIL_FETCH_MESSAGE_BY_MESSAGE_ID$/, /FETCH_MESSAGE_BY_MESSAGE_ID$/, /GET_(MESSAGE|EMAIL)$/],
  send: [/^GMAIL_SEND_EMAIL$/, /SEND_(EMAIL|MAIL|MESSAGE)$/],
  reply: [/^GMAIL_REPLY_TO_THREAD$/, /REPLY_TO_(THREAD|EMAIL|MESSAGE)$/, /REPLY$/],
  attachment: [/^GMAIL_GET_ATTACHMENT$/, /GET_ATTACHMENT$/, /DOWNLOAD_ATTACHMENT$/, /FETCH_ATTACHMENT$/],
};

const CALENDAR_ACTIONS = {
  calendars: [/^GOOGLECALENDAR_LIST_CALENDARS$/, /LIST_CALENDARS$/, /CALENDAR_LIST_GET$/],
  events: [/^GOOGLECALENDAR_EVENTS_LIST$/, /EVENTS_LIST$/, /LIST_EVENTS$/],
  create: [/^GOOGLECALENDAR_CREATE_EVENT$/, /CREATE_EVENT$/],
  update: [/^GOOGLECALENDAR_PATCH_EVENT$/, /UPDATE_EVENT$/, /PATCH_EVENT$/],
  remove: [/^GOOGLECALENDAR_DELETE_EVENT$/, /DELETE_EVENT$/],
};

const MAIL_SLUGS = /(gmail|outlook|zoho_mail|yahoo_mail|proton|imap)/;
const CALENDAR_SLUGS = /(calendar|calendly|cal_com)/;

function hasCategory(app, id) {
  return (app?.categories || []).some((category) => category.id === id || category.name?.toLowerCase() === id);
}

export function isMailApp(app) {
  return hasCategory(app, "email") || MAIL_SLUGS.test(app?.toolkit || "");
}

export function isCalendarApp(app) {
  return hasCategory(app, "calendar") || CALENDAR_SLUGS.test(app?.toolkit || "");
}

function slimAccount(app) {
  return {
    id: app.id,
    toolkit: app.toolkit,
    name: app.toolkitName || app.toolkit,
    logo: app.logo || "",
    status: app.status,
  };
}

// Only the signed-in person's own connected accounts are listed, and only the
// active ones can be read from or written to.
export async function listMailAccounts(userId) {
  const apps = await listConnectedApps(userId);
  return apps.filter(isMailApp).map(slimAccount);
}

export async function listCalendarAccounts(userId) {
  const apps = await listConnectedApps(userId);
  return apps.filter(isCalendarApp).map(slimAccount);
}

function properties(tool) {
  return Object.keys(tool?.inputParameters?.properties || {});
}

function has(tool, name) {
  return properties(tool).includes(name);
}

async function actionTool(toolkit, patterns) {
  const tools = await toolkitTools(toolkit);
  for (const pattern of patterns) {
    const found = tools.find((tool) => pattern.test(tool.slug) && !(tool.tags || []).includes("deprecated"));
    if (found) return found;
  }
  return null;
}

function providerMessage(data) {
  if (!data) return "";
  if (typeof data === "string") return data.slice(0, 300);
  return String(data.error?.message || data.message || data.error || "").slice(0, 300);
}

// One real call against the person's connected app, with the provider's own
// answer unwrapped. A failed call is raised as a plain message the page shows.
async function call({ userId, toolkit, patterns, args, failure }) {
  const tool = await actionTool(toolkit, patterns);
  if (!tool) throw new Error(failure);
  const outcome = await runTool({ userId, toolSlug: tool.slug, version: tool.version, args });
  if (!outcome.successful) throw new Error(providerMessage(outcome.data) || failure);
  return outcome.data;
}

function header(message, name) {
  const list = message?.payload?.headers || [];
  const match = list.find((entry) => String(entry?.name || "").toLowerCase() === name);
  return match?.value || "";
}

// A message part's body arrives base64url-encoded, the way Gmail's own API
// carries it, so it is decoded before the page sees any of it.
function decodeBody(value) {
  const base64 = String(value || "").replace(/-/g, "+").replace(/_/g, "/");
  if (!base64) return "";
  try {
    const binary = atob(base64);
    return new TextDecoder("utf-8").decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
  } catch {
    return "";
  }
}

function walkParts(part, out = []) {
  if (!part) return out;
  out.push(part);
  for (const child of part.parts || []) walkParts(child, out);
  return out;
}

function partHeader(part, name) {
  const entry = (part?.headers || []).find((header) => String(header?.name || "").toLowerCase() === name);
  return String(entry?.value || "");
}

// The message exactly as it was written: its own HTML, the files it carries, and
// the pictures pasted into it, which Gmail stores as attachments the HTML points
// at by content id.
function messageParts(payload) {
  const parts = walkParts(payload);
  const html = parts.find((part) => part.mimeType === "text/html" && part.body?.data);
  const files = parts
    .filter((part) => part.filename && part.body?.attachmentId)
    .map((part) => ({
      id: String(part.body.attachmentId),
      filename: String(part.filename),
      mime: String(part.mimeType || ""),
      size: Number(part.body.size) || 0,
      cid: partHeader(part, "content-id").replace(/^</, "").replace(/>$/, ""),
    }));
  return { html: html ? decodeBody(html.body.data) : "", files };
}

function normalizeMessage(message) {
  const labels = message?.labelIds || [];
  return {
    id: message?.messageId || message?.id || "",
    threadId: message?.threadId || "",
    from: message?.sender || header(message, "from"),
    to: message?.to || header(message, "to"),
    subject: message?.subject || message?.preview?.subject || header(message, "subject") || "(no subject)",
    snippet: String(message?.preview?.body || message?.messageText || header(message, "subject") || "")
      .replace(/\s+/g, " ")
      .slice(0, 220),
    date: message?.messageTimestamp || header(message, "date"),
    unread: labels.includes("UNREAD"),
    labels,
  };
}

export async function listMail({ userId, toolkit, query = "", pageToken = "", limit = 20 }) {
  const tool = await actionTool(toolkit, MAIL_ACTIONS.list);
  if (!tool) throw new Error("That app doesn't let ReflectIQ read its inbox.");

  const args = {};
  if (has(tool, "max_results")) args.max_results = limit;
  if (has(tool, "query")) args.query = query;
  if (has(tool, "page_token") && pageToken) args.page_token = pageToken;

  const data = await call({
    userId,
    toolkit,
    patterns: MAIL_ACTIONS.list,
    args,
    failure: "That app didn't return your mail.",
  });
  const messages = data?.messages || data?.items || data?.emails || [];
  return {
    messages: (Array.isArray(messages) ? messages : []).map(normalizeMessage).filter((message) => message.id),
    nextPageToken: data?.nextPageToken || data?.next_page_token || null,
  };
}

// Where one attachment's bytes can be read from. The provider hands back a
// short-lived link, so it is resolved when it is needed and never stored.
export async function mailAttachmentUrl({ userId, toolkit, messageId, attachmentId, fileName = "" }) {
  const tool = await actionTool(toolkit, MAIL_ACTIONS.attachment);
  if (!tool) return "";

  const args = {};
  if (has(tool, "message_id")) args.message_id = messageId;
  if (has(tool, "attachment_id")) args.attachment_id = attachmentId;
  if (fileName && has(tool, "file_name")) args.file_name = fileName;
  if (fileName && has(tool, "filename")) args.filename = fileName;

  const data = await call({
    userId,
    toolkit,
    patterns: MAIL_ACTIONS.attachment,
    args,
    failure: "That attachment couldn't be opened.",
  });
  return data?.file?.s3url || data?.file?.url || data?.s3url || data?.url || "";
}

export async function readMail({ userId, toolkit, messageId }) {
  const tool = await actionTool(toolkit, MAIL_ACTIONS.message);
  if (!tool) throw new Error("That app doesn't let ReflectIQ open a message.");

  const args = {};
  if (has(tool, "message_id")) args.message_id = messageId;
  else if (has(tool, "id")) args.id = messageId;
  if (has(tool, "format")) args.format = "full";

  const data = await call({
    userId,
    toolkit,
    patterns: MAIL_ACTIONS.message,
    args,
    failure: "That message couldn't be opened.",
  });

  const { html, files } = messageParts(data?.payload);
  // A pasted picture has to be fetched before it can be drawn, so the few an
  // ordinary message carries are resolved together; a signature logo that fails
  // to come back simply stays out of the message instead of breaking it.
  const pasted = files.filter((file) => file.cid && /^image\//i.test(file.mime)).slice(0, 8);
  const images = (
    await Promise.all(
      pasted.map(async (file) => {
        const url = await mailAttachmentUrl({ userId, toolkit, messageId, attachmentId: file.id, fileName: file.filename }).catch(
          () => ""
        );
        return url ? { cid: file.cid, url } : null;
      })
    )
  ).filter(Boolean);

  return {
    ...normalizeMessage(data || {}),
    body: String(data?.messageText || data?.body || data?.preview?.body || "").trim(),
    html: String(html || "").trim(),
    images,
    attachments: files
      .filter((file) => !file.cid || !/^image\//i.test(file.mime))
      .map(({ id, filename, mime, size }) => ({ id, filename, mime, size })),
  };
}

function recipients(value) {
  return String(value || "")
    .split(/[,;]/)
    .map((address) => address.trim())
    .filter(Boolean)
    .slice(0, 20);
}

export async function sendMail({ userId, toolkit, to, cc, bcc, subject, body }) {
  const tool = await actionTool(toolkit, MAIL_ACTIONS.send);
  if (!tool) throw new Error("That app doesn't let ReflectIQ send mail.");

  const recipientsTo = recipients(to);
  if (!recipientsTo.length) throw new Error("Add at least one recipient.");

  const args = {};
  if (has(tool, "recipient_email")) args.recipient_email = recipientsTo[0];
  else if (has(tool, "to")) args.to = recipientsTo;
  if (has(tool, "extra_recipients") && recipientsTo.length > 1) args.extra_recipients = recipientsTo.slice(1);
  const copies = recipients(cc);
  if (has(tool, "cc") && copies.length) args.cc = copies;
  const blind = recipients(bcc);
  if (has(tool, "bcc") && blind.length) args.bcc = blind;
  if (has(tool, "subject")) args.subject = subject || "(no subject)";
  if (has(tool, "body")) args.body = body;
  if (has(tool, "is_html")) args.is_html = false;

  await call({
    userId,
    toolkit,
    patterns: MAIL_ACTIONS.send,
    args,
    failure: "The message wasn't sent. Check the address and try again.",
  });
  return { success: true };
}

export async function replyMail({ userId, toolkit, threadId, to, body }) {
  const tool = await actionTool(toolkit, MAIL_ACTIONS.reply);
  if (!tool) throw new Error("That app doesn't let ReflectIQ reply to a thread.");

  const args = {};
  if (has(tool, "thread_id")) args.thread_id = threadId;
  if (has(tool, "recipient_email") && to) args.recipient_email = recipients(to)[0];
  if (has(tool, "message_body")) args.message_body = body;
  else if (has(tool, "body")) args.body = body;
  if (has(tool, "is_html")) args.is_html = false;

  await call({
    userId,
    toolkit,
    patterns: MAIL_ACTIONS.reply,
    args,
    failure: "The reply wasn't sent. Try again in a moment.",
  });
  return { success: true };
}

export async function listCalendars({ userId, toolkit }) {
  const data = await call({
    userId,
    toolkit,
    patterns: CALENDAR_ACTIONS.calendars,
    args: {},
    failure: "That app didn't return its calendars.",
  });
  const list = data?.calendars || data?.items || [];
  return (Array.isArray(list) ? list : [])
    .map((calendar) => ({
      id: calendar.id || calendar.calendar_id || "",
      name: calendar.summary || calendar.name || calendar.id || "",
      primary: Boolean(calendar.primary),
      color: calendar.backgroundColor || "",
      timeZone: calendar.timeZone || calendar.timezone || "",
      accessRole: calendar.accessRole || "",
    }))
    .filter((calendar) => calendar.id);
}

function eventShape(event, calendarId) {
  const start = event?.start?.dateTime || event?.start?.date || "";
  const end = event?.end?.dateTime || event?.end?.date || "";
  return {
    id: event?.id || "",
    calendarId: event?.calendarId || calendarId || "",
    title: event?.summary || "(no title)",
    description: event?.description || "",
    location: event?.location || "",
    start,
    end,
    allDay: Boolean(event?.start?.date && !event?.start?.dateTime),
    attendees: (event?.attendees || []).map((attendee) => attendee?.email).filter(Boolean),
    link: event?.hangoutLink || event?.htmlLink || "",
    status: event?.status || "confirmed",
  };
}

export async function listEvents({ userId, toolkit, calendarId = "primary", timeMin = "", timeMax = "" }) {
  const tool = await actionTool(toolkit, CALENDAR_ACTIONS.events);
  if (!tool) throw new Error("That app doesn't let ReflectIQ read its events.");

  const args = {};
  if (has(tool, "calendar_id")) args.calendar_id = calendarId;
  if (has(tool, "timeMin")) args.timeMin = timeMin;
  else if (has(tool, "time_min")) args.time_min = timeMin;
  if (has(tool, "timeMax")) args.timeMax = timeMax;
  else if (has(tool, "time_max")) args.time_max = timeMax;
  if (has(tool, "singleEvents")) args.singleEvents = true;
  if (has(tool, "maxResults")) args.maxResults = 250;

  const data = await call({
    userId,
    toolkit,
    patterns: CALENDAR_ACTIONS.events,
    args,
    failure: "That calendar didn't return its events.",
  });
  const items = data?.items || data?.events || [];
  return (Array.isArray(items) ? items : [])
    .filter((event) => event?.status !== "cancelled")
    .map((event) => eventShape(event, calendarId))
    .filter((event) => event.id && event.start);
}

export async function createEvent({ userId, toolkit, calendarId, title, description, location, start, end, timeZone, attendees }) {
  const tool = await actionTool(toolkit, CALENDAR_ACTIONS.create);
  if (!tool) throw new Error("That app doesn't let ReflectIQ add events.");

  const args = {};
  if (has(tool, "calendar_id")) args.calendar_id = calendarId || "primary";
  if (has(tool, "summary")) args.summary = title;
  if (has(tool, "description") && description) args.description = description;
  if (has(tool, "location") && location) args.location = location;
  if (has(tool, "start_datetime")) args.start_datetime = start;
  if (has(tool, "end_datetime")) args.end_datetime = end;
  if (has(tool, "timezone") && timeZone) args.timezone = timeZone;
  if (has(tool, "attendees") && attendees?.length) args.attendees = attendees;

  const data = await call({
    userId,
    toolkit,
    patterns: CALENDAR_ACTIONS.create,
    args,
    failure: "The event wasn't added. Check the times and try again.",
  });
  const created = data?.event || data?.response_data || data;
  return { success: true, event: created?.id ? eventShape(created, calendarId) : null };
}

export async function updateEvent({ userId, toolkit, calendarId, eventId, title, description, location, start, end, timeZone, attendees }) {
  const tool = await actionTool(toolkit, CALENDAR_ACTIONS.update);
  if (!tool) throw new Error("That app doesn't let ReflectIQ change events.");

  const args = {};
  if (has(tool, "calendar_id")) args.calendar_id = calendarId || "primary";
  if (has(tool, "event_id")) args.event_id = eventId;
  if (has(tool, "summary")) args.summary = title;
  if (has(tool, "description")) args.description = description || "";
  if (has(tool, "location")) args.location = location || "";
  if (has(tool, "start_time")) args.start_time = start;
  if (has(tool, "end_time")) args.end_time = end;
  if (has(tool, "timezone") && timeZone) args.timezone = timeZone;
  if (has(tool, "attendees") && attendees?.length) args.attendees = attendees;

  await call({
    userId,
    toolkit,
    patterns: CALENDAR_ACTIONS.update,
    args,
    failure: "That event couldn't be saved.",
  });
  return { success: true };
}

export async function deleteEvent({ userId, toolkit, calendarId, eventId }) {
  const tool = await actionTool(toolkit, CALENDAR_ACTIONS.remove);
  if (!tool) throw new Error("That app doesn't let ReflectIQ remove events.");

  const args = {};
  if (has(tool, "calendar_id")) args.calendar_id = calendarId || "primary";
  if (has(tool, "event_id")) args.event_id = eventId;

  await call({
    userId,
    toolkit,
    patterns: CALENDAR_ACTIONS.remove,
    args,
    failure: "That event couldn't be deleted.",
  });
  return { success: true };
}
