import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

// Adding or changing one event: the details a calendar entry needs, saved to the
// calendar the page is showing.
export default function EventDialog({ open, onOpenChange, draft, onSave, saving }) {
  const [form, setForm] = useState(draft || {});
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setForm(draft || {});
      setError("");
    }
  }, [open, draft]);

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.title?.trim()) {
      setError("Give the event a title.");
      return;
    }
    if (!form.date) {
      setError("Pick a day for it.");
      return;
    }
    if (form.end <= form.start) {
      setError("The end time has to be after the start time.");
      return;
    }
    setError("");
    await onSave({ ...form, title: form.title.trim() });
  };

  const editing = Boolean(draft?.eventId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-y-auto rounded-2xl border-line bg-surface p-0 sm:max-w-xl">
        <DialogHeader className="border-b border-line px-5 py-4 text-left">
          <DialogTitle className="text-[15px] font-bold text-ink">
            {editing ? "Edit event" : "New event"}
          </DialogTitle>
          <DialogDescription className="text-[12px] text-ink-muted">
            It's saved in the calendar you're looking at.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3 px-5 py-4">
          <label className="block">
            <span className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">Title</span>
            <input
              value={form.title || ""}
              onChange={update("title")}
              placeholder="What's happening?"
              autoFocus
              className="mt-1 h-9 w-full rounded-lg border border-line bg-canvas/50 px-2.5 text-[13px] text-ink outline-none placeholder:text-ink-muted/80 focus:border-brand-violet/40"
            />
          </label>

          <div className="grid gap-2.5 sm:grid-cols-3">
            <label className="block">
              <span className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">Day</span>
              <input
                type="date"
                value={form.date || ""}
                onChange={update("date")}
                className="mt-1 h-9 w-full rounded-lg border border-line bg-canvas/50 px-2 text-[12.5px] text-ink outline-none focus:border-brand-violet/40"
              />
            </label>
            <label className="block">
              <span className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">Starts</span>
              <input
                type="time"
                value={form.start || "09:00"}
                onChange={update("start")}
                className="mt-1 h-9 w-full rounded-lg border border-line bg-canvas/50 px-2 text-[12.5px] text-ink outline-none focus:border-brand-violet/40"
              />
            </label>
            <label className="block">
              <span className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">Ends</span>
              <input
                type="time"
                value={form.end || "10:00"}
                onChange={update("end")}
                className="mt-1 h-9 w-full rounded-lg border border-line bg-canvas/50 px-2 text-[12.5px] text-ink outline-none focus:border-brand-violet/40"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">Location</span>
            <input
              value={form.location || ""}
              onChange={update("location")}
              placeholder="Room, address or a link"
              className="mt-1 h-9 w-full rounded-lg border border-line bg-canvas/50 px-2.5 text-[13px] text-ink outline-none placeholder:text-ink-muted/80 focus:border-brand-violet/40"
            />
          </label>

          <label className="block">
            <span className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">
              Guests <span className="font-normal normal-case tracking-normal">(comma separated)</span>
            </span>
            <input
              value={form.attendees || ""}
              onChange={update("attendees")}
              placeholder="name@example.com, other@example.com"
              className="mt-1 h-9 w-full rounded-lg border border-line bg-canvas/50 px-2.5 text-[13px] text-ink outline-none placeholder:text-ink-muted/80 focus:border-brand-violet/40"
            />
          </label>

          <label className="block">
            <span className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">Notes</span>
            <textarea
              value={form.description || ""}
              onChange={update("description")}
              rows={4}
              placeholder="Anything to remember about it…"
              className="mt-1 w-full resize-y rounded-xl border border-line bg-canvas/50 p-2.5 text-[13px] leading-relaxed text-ink outline-none placeholder:text-ink-muted/80 focus:border-brand-violet/40"
            />
          </label>

          {error && <p className="text-[12px] font-medium text-destructive">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="h-9 rounded-lg border border-line px-3 text-[13px] font-medium text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={cn(
                "btn-brand inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-[13px] font-semibold",
                saving && "opacity-70"
              )}
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {editing ? "Save changes" : "Add event"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
