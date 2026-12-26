import { Check, Loader2 } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const HEAD = {
  docx: { title: "Proofreading", note: "Spelling, grammar and punctuation in this document." },
  sheet: { title: "Sheet check", note: "Formulas, numbers and consistency in this sheet." },
  slides: { title: "Slide check", note: "The words on your slides — spelling, grammar and consistency." },
  form: { title: "Form check", note: "Questions, labels and options before you share this form." },
};

const TYPE_STYLE = {
  spelling: "bg-destructive/10 text-destructive",
  grammar: "bg-brand-violet/10 text-brand-violet",
  punctuation: "bg-brand-blue/10 text-brand-blue",
  style: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  clarity: "bg-brand-pink/15 text-brand-pink",
  consistency: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  formula: "bg-brand-violet/10 text-brand-violet",
  number: "bg-brand-blue/10 text-brand-blue",
};

// Every suggestion the bot found, with the fix and the ignore on the same row.
// The list is the same in every studio; only the checks behind it differ.
export default function ProofPanel({ open, onClose, mode = "docx", issues = [], checking, error, onFix, onJump, onIgnore }) {
  const head = HEAD[mode] || HEAD.docx;

  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose?.()}>
      <SheetContent side="right" className="w-full max-w-sm overflow-y-auto border-line bg-canvas p-3">
        <SheetHeader className="px-1 pb-2">
          <SheetTitle className="text-sm font-semibold text-ink">{head.title}</SheetTitle>
          <p className="text-[11px] leading-relaxed text-ink-muted">{head.note}</p>
        </SheetHeader>

        {error && (
          <p role="alert" className="mb-2 rounded-xl bg-destructive/10 p-2.5 text-[11px] text-destructive">
            {error}
          </p>
        )}

        {checking && (
          <p className="mb-2 flex items-center gap-1.5 text-[11px] text-ink-muted">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            Reading your file…
          </p>
        )}

        {!checking && issues.length === 0 && (
          <p className="rounded-xl bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
            {error ? "Nothing new came back." : "Nothing to fix here."}
          </p>
        )}

        <ul className="space-y-2">
          {issues.map((issue) => (
            <li key={issue.id} className="rounded-xl border border-line bg-surface p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]",
                    TYPE_STYLE[issue.type] || TYPE_STYLE.style
                  )}
                >
                  {issue.type}
                </span>
                {issue.where && (
                  <button
                    type="button"
                    onClick={() => onJump?.(issue)}
                    className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-brand-violet hover:bg-brand-violet/10"
                  >
                    {issue.where}
                  </button>
                )}
              </div>

              <p className="mt-1.5 text-xs leading-relaxed text-ink">
                <span className="text-ink-muted line-through">{issue.original}</span>
                {issue.suggestion ? (
                  <>
                    <span aria-hidden="true" className="mx-1.5 text-ink-muted">
                      →
                    </span>
                    <span className="font-semibold">{issue.suggestion}</span>
                  </>
                ) : null}
              </p>

              {issue.note && <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">{issue.note}</p>}

              <div className="mt-2 flex items-center gap-1.5">
                {issue.suggestion ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onFix?.(issue)}
                    className="btn-brand h-7 rounded-full px-2.5 text-[11px] font-semibold"
                  >
                    <Check className="mr-1 h-3 w-3" aria-hidden="true" />
                    Fix
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onIgnore?.(issue)}
                  className="h-7 rounded-lg border-line px-2.5 text-[11px] font-semibold text-ink-muted"
                >
                  Ignore
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}