import { X } from "lucide-react";

// The tools that need room sit beside the page; on a phone they rise from the
// bottom so the page above stays in view.
export default function SidePanel({ title, onClose, children }) {
  return (
    <aside aria-label={title} className="fixed inset-x-0 bottom-0 z-40 flex max-h-[46vh] flex-col rounded-t-2xl border border-line bg-white text-[13px] text-[#262626] shadow-2xl md:static md:z-auto md:max-h-none md:w-[296px] md:shrink-0 md:rounded-none md:border-y-0 md:border-r-0 md:shadow-none">
      <header className="flex h-10 shrink-0 items-center justify-between border-b border-[#e7e9ee] px-3">
        <h2 className="text-[13px] font-semibold">{title}</h2>
        <button type="button" aria-label={`Close ${title}`} onClick={onClose} className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-[#f1f3f7]"><X className="h-4 w-4" aria-hidden="true" /></button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </aside>
  );
}
