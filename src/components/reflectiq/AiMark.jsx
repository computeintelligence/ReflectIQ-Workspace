import { cn } from "@/lib/utils";

// ReflectIQ's AI mark: the assistant's bot from the AI page, wherever an AI action
// is offered — never a star, never an orb.
export default function AiMark({ className }) {
  return <img src="/images/robot.webp" alt="" aria-hidden="true" className={cn("h-4 w-4 shrink-0 object-contain", className)} />;
}
