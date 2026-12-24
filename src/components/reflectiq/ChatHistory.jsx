import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import { backend } from "@/api/backend";

const DAY = 86400000;

// Calendar days, not elapsed hours: a document opened at 11pm belongs to yesterday.
function dayGap(iso) {
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return Number.POSITIVE_INFINITY;
  const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return Math.round((startOfDay(new Date()) - startOfDay(then)) / DAY);
}

const GROUPS = [
  { label: "Today", match: (gap) => gap <= 0 },
  { label: "Yesterday", match: (gap) => gap === 1 },
  { label: "Previous 7 Days", match: (gap) => gap > 1 && gap < 7 },
  { label: "Earlier", match: () => true },
];

function groupByDay(documents) {
  return GROUPS.map((group, index) => ({
    label: group.label,
    entries: documents.filter((document) => {
      const gap = dayGap(document.updated_date || document.created_date || document.last_opened_at);
      const earlierThanThisGroup = GROUPS.slice(0, index).some((previous) => previous.match(gap));
      return !earlierThanThisGroup && group.match(gap);
    }),
  })).filter((group) => group.entries.length > 0);
}

// The files the author touched most recently, grouped the way a chat app groups
// its threads — real work, not invented conversation titles.
export default function ChatHistory() {
  const [documents, setDocuments] = useState(null);

  useEffect(() => {
    let alive = true;
    backend.entities.Book.list({ sort: "-updated_date", limit: 5 })
      .then((page) => {
        if (!alive) return;
        const items = Array.isArray(page) ? page : page?.items || [];
        setDocuments(items.filter(Boolean));
      })
      .catch(() => {
        if (alive) setDocuments([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (documents === null) {
    return <p className="px-2 text-[11px] text-ink-muted">Loading your recent work…</p>;
  }

  if (!documents.length) {
    return (
      <p className="px-2 text-[11px] leading-relaxed text-ink-muted">
        Nothing opened yet — your newest documents appear here.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {groupByDay(documents).map((group) => (
        <div key={group.label}>
          <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted/70">
            {group.label}
          </p>
          <ul className="space-y-0.5">
            {group.entries.map((document) => (
              <li key={document.id}>
                <Link
                  to="/composer/$bookId"
                  params={{ bookId: document.id }}
                  title={document.title || "Untitled document"}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] font-medium text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{document.title || "Untitled document"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
