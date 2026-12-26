import { useState } from "react";
import AiMark from "@/components/reflectiq/AiMark";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, X } from "lucide-react";
import { proofreadMailText, rewriteMailText } from "@/lib/mail-ai-fns";
import { cn } from "@/lib/utils";

// The writing tools beside a message box. Proofread names what is wrong and can
// apply every fix at once; the rewrites show the new wording before it replaces
// anything, so the person always keeps the last word.
const REWRITES = [
  { id: "improve", label: "Improve" },
  { id: "shorten", label: "Shorten" },
  { id: "expand", label: "Add detail" },
  { id: "formal", label: "Formal" },
  { id: "friendly", label: "Friendly" },
];

export default function WritingTools({ value, onChange, disabled }) {
  const proofread = useServerFn(proofreadMailText);
  const rewrite = useServerFn(rewriteMailText);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const text = String(value || "");

  const runProofread = async () => {
    if (text.trim().length < 3) {
      setError("Write a little more before proofreading.");
      return;
    }
    setBusy("proofread");
    setError("");
    setResult(null);
    try {
      const answer = await proofread({ data: { text: text.slice(0, 8000) } });
      setResult({ kind: "issues", ...answer });
    } catch (problem) {
      setError(problem?.message || "The proofreader didn't answer. Try again.");
    } finally {
      setBusy("");
    }
  };

  const runRewrite = async (action) => {
    if (text.trim().length < 3) {
      setError("Write a little more first.");
      return;
    }
    setBusy(action);
    setError("");
    setResult(null);
    try {
      const answer = await rewrite({ data: { text: text.slice(0, 8000), action } });
      setResult({ kind: "text", text: answer?.text || "" });
    } catch (problem) {
      setError(problem?.message || "The writing assistant didn't answer. Try again.");
    } finally {
      setBusy("");
    }
  };

  const applyFixes = () => {
    let next = result?.corrected || "";
    if (!next) {
      next = text;
      for (const issue of result?.issues || []) {
        next = next.replace(issue.original, issue.suggestion);
      }
    }
    onChange(next);
    setResult(null);
  };

  const working = Boolean(busy);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted">
          <AiMark className="h-3.5 w-3.5 text-brand-violet" strokeWidth={1.6} aria-hidden="true" />
          AI writing
        </span>
        <ToolButton onClick={runProofread} busy={busy === "proofread"} disabled={disabled || working} emphasis>
          Proofread
        </ToolButton>
        {REWRITES.map((action) => (
          <ToolButton
            key={action.id}
            onClick={() => runRewrite(action.id)}
            busy={busy === action.id}
            disabled={disabled || working}
          >
            {action.label}
          </ToolButton>
        ))}
      </div>

      {error && <p className="mt-2 text-[12px] font-medium text-destructive">{error}</p>}

      {result?.kind === "text" && result.text && (
        <div className="mt-2 rounded-2xl border border-line/70 bg-canvas/60 p-3">
          <p className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words text-[12.5px] leading-relaxed text-ink/90">
            {result.text}
          </p>
          <div className="mt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setResult(null)}
              className="h-8 rounded-full border border-line px-3.5 text-[12px] font-medium text-ink-muted transition-colors hover:bg-surface hover:text-ink"
            >
              Keep mine
            </button>
            <button
              type="button"
              onClick={() => {
                onChange(result.text);
                setResult(null);
              }}
              className="btn-brand inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Use this
            </button>
          </div>
        </div>
      )}

      {result?.kind === "issues" && (
        <div className="mt-2 rounded-2xl border border-line/70 bg-canvas/60 p-3">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[12px] font-medium text-ink">
              {result.issues.length
                ? `${result.issues.length} ${result.issues.length === 1 ? "suggestion" : "suggestions"}`
                : "No problems found — this reads clean."}
            </p>
            <button
              type="button"
              onClick={() => setResult(null)}
              aria-label="Close suggestions"
              className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-surface hover:text-ink"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
            </button>
          </div>

          {result.issues.length > 0 && (
            <>
              <ul className="mt-2 max-h-40 space-y-1.5 overflow-y-auto">
                {result.issues.map((issue, index) => (
                  <li key={`${issue.original}-${index}`} className="text-[12px] leading-snug text-ink-muted">
                    <span className="text-ink/80 line-through decoration-destructive/60">{issue.original}</span>
                    {issue.suggestion && <span className="ml-1.5 font-medium text-ink">→ {issue.suggestion}</span>}
                    {issue.note && <span className="mt-0.5 block text-[11.5px]">{issue.note}</span>}
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={applyFixes}
                  className="btn-brand inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Apply all fixes
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function ToolButton({ children, onClick, busy, disabled, emphasis }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex h-7 items-center gap-1 rounded-full border bg-surface px-3 text-[11.5px] font-medium transition-colors",
        emphasis ? "border-ink/25 text-ink hover:border-ink/50" : "border-line text-ink-muted hover:bg-canvas hover:text-ink",
        disabled && "cursor-not-allowed opacity-50"
      )}
    >
      {busy && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
