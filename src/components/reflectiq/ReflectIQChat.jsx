import AssistantAvatar from "@/components/reflectiq/AssistantAvatar";
import Conversation from "@/components/reflectiq/Conversation";
import ReflectIQComposer from "@/components/reflectiq/ReflectIQComposer";
import { useReflectIQ } from "@/components/reflectiq/reflectiq-context";

const SUGGESTIONS = {
  docx: ["Draft an executive summary", "Rewrite this in a plainer tone", "Centre the title and make it larger"],
  sheet: ["Build a budget table", "Add a totals column", "Explain these numbers in three lines"],
  slides: ["Turn this into a five-slide outline", "Write speaker notes for this slide", "Draft a title slide"],
  form: ["Draft a customer feedback form", "Add fields for a job application", "Make these questions clearer"],
  design: ["Write a headline for this design", "Give me three title options", "Shorten the subhead"],
  pdf: ["What should I check before signing?", "What belongs in a signature block?"],
  storage: ["How should I organise these files?", "Suggest a naming convention"],
  general: ["A poster for a jazz night", "A one-page project brief", "A pricing sheet for my services", "A five-slide pitch deck"],
};

function Opening() {
  const { session, send } = useReflectIQ();
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5">
        <AssistantAvatar />
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink">Ask me anything, or hand me a whole file.</p>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            {session?.label
              ? `I can read what's open in ${session.label}, draft content for it, and restyle it. Nothing changes until you press the button that applies it.`
              : "Describe any document, deck, spreadsheet, poster or flyer. I read your Storage and anything you attach, then design the finished file for you."}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5 sm:pl-9">
        {(SUGGESTIONS[session?.studio] || SUGGESTIONS.general).map((suggestion) => (
          <button key={suggestion} type="button" onClick={() => send(suggestion)} className="rounded-full border border-line bg-surface px-3 py-1.5 text-left text-[11px] text-ink-muted transition-colors hover:border-ink/20 hover:text-ink">
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}

// The assistant beside an open editor: the same conversation as its own page,
// with suggestions that fit what is being edited.
export default function ReflectIQChat() {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Conversation className="px-4 py-4" empty={<Opening />} />
      <ReflectIQComposer />
    </div>
  );
}
