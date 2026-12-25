import { useMemo, useState } from "react";
import { ChevronDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { buildMatcher, countMatches } from "@/lib/find";
import { cn } from "@/lib/utils";

// Find and replace inside the page being written. The page owns the text, so
// jumping, replacing one and replacing all go through it — with the case and
// regular-expression switches handed along.
export default function FindReplace({ content, onFind, onReplace, onReplaceAll, onClose }) {
  const [query, setQuery] = useState("");
  const [replacement, setReplacement] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [regex, setRegex] = useState(false);

  const options = { caseSensitive, regex };
  const count = useMemo(
    () => countMatches(content, buildMatcher(query, { caseSensitive, regex })),
    [content, query, caseSensitive, regex]
  );

  const submit = (event) => {
    event.preventDefault();
    onFind(query, options);
  };

  const toggleClass = (on) =>
    cn(
      "flex h-9 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-semibold transition-colors",
      on ? "bg-brand-violet/10 text-brand-violet" : "text-ink-muted hover:bg-muted hover:text-ink"
    );

  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2 border-b border-line bg-canvas px-3 py-2">
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Find in this chapter"
          aria-label="Find in this chapter"
          className="h-9 min-w-0 rounded-lg border-line bg-surface text-sm"
        />
        <button
          type="button"
          onClick={() => setCaseSensitive((value) => !value)}
          aria-pressed={caseSensitive}
          aria-label="Match case"
          title="Match case"
          className={toggleClass(caseSensitive)}
        >
          Aa
        </button>
        <button
          type="button"
          onClick={() => setRegex((value) => !value)}
          aria-pressed={regex}
          aria-label="Use a regular expression"
          title="Regular expression"
          className={toggleClass(regex)}
        >
          .*
        </button>
        <span className="shrink-0 text-[11px] tabular-nums text-ink-muted">{query ? `${count} found` : ""}</span>
        <button
          type="button"
          onClick={() => onFind(query, options)}
          disabled={!count}
          aria-label="Find next match"
          title="Find next"
          className="flex h-9 w-8 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-muted hover:text-ink disabled:opacity-40"
        >
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        <Input
          value={replacement}
          onChange={(event) => setReplacement(event.target.value)}
          placeholder="Replace with"
          aria-label="Replace with"
          className="h-9 min-w-0 rounded-lg border-line bg-surface text-sm"
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => onReplace(query, replacement, options)}
          disabled={!count}
          className="h-9 shrink-0 rounded-lg border-line px-3 text-xs font-semibold"
        >
          Replace
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => onReplaceAll(query, replacement, options)}
          disabled={!count}
          className="h-9 shrink-0 rounded-lg border-line px-3 text-xs font-semibold"
        >
          All
        </Button>
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Close find and replace"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-muted hover:text-ink"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </form>
  );
}