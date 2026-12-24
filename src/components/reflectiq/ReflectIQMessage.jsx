import { Check, Copy, Paperclip, Sparkles, Wand2 } from "lucide-react";
import { toast } from "sonner";
import ReflectIQMarkdown from "@/components/reflectiq/ReflectIQMarkdown";
import { cn } from "@/lib/utils";

// One turn of the conversation. Anything ReflectIQ proposes for the file — words
// or formatting — waits here until the author presses the button that applies it.
export default function ReflectIQMessage({ message, onInsert, insertLabel, onApply }) {
  const mine = message.role === "user";
  const actions = Array.isArray(message.actions) ? message.actions : [];
  const files = Array.isArray(message.files) ? message.files : [];

  return (
    <div className={cn("flex gap-2", mine ? "justify-end" : "justify-start")}>
      {!mine && (
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-white">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      )}
      <div className="max-w-[86%] space-y-2">
        <div
          className={cn(
            "rounded-[18px] px-3.5 py-2 leading-relaxed",
            mine
              ? "bg-ink text-sm text-white"
              : "border border-line bg-surface text-ink shadow-soft"
          )}
        >
          {files.length > 0 && (
            <div className="mb-1.5 flex flex-wrap gap-1">
              {files.map((file, index) => (
                <span
                  key={`${file.name}-${index}`}
                  className={cn(
                    "inline-flex max-w-[200px] items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium",
                    mine ? "bg-white/20" : "bg-muted text-ink-muted"
                  )}
                >
                  <Paperclip className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{file.name}</span>
                </span>
              ))}
            </div>
          )}
          {mine ? <span className="whitespace-pre-wrap">{message.text}</span> : <ReflectIQMarkdown text={message.text} />}
        </div>

        {!mine && message.insert && (
          <div className="space-y-1.5">
            <pre className="max-h-44 overflow-auto whitespace-pre-wrap rounded-lg border border-line bg-muted/60 p-2.5 font-mono text-[11px] leading-relaxed text-ink">
              {message.insert}
            </pre>
            <div className="flex items-center gap-1.5">
              {onInsert && (
                <button
                  type="button"
                  onClick={() => onInsert(message)}
                  disabled={message.inserted}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold transition-colors",
                    message.inserted
                      ? "bg-emerald-500/10 text-emerald-600"
                      : "bg-primary text-primary-foreground hover:brightness-110"
                  )}
                >
                  {message.inserted ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {message.inserted ? "Added" : insertLabel}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(message.insert);
                  toast.success("Copied");
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold text-ink-muted transition-colors hover:bg-muted hover:text-ink"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy
              </button>
            </div>
          </div>
        )}

        {!mine && actions.length > 0 && onApply && (
          <button
            type="button"
            onClick={() => onApply(message)}
            disabled={message.applied}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold transition-colors",
              message.applied
                ? "bg-emerald-500/10 text-emerald-600"
                : "border border-line text-ink hover:border-primary/40 hover:text-primary"
            )}
          >
            {message.applied ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {message.applied ? "Formatting applied" : "Apply formatting"}
          </button>
        )}
      </div>
    </div>
  );
}