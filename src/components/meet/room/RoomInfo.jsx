import { Copy, Info } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const SHORTCUTS = [
  ["Turn microphone on or off", ["M", "Ctrl + D"]],
  ["Turn camera on or off", ["V", "Ctrl + E"]],
  ["Talk while muted", ["Hold Space"]],
  ["Raise or lower hand", ["H"]],
  ["Show or hide captions", ["C"]],
  ["Show shortcuts", ["?"]],
];

export function ShortcutsDialog({ open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[min(440px,calc(100vw-24px))] rounded-2xl">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>These work whenever you are not typing. On a Mac you can use Cmd for Ctrl.</DialogDescription>
        </DialogHeader>
        <dl className="space-y-2.5 text-[13.5px]">
          {SHORTCUTS.map(([label, keys]) => (
            <div key={label} className="flex items-center justify-between gap-3">
              <dt>{label}</dt>
              <dd className="flex shrink-0 gap-1.5">
                {keys.map((key) => (
                  <kbd key={key} className="rounded-md border bg-muted px-2 py-0.5 font-sans text-[12px]">
                    {key}
                  </kbd>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}

export function MeetingInfo({ title, roomId, onInvite, className }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" aria-label="Meeting info" title="Meeting info" className={className}>
          <Info className="h-5 w-5" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={14} className="w-[min(320px,calc(100vw-24px))] rounded-2xl">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        <p className="mt-2 text-[12px] text-muted-foreground">Room code</p>
        <p className="text-[14px] font-medium">{roomId}</p>
        <p className="mt-2 text-[12px] text-muted-foreground">Link</p>
        <p className="break-all text-[13px]">{window.location.href}</p>
        <button
          type="button"
          onClick={onInvite}
          className="mt-3 flex h-9 items-center gap-2 rounded-full px-3 text-[13px] font-semibold text-primary outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Copy className="h-4 w-4" aria-hidden="true" />
          Copy invite
        </button>
      </PopoverContent>
    </Popover>
  );
}
