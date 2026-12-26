import { Eye, Loader2, PauseCircle, PencilLine } from "lucide-react";
import { cn } from "@/lib/utils";

// What ReflectIQ may do with one app. The level is saved per app for this
// person, and the assistant reads it before it offers any of that app's tools.
export const ACCESS_OPTIONS = [
  {
    value: "write",
    label: "Read & write",
    description: "ReflectIQ can read this app and act in it — send, create, reply, update.",
    icon: PencilLine,
  },
  {
    value: "read",
    label: "Read only",
    description: "ReflectIQ can look things up in this app but never changes anything.",
    icon: Eye,
  },
  {
    value: "paused",
    label: "Paused",
    description: "ReflectIQ ignores this app completely until you turn it back on.",
    icon: PauseCircle,
  },
];

export default function PermissionControls({ value, onChange, saving }) {
  return (
    <div role="radiogroup" aria-label="What ReflectIQ may do with this app" className="grid gap-2.5 sm:grid-cols-3">
      {ACCESS_OPTIONS.map((option) => {
        const active = value === option.value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            disabled={saving}
            className={cn(
              "flex h-full flex-col rounded-2xl border p-3.5 text-left transition disabled:opacity-70",
              active
                ? "border-ink/60 bg-surface shadow-soft ring-1 ring-ink/40"
                : "border-line/80 bg-surface hover:border-ink/25"
            )}
          >
            <span className="flex items-center gap-2">
              <Icon
                className={cn("h-4 w-4", active ? "text-ink" : "text-ink-muted")}
                strokeWidth={1.6}
                aria-hidden="true"
              />
              <span className="text-[13px] font-medium text-ink">{option.label}</span>
              {active && saving && <Loader2 className="ml-auto h-3.5 w-3.5 animate-spin text-ink-muted" aria-hidden="true" />}
            </span>
            <span className="mt-1.5 text-[11px] leading-relaxed text-ink-muted">{option.description}</span>
          </button>
        );
      })}
    </div>
  );
}
