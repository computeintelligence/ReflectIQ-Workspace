import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowUp } from "lucide-react";
import { useWorkspace } from "@/hooks/useWorkspace";
import { firstWord } from "@/lib/format";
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

// The home page opens with a quiet greeting and the assistant's composer: one
// prompt field, the categories inside it, and the suggestions that fill it.
export default function AiHero() {
  const navigate = useNavigate();
  const { displayName } = useWorkspace();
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
    <section aria-labelledby="ai-hero-heading" className="mx-auto w-full max-w-3xl pb-2 pt-6 sm:pt-12">
      <h1
        id="ai-hero-heading"
        className="break-words text-center font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-ink sm:text-[42px]"
      >
        <span className="block text-ink-muted">Hi {firstWord(displayName)},</span>
        what shall we make today?
      </h1>
      <p className="mx-auto mt-3 max-w-md text-center text-[14px] leading-relaxed text-ink-muted">
        Describe what you need and ReflectIQ writes it, designs it and saves it to your workspace.
      </p>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          ask(prompt);
        }}
        className="mt-7 rounded-[24px] bg-surface p-3 shadow-soft ring-1 ring-line/70 transition-shadow focus-within:ring-ink/25"
      >
        <input
          aria-label="How can I help you"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="How can I help you?"
          className="h-14 w-full min-w-0 rounded-2xl bg-transparent px-3 text-[16px] text-ink outline-none placeholder:text-ink-muted"
        />
        <div className="flex items-end justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-1">
            {CATEGORIES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setCategory(item.id)}
                aria-pressed={category === item.id}
                className={cn(
                  "h-8 shrink-0 rounded-full px-3 text-[12.5px] transition-colors",
                  category === item.id ? "bg-canvas font-medium text-ink ring-1 ring-line" : "text-ink-muted hover:text-ink"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button
            type="submit"
            aria-label="Ask ReflectIQ"
            className="btn-brand grid h-10 w-10 shrink-0 place-items-center rounded-full"
          >
            <ArrowUp className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
      </form>

      <ul className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {SUGGESTIONS[category].map((suggestion) => (
          <li key={suggestion}>
            <button
              type="button"
              onClick={() => setPrompt(suggestion)}
              className={cn(
                "rounded-full bg-surface/80 px-3.5 py-2 text-left text-[12.5px] ring-1 transition-colors hover:text-ink",
                prompt === suggestion ? "text-ink ring-ink/30" : "text-ink-muted ring-line/80"
              )}
            >
              {suggestion}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
