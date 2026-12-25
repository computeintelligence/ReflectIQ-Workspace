import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ChevronDown,
  ClipboardList,
  FileText,
  PanelRight,
  Presentation,
  Share2,
  Table2,
} from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import ChatHistory from "@/components/reflectiq/ChatHistory";
import { useReflectIQ } from "@/components/reflectiq/reflectiq-context";
import { detectFileRequest } from "@/lib/reflectiq-intent";
import { cn } from "@/lib/utils";

// What ReflectIQ can read, how to share it, the previous chats, and the
// requests worth starting with — every entry sends the same message the
// composer would.
const SOURCES = [
  {
    kind: "docx",
    label: "Documents",
    to: "/composer",
    icon: FileText,
    tile: "bg-brand-blue/10 text-brand-blue",
  },
  {
    kind: "slides",
    label: "Decks",
    to: "/slides",
    icon: Presentation,
    tile: "bg-brand-violet/10 text-brand-violet",
  },
  {
    kind: "sheet",
    label: "Sheets",
    to: "/sheets",
    icon: Table2,
    tile: "bg-emerald-500/10 text-emerald-600",
  },
  {
    kind: "form",
    label: "Forms",
    to: "/forms",
    icon: ClipboardList,
    tile: "bg-amber-500/10 text-amber-600",
  },
];

const PROMPTS = [
  { group: "Create", items: ["A poster for a jazz night", "A one-page project brief"] },
  { group: "Improve", items: ["Rewrite this in a plainer tone", "Tighten this paragraph"] },
];

function SectionLabel({ children }) {
  return (
    <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted/70">{children}</p>
  );
}

export default function ReflectIQAssistantPanel() {
  const { session, send, compose } = useReflectIQ();
  const [counts, setCounts] = useState(null);

  useEffect(() => {
    let alive = true;
    Promise.all(SOURCES.map((source) => backend.entities.DocFile.count({ kind: source.kind }).catch(() => 0)))
      .then((values) => {
        if (alive) setCounts(values);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const ask = (text) => {
    const wanted = !session ? detectFileRequest(text) : null;
    if (wanted) compose(wanted.kind, text, wanted.flavor);
    else send(text);
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied");
    } catch {
      toast.error("We couldn't copy the link.");
    }
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="flex shrink-0 items-center gap-1.5 border-b border-line px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold leading-tight text-ink">ReflectIQ</p>
          <p className="mt-0.5 truncate text-[11px] leading-tight text-ink-muted">Assistant</p>
        </div>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-muted/70" aria-hidden="true" />
        <PanelRight className="h-3.5 w-3.5 shrink-0 text-ink-muted/70" aria-hidden="true" />
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4">
        <section aria-label="Sources">
          <SectionLabel>Sources</SectionLabel>
          <ul className="space-y-0.5">
            {SOURCES.map(({ kind, label, to, icon: Icon, tile }, index) => (
              <li key={kind}>
                <Link
                  to={to}
                  title={`Open ${label}`}
                  className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-[12px] font-medium text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
                >
                  <span
                    className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-lg", tile)}
                    aria-hidden="true"
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0 flex-1 truncate">{label}</span>
                  <span className="shrink-0 text-[11px] tabular-nums text-ink-muted/80">
                    {counts ? counts[index] : "—"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={share}
            className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-ink text-[12px] font-semibold text-white transition-opacity hover:opacity-90"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            Share
          </button>
        </section>

        <section aria-label="Recent chats">
          <SectionLabel>Recent chats</SectionLabel>
          <ChatHistory />
        </section>

        <section aria-label="Quick asks">
          <SectionLabel>Quick asks</SectionLabel>
          {PROMPTS.map((group) => (
            <div key={group.group} className="mb-2 last:mb-0">
              <p className="px-2 pb-0.5 text-[11px] font-semibold text-ink-muted/80">{group.group}</p>
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item}>
                    <button
                      type="button"
                      onClick={() => ask(item)}
                      title={item}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
                    >
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full border border-line" aria-hidden="true" />
                      <span className="truncate">{item}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
