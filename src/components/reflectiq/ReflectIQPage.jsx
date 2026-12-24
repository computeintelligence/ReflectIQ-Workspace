import ReflectIQChat from "@/components/reflectiq/ReflectIQChat";
import ReflectIQAssistantPanel from "@/components/reflectiq/ReflectIQAssistantPanel";

// ReflectIQ on its own page, away from any editor: a full conversation that can
// also design and deliver finished files, with what it can read beside it.
export default function ReflectIQPage() {
  return (
    <div className="chat-canvas flex h-[calc(100svh-7.5rem)] min-h-[560px] overflow-hidden rounded-[26px] border border-line shadow-soft">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex shrink-0 items-center justify-center border-b border-white/50 px-4 py-2.5">
          <h1 className="text-[12px] font-semibold text-ink">ReflectIQ</h1>
        </div>
        <ReflectIQChat variant="page" />
      </div>

      <aside className="hidden w-[252px] shrink-0 overflow-y-auto border-l border-white/60 bg-surface/55 p-3 backdrop-blur md:block">
        <ReflectIQAssistantPanel />
      </aside>
    </div>
  );
}