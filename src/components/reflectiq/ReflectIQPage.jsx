import { useCallback, useRef } from "react";
import AssistBubble from "@/components/reflectiq/AssistBubble";
import ChatHeader from "@/components/reflectiq/ChatHeader";
import ChatRail from "@/components/reflectiq/ChatRail";
import ReflectIQChat from "@/components/reflectiq/ReflectIQChat";
import ReflectIQAssistantPanel from "@/components/reflectiq/ReflectIQAssistantPanel";

// ReflectIQ on its own page, away from any editor: a full conversation that can
// also design and deliver finished files. Three columns — where you can go, the
// conversation, and what it can read.
export default function ReflectIQPage({ initialPrompt }) {
  const composerRef = useRef(null);

  // The rail's plus and the floating tip both land the author in the composer;
  // nothing here can empty a transcript the provider keeps, so neither claims to.
  const focusComposer = useCallback(() => {
    const node = composerRef.current;
    if (!node) return;
    node.focus();
    const end = typeof node.value === "string" ? node.value.length : 0;
    node.setSelectionRange?.(end, end);
  }, []);

  return (
    <div className="rounded-[26px] bg-[linear-gradient(165deg,hsl(214_48%_96%)_0%,hsl(219_38%_94%)_48%,hsl(226_42%_93%)_100%)] p-2 sm:p-3">
      <div className="flex h-[calc(100svh-12.5rem)] min-h-[480px] overflow-hidden rounded-[20px] border border-line bg-surface shadow-[0_24px_60px_-42px_rgba(15,23,42,0.45)] md:h-[calc(100svh-10rem)]">
        <ChatRail onNewMessage={focusComposer} />

        <div className="flex min-w-0 flex-1 flex-col">
          <ChatHeader />
          <ReflectIQChat
            variant="page"
            composerRef={composerRef}
            initialPrompt={initialPrompt}
            overlay={<AssistBubble onAsk={focusComposer} />}
          />
        </div>

        <aside className="hidden w-[286px] shrink-0 border-l border-line bg-surface min-[960px]:flex min-[960px]:flex-col xl:w-[300px]">
          <ReflectIQAssistantPanel />
        </aside>
      </div>
    </div>
  );
}
