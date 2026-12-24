import { useState } from "react";
import { Sparkles, X } from "lucide-react";
import AssistantAvatar from "@/components/reflectiq/AssistantAvatar";

// A small helper card floating over the conversation, offering the one thing it
// can actually do: put the cursor in the composer.
export default function AssistBubble({ onAsk }) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 hidden justify-end px-4 md:flex">
      <div className="pointer-events-auto flex max-w-[262px] items-start gap-2.5 rounded-2xl border border-line bg-surface/95 p-3 shadow-lift backdrop-blur">
        <AssistantAvatar className="h-8 w-8" />
        <div className="min-w-0">
          <p className="text-[11px] font-medium leading-relaxed text-ink">Stuck on something? Ask ReflectIQ.</p>
          <div className="mt-2 flex items-center gap-1">
            <button
              type="button"
              onClick={onAsk}
              className="inline-flex h-7 items-center gap-1 rounded-full bg-ink px-2.5 text-[11px] font-semibold text-white transition-opacity hover:opacity-90"
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Ask now
            </button>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Dismiss this tip"
              title="Dismiss"
              className="flex h-7 w-7 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
