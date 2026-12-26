import { useState } from "react";
import AiMark from "@/components/reflectiq/AiMark";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, SpellCheck, Wand2 } from "lucide-react";
import { checkChapterText, polishChapterText, reviewChapterText } from "@/lib/ai-fns";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const REVIEW_STYLES = {
  clarity: "bg-brand-blue/10 text-brand-blue",
  grammar: "bg-brand-violet/10 text-brand-violet",
  pacing: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  repetition: "bg-brand-pink/15 text-brand-pink",
  structure: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
};

const CHECK_STYLES = {
  spelling: "bg-destructive/10 text-destructive",
  grammar: "bg-brand-violet/10 text-brand-violet",
  punctuation: "bg-brand-blue/10 text-brand-blue",
  style: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  repetition: "bg-brand-pink/15 text-brand-pink",
};

export default function WritingTools({
  title,
  text,
  onUseText,
  open: controlledOpen,
  onOpenChange,
  hideTrigger = false,
  tab: controlledTab,
  onTabChange,
  scopeLabel = null,
  onFixIssue,
  onRewrite,
}) {
  const check = useServerFn(checkChapterText);
  const review = useServerFn(reviewChapterText);
  const polish = useServerFn(polishChapterText);

  const [localOpen, setLocalOpen] = useState(false);
  const [localTab, setLocalTab] = useState("check");
  const open = controlledOpen ?? localOpen;
  const setOpen = onOpenChange ?? setLocalOpen;
  const tab = controlledTab ?? localTab;
  const setTab = onTabChange ?? setLocalTab;
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);

  const [checks, setChecks] = useState(null);
  const [applied, setApplied] = useState([]);
  const [result, setResult] = useState(null);
  const [polished, setPolished] = useState(null);

  // A highlighted passage can be shorter than a whole chapter and still worth a
  // check, so the bar drops when the tools are working on a selection.
  const tooShort = (text || "").trim().length < (scopeLabel ? 12 : 40);

  const reset = () => {
    setChecks(null);
    setApplied([]);
    setResult(null);
    setPolished(null);
    setError(null);
  };

  // The server accepts up to 20,000 characters; a long chapter is trimmed rather
  // than failing the whole request.
  const payload = () => ({ title: title || "", text: (text || "").slice(0, 20000) });

  const runCheck = async () => {
    setBusy("check");
    setError(null);
    setChecks(null);
    try {
      const response = await check({ data: payload() });
      setChecks(response?.issues || []);
    } catch (checkError) {
      setError(checkError?.message || "The check didn't come back. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  const applyIssue = (issue, index) => {
    if (onFixIssue) {
      if (onFixIssue(issue)) setApplied((prev) => [...prev, index]);
      else setError("That phrase has already changed — run the check again.");
      return;
    }
    const at = text.indexOf(issue.original);
    if (at === -1) {
      setError("That phrase has already changed — run the check again.");
      return;
    }
    onUseText(text.slice(0, at) + issue.suggestion + text.slice(at + issue.original.length));
    setApplied((prev) => [...prev, index]);
  };

  const applyAll = () => {
    if (onFixIssue) {
      setApplied(checks.map((_, index) => index).filter((index) => applied.includes(index) || onFixIssue(checks[index])));
      return;
    }
    let next = text;
    const done = [...applied];
    checks.forEach((issue, index) => {
      if (done.includes(index)) return;
      const at = next.indexOf(issue.original);
      if (at === -1) return;
      next = next.slice(0, at) + issue.suggestion + next.slice(at + issue.original.length);
      done.push(index);
    });
    onUseText(next);
    setApplied(done);
  };

  const runReview = async () => {
    setBusy("review");
    setError(null);
    setResult(null);
    try {
      setResult(await review({ data: payload() }));
    } catch (reviewError) {
      setError(reviewError?.message || "The review didn't come back. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  const runPolish = async () => {
    if (onRewrite) {
      setOpen(false);
      onRewrite();
      return;
    }
    setBusy("polish");
    setError(null);
    setPolished(null);
    try {
      const response = await polish({ data: payload() });
      if (!response?.text) setError("The rewrite came back empty. Please try again.");
      else setPolished(response.text);
    } catch (polishError) {
      setError(polishError?.message || "The rewrite didn't come back. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  const pending = (checks || []).filter((_, index) => !applied.includes(index)).length;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      {!hideTrigger && (
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="h-10 rounded-xl border-line bg-surface px-3 text-xs font-semibold text-ink"
          >
            <AiMark className="mr-1.5 h-4 w-4 text-brand-violet" aria-hidden="true" />
            Writing tools
          </Button>
        </DialogTrigger>
      )}

      <DialogContent className="rounded-[24px] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Writing tools</DialogTitle>
          <DialogDescription>
            Check this chapter, get a review, or ask for a rewrite. Each request uses your AI credits.
          </DialogDescription>
        </DialogHeader>

        {scopeLabel && (
          <p className="rounded-xl bg-brand-violet/10 p-2.5 text-xs font-medium leading-relaxed text-brand-violet">
            {scopeLabel}
          </p>
        )}

        {tooShort && (
          <p className="rounded-xl bg-muted/70 p-3 text-sm text-ink-muted">
            {scopeLabel ? "Select a little more text to work on." : "Write at least a paragraph before running a tool."}
          </p>
        )}

        {error && (
          <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </p>
        )}

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid w-full grid-cols-3 rounded-xl bg-muted p-1">
            <TabsTrigger value="check" className="rounded-lg text-xs font-semibold">
              Check
            </TabsTrigger>
            <TabsTrigger value="review" className="rounded-lg text-xs font-semibold">
              Review
            </TabsTrigger>
            <TabsTrigger value="rewrite" className="rounded-lg text-xs font-semibold">
              Rewrite
            </TabsTrigger>
          </TabsList>

          <TabsContent value="check" className="mt-3 space-y-3">
            {checks === null && (
              <Button
                type="button"
                onClick={runCheck}
                disabled={tooShort || Boolean(busy)}
                className="btn-brand h-11 w-full rounded-full px-4 text-sm font-semibold"
              >
                {busy === "check" ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <SpellCheck className="mr-2 h-4 w-4" aria-hidden="true" />
                )}
                Check spelling & grammar
              </Button>
            )}

            {busy === "check" && (
              <p className="text-center text-xs text-ink-muted">Reading every line…</p>
            )}

            {checks && checks.length === 0 && (
              <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                Nothing to fix in this chapter.
              </p>
            )}

            {checks && checks.length > 0 && (
              <>
                <ul className="max-h-[44vh] space-y-2 overflow-y-auto pr-1">
                  {checks.map((issue, index) => {
                    const done = applied.includes(index);
                    return (
                      <li
                        key={`${issue.type}-${index}`}
                        className={cn("rounded-xl border border-line p-3", done && "opacity-55")}
                      >
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]",
                            CHECK_STYLES[issue.type] || CHECK_STYLES.style
                          )}
                        >
                          {issue.type}
                        </span>
                        <p className="mt-2 text-sm leading-relaxed text-ink">
                          <span className="text-ink-muted line-through">{issue.original}</span>
                          <span aria-hidden="true" className="mx-1.5 text-ink-muted">
                            →
                          </span>
                          <span className="font-medium">{issue.suggestion}</span>
                        </p>
                        {issue.note && <p className="mt-1 text-xs leading-relaxed text-ink-muted">{issue.note}</p>}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => applyIssue(issue, index)}
                          disabled={done}
                          className="mt-2 h-8 rounded-lg border-line px-2.5 text-xs font-semibold"
                        >
                          {done ? "Applied" : "Apply"}
                        </Button>
                      </li>
                    );
                  })}
                </ul>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    type="button"
                    onClick={applyAll}
                    disabled={pending === 0}
                    className="btn-brand h-10 flex-1 rounded-full px-3 text-xs font-semibold"
                  >
                    <Check className="mr-2 h-4 w-4" aria-hidden="true" />
                    Apply {pending} fix{pending === 1 ? "" : "es"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={runCheck}
                    disabled={Boolean(busy)}
                    className="h-10 rounded-xl border-line px-3 text-xs font-semibold"
                  >
                    Check again
                  </Button>
                </div>
              </>
            )}
          </TabsContent>

          <TabsContent value="review" className="mt-3 space-y-3">
            {!result && (
              <Button
                type="button"
                onClick={runReview}
                disabled={tooShort || Boolean(busy)}
                className="btn-brand h-11 w-full rounded-full px-4 text-sm font-semibold"
              >
                {busy === "review" ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <AiMark className="mr-2 h-4 w-4" aria-hidden="true" />
                )}
                Review this chapter
              </Button>
            )}

            {result && (
              <div className="max-h-[52vh] space-y-3 overflow-y-auto">
                <div className="flex items-center gap-3 rounded-xl border border-line bg-canvas p-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-violet/10 text-sm font-bold text-brand-violet">
                    {result.score}
                  </span>
                  <p className="text-sm leading-relaxed text-ink">{result.summary || "No summary came back."}</p>
                </div>

                {result.issues?.length > 0 && (
                  <ul className="space-y-2">
                    {result.issues.map((issue, index) => (
                      <li key={`${issue.type}-${index}`} className="rounded-xl border border-line p-3">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]",
                            REVIEW_STYLES[issue.type] || REVIEW_STYLES.clarity
                          )}
                        >
                          {issue.type}
                        </span>
                        {issue.quote && (
                          <p className="mt-2 border-l-2 border-line pl-2.5 text-sm italic text-ink">
                            “{issue.quote}”
                          </p>
                        )}
                        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{issue.note}</p>
                      </li>
                    ))}
                  </ul>
                )}

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setResult(null)}
                  className="h-10 w-full rounded-xl border-line text-xs font-semibold"
                >
                  Close the review
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="rewrite" className="mt-3 space-y-3">
            {!polished && (
              <Button
                type="button"
                onClick={runPolish}
                disabled={tooShort || Boolean(busy)}
                className="btn-brand h-11 w-full rounded-full px-4 text-sm font-semibold"
              >
                {busy === "polish" ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Wand2 className="mr-2 h-4 w-4" aria-hidden="true" />
                )}
                Polish the writing
              </Button>
            )}

            {polished && (
              <div className="space-y-3">
                <div className="max-h-[44vh] overflow-y-auto rounded-xl border border-line bg-canvas p-3">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{polished}</p>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    type="button"
                    onClick={() => {
                      onUseText(polished);
                      setPolished(null);
                      setOpen(false);
                    }}
                    className="btn-brand h-11 flex-1 rounded-full px-4 text-sm font-semibold"
                  >
                    <Check className="mr-2 h-4 w-4" aria-hidden="true" />
                    Use this version
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setPolished(null)}
                    className="h-11 flex-1 rounded-xl border-line px-4 text-sm font-semibold"
                  >
                    Keep mine
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}