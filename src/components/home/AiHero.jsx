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
      className="hero-gradient relative overflow-hidden rounded-[28px] px-5 py-8 text-center sm:px-8 sm:py-12"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -left-12 -top-16 h-52 w-52 rounded-full border-[30px] border-white/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 -right-8 h-56 w-56 rotate-12 rounded-[48px] bg-white/10" />

      <div className="relative mx-auto max-w-2xl">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-semibold backdrop-blur">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          ReflectIQ AI
        </span>

        <h1
          id="ai-hero-heading"
          className="mt-4 font-display text-[30px] font-bold leading-tight tracking-tight sm:text-[42px]"
        >
          Start with AI
        </h1>
        <p className="mx-auto mt-2 max-w-md text-[13.5px] leading-relaxed text-white/85">
          {greeting()}, {firstName(user)}. Describe what you need and ReflectIQ writes it, designs it and
          saves it to your workspace.
        </p>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            ask(prompt);
          }}
          className="mx-auto mt-5 flex max-w-xl items-center gap-2 rounded-full bg-surface py-2 pl-5 pr-2 shadow-[0_24px_50px_-20px_rgba(10,6,50,0.55)] focus-within:ring-4 focus-within:ring-white/35"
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
                  "rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[12px] text-white backdrop-blur transition-colors",
                  "hover:bg-white/25",
                  prompt === suggestion && "bg-white/30"
                )}
              >
                {suggestion}
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
          {CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCategory(item.id)}
              aria-pressed={category === item.id}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-1.5 text-[12px] transition-colors",
                category === item.id
                  ? "bg-white font-bold text-[#4327b8]"
                  : "font-medium text-white/85 hover:bg-white/15"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
