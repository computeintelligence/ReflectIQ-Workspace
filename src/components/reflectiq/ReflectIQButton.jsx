import { useNavigate } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { useReflectIQ } from "@/components/reflectiq/reflectiq-context";
import { cn } from "@/lib/utils";

// The way into ReflectIQ. Beside an editor it opens over the file being edited;
// with nothing open it is a destination of its own.
export default function ReflectIQButton({ variant = "bar", className }) {
  const { open, setOpen, session } = useReflectIQ();
  const navigate = useNavigate();

  const activate = () => {
    if (session) setOpen(true);
    else navigate({ to: "/reflectiq" });
  };

  if (variant === "floating") {
    return (
      <button
        type="button"
        onClick={activate}
        aria-label="Ask ReflectIQ"
        className={cn(
          "fixed bottom-20 right-4 z-30 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg transition-transform hover:scale-[1.02] print:hidden md:bottom-6 md:right-6",
          className
        )}
      >
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        ReflectIQ
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={activate}
      aria-label="Ask ReflectIQ"
      aria-expanded={session ? open : undefined}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-ink transition-colors hover:border-primary/40 hover:text-primary sm:px-3",
        className
      )}
    >
      <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
      <span className="hidden sm:inline">ReflectIQ</span>
    </button>
  );
}