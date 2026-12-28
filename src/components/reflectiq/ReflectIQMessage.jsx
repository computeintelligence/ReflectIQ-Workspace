import { useState } from "react";
import { Brain, Check, ChevronDown, Copy, Paperclip, Wand2 } from "lucide-react";
import AiMark from "@/components/reflectiq/AiMark";
import { toast } from "sonner";
import ReflectIQMarkdown from "@/components/reflectiq/ReflectIQMarkdown";
import AssistantAvatar from "@/components/reflectiq/AssistantAvatar";
import { cn } from "@/lib/utils";

// The quiet row of controls under an answer: only the things this turn can
// actually do — copy the words, add them to the file, apply the formatting.
function MessageActions({ children }) {
  return <div className="flex flex-wrap items-center gap-1">{children}</div>;
}

// How ReflectIQ approached the answer: the plan it set and what it did, folded
// away so it never pushes the answer down unless the person wants to read it.
function Thinking({ steps }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-1.5">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-full py-0.5 pr-1.5 text-[11px] font-medium text-ink-muted transition-colors hover:text-ink"
      >
        <Brain className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
        {open ? "Hide thinking" : "Show thinking"}
        <ChevronDown className={cn("h-3 w-3 transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open && (
        <ol className="mt-1.5 space-y-1 border-l border-line pl-3 text-[11.5px] leading-relaxed text-ink-muted">
          {steps.map((step, index) => (
            <li key={`${index}-${step.slice(0, 12)}`}>{step}</li>
          ))}
        </ol>
      )}
    </div>
  );
}

// One turn of the conversation. Anything ReflectIQ proposes for the file — words
// or formatting — waits here until the author presses the button that applies it.
export default function ReflectIQMessage({ message, onInsert, insertLabel, onApply }) {
  const mine = message.role === "user";
  const actions = Array.isArray(message.actions) ? message.actions : [];
  const files = Array.isArray(message.files) ? message.files : [];

  const copy = () => {
    navigator.clipboard?.writeText(message.insert || message.text || "");
    toast.success("Copied");
  };

  return (
    <div className={cn("flex gap-2.5", mine ? "justify-end" : "justify-start")}>
      {!mine && <AssistantAvatar />}

      <div className={cn("min-w-0 space-y-2", mine ? "flex max-w-[85%] flex-col items-end" : "max-w-[86%] flex-1")}>
        {files.length > 0 && (
          <div className={cn("flex flex-wrap gap-1", mine && "justify-end")}>
            {files.map((file, index) => (
              <span
                key={`${file.name}-${index}`}
                className="inline-flex max-w-[200px] items-center gap-1 rounded-full border border-line bg-canvas px-2 py-0.5 text-[10px] font-medium text-ink-muted"
              >
                <Paperclip className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{file.name}</span>
              </span>
            ))}
          </div>
        )}

        {mine ? (
          <div className="rounded-[18px] rounded-br-md bg-ink px-3.5 py-2.5 text-sm leading-relaxed text-white">
            <span className="whitespace-pre-wrap">{message.text}</span>
          </div>
        ) : (
          <div className="pt-0.5 text-ink">
            {Array.isArray(message.thinking) && message.thinking.length > 0 && <Thinking steps={message.thinking} />}
            <ReflectIQMarkdown text={message.text} />
          </div>
        )}

        {!mine && message.insert && (
          <pre className="max-h-44 overflow-auto whitespace-pre-wrap rounded-xl border border-line bg-canvas/70 p-2.5 font-mono text-[11px] leading-relaxed text-ink">
            {message.insert}
          </pre>
        )}

        {!mine && (
          <MessageActions>
            {message.insert && onInsert && (
              <button
                type="button"
                onClick={() => onInsert(message)}
                disabled={message.inserted}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold transition-colors",
                  message.inserted ? "bg-emerald-500/10 text-emerald-600" : "bg-ink text-white hover:opacity-90"
                )}
              >
                {message.inserted ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <AiMark className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {message.inserted ? "Added" : insertLabel}
              </button>
            )}

            {actions.length > 0 && onApply && (
              <button
                type="button"
                onClick={() => onApply(message)}
                disabled={message.applied}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold transition-colors",
                  message.applied
                    ? "bg-emerald-500/10 text-emerald-600"
                    : "border border-line text-ink hover:border-ink/25 hover:bg-canvas"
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

            <button
              type="button"
              onClick={copy}
              aria-label={message.insert ? "Copy this draft" : "Copy this reply"}
              title="Copy"
              className="inline-flex h-7 items-center gap-1.5 rounded-full px-2 text-[11px] font-medium text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy
            </button>
          </MessageActions>
        )}
      </div>
    </div>
  );
}
