import { useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";
import { useReflectIQ } from "@/components/reflectiq/reflectiq-context";
import ReflectIQMessage from "@/components/reflectiq/ReflectIQMessage";
import ReflectIQComposer from "@/components/reflectiq/ReflectIQComposer";
import AssistantAvatar from "@/components/reflectiq/AssistantAvatar";
import ArtifactCard from "@/components/reflectiq/ArtifactCard";
import { cn } from "@/lib/utils";

const SUGGESTIONS = {
  docx: ["Draft an executive summary", "Rewrite this in a plainer tone", "Centre the title and make it larger"],
  sheet: ["Build a budget table", "Add a totals column", "Explain these numbers in three lines"],
  slides: ["Turn this into a five-slide outline", "Write speaker notes for this slide", "Draft a title slide"],
  form: ["Draft a customer feedback form", "Add fields for a job application", "Make these questions clearer"],
  design: ["Write a headline for this design", "Give me three title options", "Shorten the subhead"],
  pdf: ["What should I check before signing?", "What belongs in a signature block?"],
  storage: ["How should I organise these files?", "Suggest a naming convention"],
  general: [
    "A poster for a jazz night",
    "A one-page project brief",
    "A pricing sheet for my services",
    "A five-slide pitch deck",
  ],
};

// The assistant itself: the conversation, its suggestions, the approval steps
// that write into the open studio, and the finished files. The side panel and
// the dedicated page render this same surface, so both carry every feature.
export default function ReflectIQChat({ variant = "panel", composerRef, overlay, initialPrompt }) {
  const {
    session,
    chatId,
    messages,
    send,
    busy,
    composing,
    error,
    insert,
    applyActions,
    artifact,
    clearArtifact,
  } = useReflectIQ();
  const scroller = useRef(null);
  const page = variant === "page";

  useEffect(() => {
    const node = scroller.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, busy, artifact, composing]);

  const suggestions = SUGGESTIONS[session?.studio] || SUGGESTIONS.general;
  const insertLabel = session?.insertLabel ? `Insert into ${session.insertLabel}` : "Insert";
  const working = busy || composing;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={scroller}
          className={cn(
            "flex-1 space-y-4 overflow-y-auto",
            page ? "mx-auto w-full max-w-[680px] px-4 py-5 sm:px-5" : "px-4 py-4"
          )}
        >
          {messages.length === 0 && !artifact && (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5">
                <AssistantAvatar />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">Ask me anything, or hand me a whole file.</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    {session?.label
                      ? `I can read what's open in ${session.label}, draft content for it, and restyle it — nothing changes until you press the button that applies it.`
                      : "Describe any document, deck, spreadsheet, poster or flyer — no project needed, and no format to pick. I read your Storage and anything you attach, then design the finished file for you to download or keep."}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 pl-0 sm:pl-9">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => send(suggestion)}
                    className="rounded-full border border-line bg-surface px-3 py-1.5 text-left text-[11px] font-medium text-ink-muted transition-colors hover:border-ink/20 hover:text-ink"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message, index) => (
            <ReflectIQMessage
              key={`${message.role}-${index}`}
              message={message}
              onInsert={session?.canInsert ? insert : null}
              insertLabel={insertLabel}
              onApply={session?.canFormat ? applyActions : null}
            />
          ))}

          {working && (
            <div className="flex items-start gap-2.5">
              <AssistantAvatar />
              <div className="flex items-center gap-2 pt-1 text-xs text-ink-muted">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                {composing ? "Designing your file…" : "ReflectIQ is thinking…"}
              </div>
            </div>
          )}

          {artifact && <ArtifactCard key={chatId} artifact={artifact} onDismiss={clearArtifact} />}

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"
            >
              {error}
            </p>
          )}
        </div>

        {overlay}
      </div>

      <ReflectIQComposer variant={variant} composerRef={composerRef} initialPrompt={initialPrompt} />
    </div>
  );
}
