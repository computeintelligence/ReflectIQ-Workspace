import { useState } from "react";
import { Clock, ExternalLink, Loader2, MapPin, Pencil, Trash2, Users } from "lucide-react";
import { formatEventRange } from "@/lib/mail-calendar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

// One event, opened from the grid or the agenda: everything it carries, with the
// two things a person does to it — change it, or take it off the calendar.
export default function EventDetailDialog({ event, open, onOpenChange, onEdit, onDelete, deleting }) {
  const [confirming, setConfirming] = useState(false);

  if (!event) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[92svh] overflow-y-auto rounded-3xl border-line bg-surface p-0 sm:max-w-lg">
          <DialogHeader className="border-b border-line px-5 py-4 text-left">
            <DialogTitle className="text-[17px] font-medium tracking-tight leading-snug text-ink">{event.title}</DialogTitle>
          </DialogHeader>

          <div className="space-y-3 px-5 py-4">
            <p className="flex items-start gap-2 text-[13px] text-ink">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
              <span>{formatEventRange(event)}</span>
            </p>

            {event.location && (
              <p className="flex items-start gap-2 text-[13px] text-ink">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
                <span className="break-words">{event.location}</span>
              </p>
            )}

            {event.attendees?.length > 0 && (
              <div className="flex items-start gap-2 text-[13px] text-ink">
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
                <ul className="min-w-0 space-y-0.5">
                  {event.attendees.map((attendee) => (
                    <li key={attendee} className="truncate text-[12.5px] text-ink-muted">
                      {attendee}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {event.description && (
              <p className="whitespace-pre-wrap break-words rounded-2xl bg-canvas/60 p-3.5 text-[12.5px] leading-relaxed text-ink/90">
                {event.description}
              </p>
            )}

            {event.link && (
              <a
                href={event.link}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink underline-offset-4 hover:underline"
              >
                Open in your calendar
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
              </a>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirming(true)}
                disabled={deleting}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3 text-[13px] font-medium text-ink-muted transition-colors hover:bg-canvas hover:text-destructive",
                  deleting && "opacity-60"
                )}
              >
                {deleting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Trash2 className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />}
                Delete
              </button>
              <button
                type="button"
                onClick={() => onEdit(event)}
                className="btn-brand inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium"
              >
                <Pencil className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                Edit
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent className="rounded-3xl border-line bg-surface">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[17px] font-medium tracking-tight text-ink">Delete this event?</AlertDialogTitle>
            <AlertDialogDescription className="text-[13px] text-ink-muted">
              "{event.title}" is removed from your calendar. This can't be undone here.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-9 rounded-full text-[13px]">Keep it</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => onDelete(event)}
              className="h-9 rounded-full bg-destructive text-[13px] text-white hover:bg-destructive/90"
            >
              Delete event
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
