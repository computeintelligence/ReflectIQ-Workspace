import { Link } from "@tanstack/react-router";
import AiMark from "@/components/reflectiq/AiMark";
import { Maximize2 } from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useReflectIQ } from "@/components/reflectiq/reflectiq-context";
import ReflectIQChat from "@/components/reflectiq/ReflectIQChat";

// ReflectIQ beside the studio that is open: the conversation, the file creation
// and the approval steps, all without leaving the page being edited.
export default function ReflectIQPanel() {
  const { open, setOpen, session } = useReflectIQ();

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 border-line bg-canvas p-0 sm:max-w-[420px]"
      >
        <header className="flex items-center gap-2.5 border-b border-line bg-surface py-3 pl-4 pr-10">
          <SheetTitle className="sr-only">ReflectIQ assistant</SheetTitle>
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <AiMark className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold leading-tight text-ink">ReflectIQ</p>
            <p className="truncate text-[11px] leading-tight text-ink-muted">
              {session?.label ? `Working in ${session.label}` : "Your workspace assistant"}
            </p>
          </div>
          <Link
            to="/reflectiq"
            onClick={() => setOpen(false)}
            aria-label="Open ReflectIQ full page"
            title="Open full page"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-muted hover:text-ink"
          >
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
          </Link>
        </header>

        <ReflectIQChat />
      </SheetContent>
    </Sheet>
  );
}