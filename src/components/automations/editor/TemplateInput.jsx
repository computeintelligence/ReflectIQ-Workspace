import { useRef, useState } from "react";
import { Braces } from "lucide-react";
import StepIcon from "@/components/automations/StepIcon";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useStepFields } from "@/components/automations/editor/step-fields-context";
import { renderText } from "@/lib/automations/template";
import { cn } from "@/lib/utils";

export const INPUT =
  "w-full rounded-xl border border-line bg-surface px-3 text-[13px] text-ink outline-none placeholder:text-ink-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60";

// A text field that can take values from earlier steps. The picker inserts at
// the cursor, and the line below shows how it reads with the last run's data.
export default function TemplateInput({ id, value, onChange, multiline = false, placeholder, label }) {
  const { variables, sample } = useStepFields();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const field = useRef(null);
  const cursor = useRef(null);
  const text = value ?? "";
  const words = query.trim().toLowerCase();
  const groups = variables
    .map((group) => ({ ...group, items: group.items.filter((item) => `${group.label} ${item.label} ${item.path}`.toLowerCase().includes(words)) }))
    .filter((group) => group.items.length);

  const keepCursor = (event) => {
    cursor.current = [event.target.selectionStart, event.target.selectionEnd];
  };
  const insert = (token) => {
    const [start, end] = cursor.current || [text.length, text.length];
    onChange(text.slice(0, start) + token + text.slice(end));
    setOpen(false);
    setQuery("");
    const caret = start + token.length;
    cursor.current = [caret, caret];
    requestAnimationFrame(() => {
      field.current?.focus();
      field.current?.setSelectionRange(caret, caret);
    });
  };

  const preview = text.includes("{{") && Object.keys(sample).length ? renderText(text, sample).trim() : "";
  const Field = multiline ? "textarea" : "input";

  return (
    <div>
      <div className="relative">
        <Field
          ref={field}
          id={id}
          aria-label={label}
          value={text}
          rows={multiline ? 5 : undefined}
          onChange={(event) => {
            onChange(event.target.value);
            keepCursor(event);
          }}
          onSelect={keepCursor}
          placeholder={placeholder}
          spellCheck={multiline}
          className={cn(INPUT, "pr-10", multiline ? "resize-y py-2 leading-relaxed" : "h-9")}
        />
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="Insert a value from an earlier step"
              title="Insert a value from an earlier step"
              className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-lg text-primary transition-colors hover:bg-primary/10"
            >
              <Braces className="h-4 w-4" aria-hidden="true" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-[300px] rounded-2xl border-line bg-surface p-0">
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Find a value"
              aria-label="Find a value"
              className="h-10 w-full rounded-t-2xl border-b border-line bg-transparent px-3 text-[13px] text-ink outline-none placeholder:text-ink-muted"
            />
            <div className="max-h-72 overflow-y-auto p-2">
              {groups.map((group) => (
                <section key={group.key} aria-label={group.label} className="mb-2 last:mb-0">
                  <p className="flex items-center gap-1.5 px-1.5 py-1 text-xs font-semibold text-ink">
                    {group.kind && <StepIcon kind={group.kind} className="h-5 w-5 rounded-md" />}
                    <span className="truncate">{group.label}</span>
                  </p>
                  {group.items.map((item) => (
                    <button
                      key={item.token}
                      type="button"
                      onClick={() => insert(item.token)}
                      title={item.token}
                      className="flex w-full items-baseline gap-2 rounded-lg px-1.5 py-1.5 text-left transition-colors hover:bg-canvas"
                    >
                      <span className="max-w-[60%] shrink-0 truncate text-[12.5px] text-ink">{item.label}</span>
                      <span className="min-w-0 flex-1 truncate text-right text-[11px] text-ink-muted">{item.sample}</span>
                    </button>
                  ))}
                </section>
              ))}
              {!groups.length && <p className="p-2 text-[12.5px] text-ink-muted">Nothing matches.</p>}
            </div>
          </PopoverContent>
        </Popover>
      </div>
      {preview && <p className="mt-1 line-clamp-2 break-words text-[11.5px] text-ink-muted">Last run: {preview.slice(0, 200)}</p>}
    </div>
  );
}
