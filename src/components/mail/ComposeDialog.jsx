import { useEffect, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import WritingTools from "@/components/mail/WritingTools";
import { cn } from "@/lib/utils";

const EMPTY = { to: "", cc: "", bcc: "", subject: "", body: "" };

// Writing a new message: the fields a mail client needs, sent through the app
// the person picked on the page behind it.
export default function ComposeDialog({ open, onOpenChange, onSend, sending, accountName }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setForm(EMPTY);
      setError("");
    }
  }, [open]);

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.to.trim()) {
      setError("Add at least one recipient.");
      return;
    }
    if (!form.body.trim()) {
      setError("Write something to send.");
      return;
    }
    setError("");
    const sent = await onSend(form);
    if (sent) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] gap-0 overflow-y-auto rounded-2xl border-line bg-surface p-0 sm:max-w-2xl">
        <DialogHeader className="border-b border-line px-5 py-4 text-left">
          <DialogTitle className="text-[15px] font-bold text-ink">New message</DialogTitle>
          <DialogDescription className="text-[12px] text-ink-muted">
            Sent from {accountName || "your connected mailbox"}.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-2.5 px-5 py-4">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <Field label="To" value={form.to} onChange={update("to")} placeholder="name@example.com" autoFocus />
            <Field label="Cc" value={form.cc} onChange={update("cc")} placeholder="Optional" />
            <Field label="Bcc" value={form.bcc} onChange={update("bcc")} placeholder="Optional" />
            <Field label="Subject" value={form.subject} onChange={update("subject")} placeholder="What's it about?" />
          </div>

          <label className="block">
            <span className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">Message</span>
            <textarea
              value={form.body}
              onChange={update("body")}
              rows={9}
              placeholder="Write your message…"
              className="mt-1 w-full resize-y rounded-xl border border-line bg-canvas/50 p-3 text-[13px] leading-relaxed text-ink outline-none placeholder:text-ink-muted/80 focus:border-brand-violet/40"
            />
          </label>

          <WritingTools
            value={form.body}
            onChange={(next) => setForm((current) => ({ ...current, body: next }))}
            disabled={sending}
          />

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
              disabled={sending}
              className={cn(
                "btn-brand inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-[13px] font-semibold",
                sending && "opacity-70"
              )}
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
              Send
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, value, onChange, placeholder, autoFocus }) {
  return (
    <label className="block">
      <span className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">{label}</span>
      <input
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className="mt-1 h-9 w-full rounded-lg border border-line bg-canvas/50 px-2.5 text-[13px] text-ink outline-none placeholder:text-ink-muted/80 focus:border-brand-violet/40"
      />
    </label>
  );
}
