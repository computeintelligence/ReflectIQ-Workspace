import AiMark from "@/components/reflectiq/AiMark";
import { cn } from "@/lib/utils";

// ReflectIQ's face in a conversation: one dark round mark, used by every reply
// so the assistant reads the same in the empty state and in the transcript.
export default function AssistantAvatar({ className }) {
  return (
    <span
      aria-hidden="true"
      className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-white", className)}
    >
      <AiMark className="h-3.5 w-3.5" />
    </span>
  );
}
