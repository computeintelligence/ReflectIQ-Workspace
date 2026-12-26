import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const FIELD = "h-10 w-full min-w-0 rounded-full bg-canvas px-4 text-[13.5px] text-ink outline-none ring-1 ring-line placeholder:text-ink-muted focus:ring-ring";

// A small form in a dialog: heading, fields, any error, then Cancel and Save.
export default function FormDialog({ title, description, save, disabled, onSubmit, onClose, children }) {
  return (
    <Dialog open onOpenChange={(open) => !open && !save.isPending && onClose()}>
      <DialogContent className="max-h-[88svh] w-[calc(100%-2rem)] overflow-y-auto rounded-3xl border-line bg-surface">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle className="font-medium leading-snug">{title}</DialogTitle>
          <DialogDescription className="break-words">{description}</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (!disabled && !save.isPending) onSubmit();
          }}
          className="min-w-0 space-y-5"
        >
          {children}
          {save.isError && <p role="alert" className="text-[13px] text-destructive">{save.error.message}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} disabled={save.isPending} className="h-10 rounded-full px-4 text-[13.5px] text-ink hover:bg-muted">Cancel</button>
            <button type="submit" disabled={disabled || save.isPending} className="btn-brand inline-flex h-10 items-center gap-2 rounded-full px-5 text-[13.5px] font-medium disabled:pointer-events-none disabled:opacity-40">
              {save.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Save
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
