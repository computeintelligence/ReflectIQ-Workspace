import { Plug } from "lucide-react";
import { cn } from "@/lib/utils";

// The app's mark from Composio's logo service, with a neutral tile behind it so
// a missing or slow logo still reads as a card instead of a hole.
export default function IntegrationLogo({ app, className, imageClassName }) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-2xl border border-line/70 bg-canvas/60",
        className
      )}
    >
      {app?.logo ? (
        <img
          src={app.logo}
          alt=""
          className={cn("h-5 w-5 object-contain", imageClassName)}
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      ) : (
        <Plug className="h-4 w-4 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
      )}
    </span>
  );
}
