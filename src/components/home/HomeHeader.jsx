import { useEffect, useRef, useState } from "react";
import { Mic, Sparkles, X } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { firstName, greeting } from "@/lib/books";

// The home hero: the workspace mark, one line of greeting, and the single field
// that searches everything the author has written.
export default function HomeHeader({ user, query, onQueryChange }) {
  const [supportsVoice, setSupportsVoice] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState("");
  const field = useRef(null);

  useEffect(() => {
    setSupportsVoice(Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));
  }, []);

  const startListening = () => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceMessage("Voice search isn't available in this browser.");
      return;
    }
    const recognition = new Recognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) onQueryChange(transcript);
      setVoiceMessage("");
    };
    recognition.onerror = () => {
      setVoiceMessage("Voice search stopped. You can type instead.");
      setListening(false);
    };
    recognition.onend = () => setListening(false);
    setVoiceMessage("");
    setListening(true);
    recognition.start();
  };

  return (
    <section className="home-hero border-b border-line px-4 pb-7 pt-6 sm:px-6 xl:px-7">
      <div className="mx-auto flex w-full max-w-[1180px] flex-col items-center">
        <BrandLogo size={34} />

        <p className="mt-3 text-center text-[12px] font-medium text-ink-muted">
          {greeting()}, {firstName(user)} — what will you make today?
        </p>

        <div className="mt-4 flex w-full max-w-[560px] items-center gap-1.5 rounded-full border border-line bg-surface py-1.5 pl-5 pr-1.5 shadow-soft">
          <input
            ref={field}
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="How can I help you"
            aria-label="Search your books"
            className="h-10 min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted/80 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />

          {query ? (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              aria-label="Clear search"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            supportsVoice && (
              <button
                type="button"
                onClick={startListening}
                aria-label="Search by voice"
                aria-pressed={listening}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
              >
                <Mic
                  className={listening ? "h-4 w-4 animate-pulse text-brand-violet" : "h-4 w-4"}
                  aria-hidden="true"
                />
              </button>
            )
          )}

          <button
            type="button"
            onClick={() => field.current?.focus()}
            aria-label="Search"
            className="btn-brand flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {voiceMessage && (
          <p role="status" className="mt-2 text-xs text-ink-muted">
            {voiceMessage}
          </p>
        )}
      </div>
    </section>
  );
}