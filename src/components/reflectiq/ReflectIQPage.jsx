import { useState } from "react";
import AiComposer from "@/components/reflectiq/AiComposer";
import AiHistoryPanel from "@/components/reflectiq/AiHistoryPanel";
import AiTopbar from "@/components/reflectiq/AiTopbar";
import AiWelcome from "@/components/reflectiq/AiWelcome";
import Conversation from "@/components/reflectiq/Conversation";
import { useReflectIQ } from "@/components/reflectiq/reflectiq-context";
import useComposer from "@/components/reflectiq/useComposer";

// ReflectIQ on its own page, away from any editor: a conversation that can also
// design and deliver finished files, with previous chats beside it.
export default function ReflectIQPage({ initialPrompt }) {
  const { newChat } = useReflectIQ();
  const composer = useComposer({ initialPrompt });
  const [historyOpen, setHistoryOpen] = useState(false);

  const startChat = () => {
    newChat();
    setHistoryOpen(false);
    composer.focus();
  };

  return (
    <div className="relative flex min-h-0 flex-1 overflow-hidden">
      {historyOpen && <AiHistoryPanel onClose={() => setHistoryOpen(false)} onNewChat={startChat} />}

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <AiTopbar
          onNewChat={startChat}
          onOpenHistory={() => setHistoryOpen((current) => !current)}
          historyOpen={historyOpen}
        />
        <Conversation
          className="px-4 pb-5"
          contentClassName="mx-auto w-full max-w-[528px] xl:max-w-[660px]"
          empty={<AiWelcome onPick={(prompt) => { composer.setDraft(prompt); requestAnimationFrame(composer.focus); }} />}
        />
        <div className="shrink-0 px-3 pb-3 md:px-4 md:pb-7"><AiComposer composer={composer} /></div>
      </div>
    </div>
  );
}
