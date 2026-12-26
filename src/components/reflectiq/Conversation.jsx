import { useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";
import ArtifactCard from "@/components/reflectiq/ArtifactCard";
import AssistantAvatar from "@/components/reflectiq/AssistantAvatar";
import ReflectIQMessage from "@/components/reflectiq/ReflectIQMessage";
import { useReflectIQ } from "@/components/reflectiq/reflectiq-context";
import { cn } from "@/lib/utils";

// The conversation so far, with the approval steps that write into the open
// studio and any finished file. `empty` stands in until something is said.
export default function Conversation({ empty, className, contentClassName }) {
  const { session, chatId, messages, busy, composing, error, insert, applyActions, artifact, clearArtifact } = useReflectIQ();
  const scroller = useRef(null);
  const blank = messages.length === 0 && !artifact;
  const working = busy || composing;
  const insertLabel = session?.insertLabel ? `Insert into ${session.insertLabel}` : "Insert";

  useEffect(() => {
    const node = scroller.current;
    if (node && !blank) node.scrollTop = node.scrollHeight;
  }, [messages, busy, artifact, composing, blank]);

  return (
    <div ref={scroller} className={cn("min-h-0 flex-1 overflow-y-auto", className)}>
      {blank && empty}
      <div className={cn("space-y-4", contentClassName)}>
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
    </div>
  );
}
