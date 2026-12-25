import { useCallback, useRef, useState } from "react";
import AssistBubble from "@/components/reflectiq/AssistBubble";
import ChatHeader from "@/components/reflectiq/ChatHeader";
import ChatHistory from "@/components/reflectiq/ChatHistory";
import ReflectIQChat from "@/components/reflectiq/ReflectIQChat";
import ReflectIQAssistantPanel from "@/components/reflectiq/ReflectIQAssistantPanel";
import { useReflectIQ } from "@/components/reflectiq/reflectiq-context";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

// ReflectIQ on its own page, away from any editor: a full-window conversation
// that can also design and deliver finished files, beside the recent chats and
// what the assistant can read.
export default function ReflectIQPage({ initialPrompt }) {
  const composerRef = useRef(null);
  const { newChat } = useReflectIQ();
  const [historyOpen, setHistoryOpen] = useState(false);

  const focusComposer = useCallback(() => {
    const node = composerRef.current;
    if (!node) return;
    node.focus();
    const end = typeof node.value === "string" ? node.value.length : 0;
    node.setSelectionRange?.(end, end);
  }, []);

  const startChat = () => {
    newChat();
    focusComposer();
  };

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-surface">
      <main className="flex min-w-0 flex-1 flex-col">
        <ChatHeader onNewChat={startChat} onShowHistory={() => setHistoryOpen(true)} />
        <ReflectIQChat
          variant="page"
          composerRef={composerRef}
          initialPrompt={initialPrompt}
          overlay={<AssistBubble onAsk={focusComposer} />}
        />
      </main>

      <aside className="hidden w-[286px] shrink-0 border-l border-line bg-surface min-[960px]:flex min-[960px]:flex-col xl:w-[300px]">
        <ReflectIQAssistantPanel />
      </aside>

      <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
        <SheetContent side="right" className="w-[86%] max-w-[320px] overflow-y-auto border-line bg-surface p-4">
          <SheetTitle className="px-2 pb-4 text-[15px] font-semibold text-ink">Recent chats</SheetTitle>
          <ChatHistory onOpened={() => setHistoryOpen(false)} />
        </SheetContent>
      </Sheet>
    </div>
  );
}
