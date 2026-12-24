import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { FileText, Loader2, Search } from "lucide-react";
import { backend } from "@/api/backend";
import { KIND_META, docPath } from "@/lib/office";
import { cn } from "@/lib/utils";

// The workspace search in the top bar: books and every saved file, opened from
// one field.
export default function GlobalSearch({ className }) {
  const navigate = useNavigate();
  const [term, setTerm] = useState("");
  const [debounced, setDebounced] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(term.trim()), 250);
    return () => clearTimeout(timer);
  }, [term]);

  useEffect(() => {
    if (debounced.length < 2) {
      setResults([]);
      setLoading(false);
      return undefined;
    }
    let alive = true;
    setLoading(true);

    Promise.all([
      backend.entities.Book.filter(
        { title: { $regex: debounced, $options: "i" } },
        { sort: "-updated_date", limit: 4 }
      ).catch(() => ({ items: [] })),
      backend.entities.DocFile.filter(
        { title: { $regex: debounced, $options: "i" } },
        { sort: "-updated_date", limit: 6 }
      ).catch(() => ({ items: [] })),
    ]).then(([books, files]) => {
      if (!alive) return;
      setResults([
        ...(books?.items || []).map((book) => ({
          id: `book-${book.id}`,
          title: book.title || "Untitled book",
          label: "Book",
          to: `/composer/${book.id}`,
        })),
        ...(files?.items || []).map((file) => ({
          id: `file-${file.id}`,
          title: file.title || "Untitled",
          label: KIND_META[file.kind]?.label || "File",
          to: docPath(file),
        })),
      ]);
      setLoading(false);
    });

    return () => {
      alive = false;
    };
  }, [debounced]);

  const open = (result) => {
    setTerm("");
    setResults([]);
    setFocused(false);
    navigate({ to: result.to });
  };

  const showResults = focused && debounced.length >= 2;

  return (
    <div ref={box} className={cn("relative", className)}>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
        aria-hidden="true"
      />
      <input
        type="search"
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => window.setTimeout(() => setFocused(false), 120)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && results[0]) open(results[0]);
          if (event.key === "Escape") setTerm("");
        }}
        placeholder="Search your workspace"
        aria-label="Search your workspace"
        className="h-9 w-full rounded-lg border border-line bg-canvas pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted/80 focus:border-primary/60 focus:bg-surface focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />

      {showResults && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-lg border border-line bg-surface shadow-soft">
          {loading && results.length === 0 ? (
            <p className="flex items-center gap-2 px-3 py-3 text-xs text-ink-muted">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Searching…
            </p>
          ) : results.length === 0 ? (
            <p className="px-3 py-3 text-xs text-ink-muted">Nothing matches “{debounced}”.</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto py-1">
              {results.map((result) => (
                <li key={result.id}>
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => open(result)}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors hover:bg-muted"
                  >
                    <FileText className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate text-[13px] text-ink">{result.title}</span>
                    <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                      {result.label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}