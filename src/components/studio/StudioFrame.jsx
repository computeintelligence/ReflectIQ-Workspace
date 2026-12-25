import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import UserAvatar from "@/components/UserAvatar";
import ReflectIQButton from "@/components/reflectiq/ReflectIQButton";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";

// The writing studio takes over the window: one slim header, then the page.
// Moving between pages happens inside the composer's own menu bar. `flush` fills
// the window exactly — the studio inside scrolls, the page never does.
export default function StudioFrame({ title, subtitle, actions, children, flush = false }) {
  const { user } = useAuth();

  return (
    <div className={flush ? "flex h-[100svh] flex-col overflow-hidden bg-canvas" : "min-h-[100svh] bg-canvas"}>
      <header
        className={cn(
          "pt-safe z-30 border-b border-line bg-surface/85 shadow-[0_8px_24px_-22px_rgba(30,27,75,0.5)] backdrop-blur-xl print:hidden",
          flush ? "shrink-0" : "sticky top-0"
        )}
      >
        <div className="flex h-14 items-center gap-2 px-2 sm:px-3">
          <Link
            to="/home"
            aria-label="Back to your workspace"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-muted hover:text-ink"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
          <BrandLogo size={24} showWordmark={false} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold leading-tight text-ink">{title}</p>
            {subtitle && <p className="truncate text-[11px] leading-tight text-ink-muted">{subtitle}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <ReflectIQButton />
            {actions}
          </div>
          <Link
            to="/profile"
            aria-label="Your profile"
            className="ml-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
          >
            <UserAvatar user={user} size="sm" />
          </Link>
        </div>
      </header>

      <main
        className={
          flush
            ? "flex min-h-0 flex-1 flex-col overflow-hidden px-2 py-2 sm:px-3 sm:py-3"
            : "px-3 py-3 sm:px-4 sm:py-4"
        }
      >
        {children}
      </main>
    </div>
  );
}