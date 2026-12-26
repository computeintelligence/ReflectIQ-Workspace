import { useRef, useState } from "react";
import AiMark from "@/components/reflectiq/AiMark";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUp, Loader2 } from "lucide-react";
import { PANEL } from "@/components/automations/helpers";
import { draftAutomation } from "@/lib/automation-fns";
import { createAutomation } from "@/lib/automations/client";
import { cn } from "@/lib/utils";

const MIN = 8;
const EXAMPLES = [
  ["Thank people who fill in a form", "When someone fills in my form, add their answers to a spreadsheet and email them a thank you."],
  ["Alert me to urgent email", "When a new email arrives, judge how urgent it is and notify me only if it needs an answer today."],
  ["Monday report", "Every Monday at 8:00, summarise last week's form answers in a document and tell me when it is ready."],
];

export default function PromptCard({ onCreated }) {
  const draft = useServerFn(draftAutomation);
  const [prompt, setPrompt] = useState("");
  const input = useRef(null);
  const drafted = useRef(null);
  const build = useMutation({
    mutationFn: async (text) => {
      // A draft that couldn't be saved is kept, so trying again only saves it.
      if (drafted.current?.text !== text) drafted.current = { text, result: await draft({ data: { prompt: text, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone } }) };
      return createAutomation(drafted.current.result);
    },
    onSuccess: ({ id }) => onCreated(id),
  });
  const text = prompt.trim();
  const ready = text.length >= MIN && !build.isPending;
  const submit = (event) => {
    event?.preventDefault();
    if (ready) build.mutate(text);
  };

  return (
    <form onSubmit={submit} className={cn(PANEL, "p-4 transition-shadow focus-within:ring-ring/50 sm:p-5")}>
      <div className="flex items-start gap-3">
        <AiMark className="mt-0.5 h-5 w-5 shrink-0 text-brand-violet" strokeWidth={1.6} aria-hidden="true" />
        <textarea
          ref={input}
          rows={2}
          value={prompt}
          maxLength={1200}
          readOnly={build.isPending}
          aria-label="Describe what should happen"
          placeholder="Describe what should happen…"
          onChange={(event) => {
            setPrompt(event.target.value);
            build.reset();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) submit(event);
          }}
          className="min-h-[52px] w-full min-w-0 resize-none bg-transparent text-[15px] leading-relaxed text-ink outline-none [field-sizing:content] placeholder:text-ink-muted"
        />
      </div>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-1 basis-64 flex-wrap gap-1.5">
          {EXAMPLES.map(([label, words]) => (
            <button
              key={label}
              type="button"
              disabled={build.isPending}
              onClick={() => {
                setPrompt(words);
                build.reset();
                input.current?.focus();
              }}
              className="h-8 rounded-full px-3 text-[12.5px] text-ink-muted ring-1 ring-line/80 transition-colors hover:bg-muted hover:text-ink disabled:opacity-50"
            >
              {label}
            </button>
          ))}
        </div>
        <button type="submit" disabled={!ready} className="btn-brand ml-auto inline-flex h-10 items-center gap-2 rounded-full px-4 text-[13.5px] font-medium disabled:pointer-events-none disabled:opacity-40">
          {build.isPending ? "Building" : "Build it"}
          {build.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ArrowUp className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />}
        </button>
      </div>
      <p role="status" className={build.isPending ? "mt-3 text-[13px] text-ink-muted" : "sr-only"}>
        {build.isPending && "Choosing the steps and filling them in. It opens as a draft for you to check."}
      </p>
      {build.isError && <p role="alert" className="mt-3 text-[13px] text-destructive">{build.error.message || "We couldn't build that."} Your words are still here, so you can try again.</p>}
    </form>
  );
}
