import { useId } from "react";
import { cn } from "@/lib/utils";

// ReflectIQ's AI mark: a lit glass orb. It stands for the assistant wherever an
// AI action is offered — never a star.
export default function AiMark({ className }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("h-4 w-4 shrink-0", className)}>
      <defs>
        <linearGradient id={`ai-orb-${id}`} x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8b5cf6" />
          <stop offset="0.52" stopColor="#5b6bff" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
        <radialGradient id={`ai-glow-${id}`} cx="0.32" cy="0.26" r="0.72">
          <stop stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="0.55" stopColor="#ffffff" stopOpacity="0.14" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="12" cy="12" r="9.4" fill={`url(#ai-orb-${id})`} />
      <circle cx="12" cy="12" r="9.4" fill={`url(#ai-glow-${id})`} />
      <circle cx="12" cy="12" r="8.9" fill="none" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="0.9" />
    </svg>
  );
}
