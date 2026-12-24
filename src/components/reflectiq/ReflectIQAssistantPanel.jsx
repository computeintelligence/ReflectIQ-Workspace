import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ChevronDown,
  ClipboardList,
  FileText,
  Presentation,
  Share2,
  Sparkles,
  Table2,
} from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { useReflectIQ } from "@/components/reflectiq/reflectiq-context";
import { detectFileRequest } from "@/lib/reflectiq-intent";

const SOURCES = [
  { kind: "docx", label: "Documents", to: "/composer", icon: FileText },
  { kind: "slides", label: "Decks", to: "/slides", icon: Presentation },
  { kind: "sheet", label: "Sheets", to: "/sheets", icon: Table2 },
  { kind: "form", label: "Forms", to: "/forms", icon: ClipboardList },
];

const PROMPTS = [
  { group: "Create", items: ["A poster for a jazz night", "A one-page project brief"] },
  { group: "Improve", items: ["Rewrite this in a plainer tone", "Tighten this paragraph"] },
];

// Beside the conversation: what ReflectIQ can read, and the requests worth
// starting with. Everything here sends the same message the composer would.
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
    <aside className="space-y-3">
      <div className="rounded-2xl border border-line bg-surface/85 p-3 backdrop-blur">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink">
          <Sparkles className="h-3.5 w-3.5 text-brand-violet" aria-hidden="true" />
          ReflectIQ
          <ChevronDown className="h-3 w-3 text-ink-muted" aria-hidden="true" />
        </span>

        <p className="mt-3 px-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted/80">Can read</p>
        <ul className="mt-1 space-y-0.5">
          {SOURCES.map(({ kind, label, to, icon: Icon }, index) => (
            <li key={kind}>
              <Link
                to={to}
                className="flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-[12px] font-medium text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
              >
                <Icon className="h-4 w-4 shrink-0 text-brand-violet" aria-hidden="true" />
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
      </div>

      <div className="rounded-2xl border border-line bg-surface/85 p-3 backdrop-blur">
        {PROMPTS.map((group) => (
          <div key={group.group} className="mb-2 last:mb-0">
            <p className="flex items-center gap-1 px-1 text-[11px] font-semibold text-ink-muted">
              {group.group}
              <ChevronDown className="h-3 w-3" aria-hidden="true" />
            </p>
            <ul className="mt-1 space-y-0.5">
              {group.items.map((item) => (
                <li key={item}>
                  <button
                    type="button"
                    onClick={() => ask(item)}
                    className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1.5 text-left text-[12px] text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
                  >
                    <span className="h-3 w-3 shrink-0 rounded-full border border-line" aria-hidden="true" />
                    <span className="truncate">{item}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </aside>
  );
}