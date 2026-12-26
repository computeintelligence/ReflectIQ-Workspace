import { Loader2, Power, PowerOff, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";

function Action({ icon: Icon, label, danger, ...props }) {
  return (
    <button type="button" aria-label={label} title={label} className={cn("inline-flex h-9 items-center gap-2 rounded-full px-3 text-[13px] transition-colors hover:bg-muted disabled:opacity-40", danger ? "text-destructive" : "text-ink")} {...props}>
      <Icon className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

// Floats at the foot of the list while something is selected.
export default function BulkBar({ items, busy, onApply, onDelete, onClear }) {
  const off = items.filter((item) => !item.active);
  const on = items.filter((item) => item.active);
  return (
    <div className="pointer-events-none sticky bottom-24 z-20 mt-4 flex justify-center md:bottom-4">
      <div role="toolbar" aria-label="Selected automations" className="pointer-events-auto flex items-center gap-1 rounded-full bg-surface p-1.5 pl-4 shadow-lift ring-1 ring-line">
        <span role="status" className="flex items-center gap-2 whitespace-nowrap pr-1 text-[13px] text-ink-muted">
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {items.length} selected
        </span>
        <Action icon={Power} label="Turn on" disabled={busy || !off.length} onClick={() => onApply("on", off)} />
        <Action icon={PowerOff} label="Turn off" disabled={busy || !on.length} onClick={() => onApply("off", on)} />
        <Action icon={Trash2} label="Delete" danger disabled={busy} onClick={() => onDelete(items)} />
        <button type="button" onClick={onClear} disabled={busy} aria-label="Clear the selection" title="Clear" className="grid h-9 w-9 place-items-center rounded-full text-ink-muted hover:bg-muted hover:text-ink">
          <X className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
