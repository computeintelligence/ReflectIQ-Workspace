import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DOCS_FONTS, FONT_GROUPS } from "@/lib/docs-editor";
import { cn } from "@/lib/utils";

// The font picker as a gallery: every family drawn in its own face, grouped the
// way type is usually grouped, so you choose by eye rather than by name.
export default function FontGallery({ value, onPick }) {
  const [open, setOpen] = useState(false);
  const current = DOCS_FONTS.find((font) => font.id === value) || DOCS_FONTS[0];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Font"
          title="Font"
          className="flex h-7 w-[124px] shrink-0 items-center justify-between gap-1 rounded-md border border-line bg-surface px-1.5 text-[11px] font-medium text-ink"
        >
          <span className="truncate" style={{ fontFamily: current.stack }}>
            {current.label}
          </span>
          <ChevronDown className="h-3 w-3 shrink-0 text-ink-muted" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[340px] p-2">
        <div className="max-h-[54vh] space-y-3 overflow-y-auto pr-1">
          {FONT_GROUPS.map((group) => (
            <div key={group.id}>
              <p className="px-1 pb-1 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                {group.label}
              </p>
              <div className="grid grid-cols-2 gap-1">
                {DOCS_FONTS.filter((font) => font.group === group.id).map((font) => (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() => {
                      onPick(font.id);
                      setOpen(false);
                    }}
                    className={cn(
                      "rounded-lg border px-2 py-1.5 text-left transition-colors",
                      font.id === current.id
                        ? "border-brand-violet bg-brand-violet/5"
                        : "border-transparent hover:border-line hover:bg-muted"
                    )}
                  >
                    <span
                      className="block truncate text-[12px] font-medium text-ink"
                      style={{ fontFamily: font.stack }}
                    >
                      {font.label}
                    </span>
                    <span
                      className="block truncate text-[10px] text-ink-muted"
                      style={{ fontFamily: font.stack }}
                    >
                      Aa Bb Cc 123
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}