import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowUp, Sparkles } from "lucide-react";
import { greeting, firstName } from "@/lib/format";
import { cn } from "@/lib/utils";

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "write", label: "Write" },
  { id: "design", label: "Design" },
  { id: "analyze", label: "Analyze" },
  { id: "organize", label: "Organize" },
];

const SUGGESTIONS = {
  all: [
    "Draft a one-page project brief",
    "Design a launch poster for my product",
    "Turn my notes into a five-slide deck",
    "Summarize my latest document",
  ],
  write: [
    "Write a friendly follow-up email to a client",
    "Draft a one-page project brief",
    "Rewrite my bio in three short paragraphs",
    "Write a product description for my store",
  ],
  design: [
    "Design a launch poster for my product",
    "Make a square social post for a sale",
    "Create a quote card from my favourite line",
    "Design a simple logo for my side project",
  ],
  analyze: [
    "Summarize my latest document",
    "Pull the key numbers out of my spreadsheet",
    "Compare these two files and list the differences",
    "Find the action items in my meeting notes",
  ],
  organize: [
    "Turn my notes into a five-slide deck",
    "Group my storage files into folders",
    "Build a weekly planner sheet for me",
    "Make a checklist form from this brief",
  ],
};

// The home page opens with the assistant: a soft panel, one big prompt field,
// suggestions that fill it, and the categories that swap them.
export default function AiHero({ user }) {
  const navigate = useNavigate();
  const [category, setCategory] = useState("all");
  const [prompt, setPrompt] = useState("");

  // The prompt travels in session storage: the assistant's composer picks it up
  // once on mount, so the page can be reloaded without the text coming back.
  const ask = (text) => {
    const value = String(text || "").trim();
    try {
      if (value) sessionStorage.setItem("reflectiq.draft", value);
    } catch {
      // A blocked storage API just means the composer opens empty.
    }
    navigate({ to: "/reflectiq" });
  };

  return (
    <section
      aria-labelledby="ai-hero-heading"
      className="relative overflow-hidden rounded-[26px] border border-line bg-[linear-gradient(180deg,hsl(208_66%_95%)_0%,hsl(218_46%_98%)_46%,hsl(0_0%_100%)_100%)] px-5 py-8 text-center shadow-soft sm:px-8 sm:py-10"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 h-64 w-[38rem] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(99,102,241,0.18),transparent)]"
      />

      <div className="relative mx-auto max-w-2xl">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-violet/20 bg-surface/80 px-3 py-1 text-[11px] font-semibold text-brand-violet">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          ReflectIQ AI
        </span>

        <h1
          id="ai-hero-heading"
          className="mt-4 font-display text-[26px] font-semibold leading-tight tracking-tight text-ink sm:text-[32px]"
        >
          Start with AI
        </h1>
        <p className="mx-auto mt-2 max-w-md text-[13.5px] leading-relaxed text-ink-muted">
          {greeting()}, {firstName(user)}. Describe what you need and ReflectIQ writes it, designs it and
          saves it to your workspace.
        </p>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            ask(prompt);
          }}
          className="mx-auto mt-5 flex max-w-xl items-center gap-2 rounded-full border border-line bg-surface py-1.5 pl-5 pr-1.5 shadow-[0_18px_44px_-34px_rgba(15,23,42,0.6)]"
        >
          <input
            aria-label="How can I help you"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="How can I help you?"
            className="h-9 min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
          />
          <button
            type="submit"
            aria-label="Ask ReflectIQ"
            className="btn-brand flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>

        <ul className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {SUGGESTIONS[category].map((suggestion) => (
            <li key={suggestion}>
              <button
                type="button"
                onClick={() => setPrompt(suggestion)}
                className={cn(
                  "rounded-full border border-line bg-surface/85 px-3 py-1.5 text-[12px] text-ink-muted transition-colors",
                  "hover:border-brand-violet/30 hover:text-ink",
                  prompt === suggestion && "border-brand-violet/40 text-ink"
                )}
              >
                {suggestion}
              </button>
            </li>
          ))}
        </ul>

        <div className="no-scrollbar mt-4 flex items-center justify-center gap-5 overflow-x-auto">
          {CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCategory(item.id)}
              aria-pressed={category === item.id}
              className={cn(
                "relative shrink-0 pb-2 text-[12px] transition-colors",
                category === item.id
                  ? "font-semibold text-ink"
                  : "font-medium text-ink-muted hover:text-ink"
              )}
            >
              {item.label}
              {category === item.id && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" aria-hidden="true" />
              )}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
