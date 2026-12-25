import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  createEvent,
  deleteEvent,
  listCalendars,
  listCalendarAccounts,
  listEvents,
  listMail,
  listMailAccounts,
  mailAttachmentUrl,
  readMail,
  replyMail,
  sendMail,
  updateEvent,
} from "@/lib/mail-calendar.server";

// The Email and Calendar pages' server boundary. Each call is made for the
// signed-in person, against the app they connected themselves, so one person's
// mailbox or calendar is never reachable from another account.

const Toolkit = z.string().min(1).max(80).regex(/^[a-zA-Z0-9_-]+$/);
const CalendarId = z.string().min(1).max(200);
const MessageId = z.string().min(1).max(200);
const Address = z.string().max(320);
const IsoTime = z.string().min(10).max(40);

export const listMailAccountsFn = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => listMailAccounts(context.user.id));

export const listCalendarAccountsFn = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => listCalendarAccounts(context.user.id));

export const listMailMessages = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      toolkit: Toolkit,
      query: z.string().max(200).default(""),
      pageToken: z.string().max(200).default(""),
      limit: z.number().int().min(1).max(50).default(20),
    })
  )
  .handler(async ({ data, context }) =>
    listMail({
      userId: context.user.id,
      toolkit: data.toolkit,
      query: data.query,
      pageToken: data.pageToken,
      limit: data.limit,
    })
  );

export const readMailMessage = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ toolkit: Toolkit, messageId: MessageId }))
  .handler(async ({ data, context }) =>
    readMail({ userId: context.user.id, toolkit: data.toolkit, messageId: data.messageId })
  );

export const mailAttachmentUrlFn = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      toolkit: Toolkit,
      messageId: MessageId,
      attachmentId: z.string().min(1).max(1000),
      fileName: z.string().max(300).default(""),
    })
  )
  .handler(async ({ data, context }) => {
    const url = await mailAttachmentUrl({ userId: context.user.id, ...data });
    if (!url) throw new Error("That attachment couldn't be opened.");
    return { url };
  });

export const sendMailMessage = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      toolkit: Toolkit,
      to: Address,
      cc: Address.default(""),
      bcc: Address.default(""),
      subject: z.string().max(300).default(""),
      body: z.string().min(1).max(20000),
    })
  )
  .handler(async ({ data, context }) => sendMail({ userId: context.user.id, ...data }));

export const replyMailMessage = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      toolkit: Toolkit,
      threadId: MessageId,
      to: Address.default(""),
      body: z.string().min(1).max(20000),
    })
  )
  .handler(async ({ data, context }) => replyMail({ userId: context.user.id, ...data }));

export const listCalendarList = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ toolkit: Toolkit }))
  .handler(async ({ data, context }) => listCalendars({ userId: context.user.id, toolkit: data.toolkit }));

export const listCalendarEvents = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      toolkit: Toolkit,
      calendarId: CalendarId.default("primary"),
      timeMin: IsoTime,
      timeMax: IsoTime,
    })
  )
  .handler(async ({ data, context }) => listEvents({ userId: context.user.id, ...data }));

const EventFields = {
  toolkit: Toolkit,
  calendarId: CalendarId.default("primary"),
  title: z.string().min(1).max(200),
  description: z.string().max(5000).default(""),
  location: z.string().max(300).default(""),
  start: IsoTime,
  end: IsoTime,
  timeZone: z.string().max(60).default(""),
  attendees: z.array(z.string().email().max(320)).max(50).default([]),
};

export const createCalendarEvent = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object(EventFields))
  .handler(async ({ data, context }) => createEvent({ userId: context.user.id, ...data }));

export const updateCalendarEvent = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ ...EventFields, eventId: MessageId }))
  .handler(async ({ data, context }) => updateEvent({ userId: context.user.id, ...data }));

export const deleteCalendarEvent = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ toolkit: Toolkit, calendarId: CalendarId.default("primary"), eventId: MessageId }))
  .handler(async ({ data, context }) => deleteEvent({ userId: context.user.id, ...data }));
