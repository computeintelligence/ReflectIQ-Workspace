import { ChevronDown } from "lucide-react";
import { useReflectIQ } from "@/components/reflectiq/reflectiq-context";

// The top of the conversation: the assistant's name, and which file it is
// reading right now when a studio has registered one.
export default function ChatHeader() {
  const { session } = useReflectIQ();

  return (
    <header className="shrink-0 border-b border-line/70 px-4 py-2.5 text-center">
      <div className="flex items-center justify-center gap-1">
        <h1 className="text-[13px] font-semibold leading-tight tracking-tight text-ink">ReflectIQ</h1>
        <ChevronDown className="h-3.5 w-3.5 text-ink-muted/70" aria-hidden="true" />
      </div>
      <p className="mt-0.5 truncate text-[11px] leading-tight text-ink-muted">
        {session?.label || "Workspace assistant"}
      </p>
    </header>
  );
}
