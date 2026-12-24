import { useEffect, useRef, useState } from "react";
import { Mic, Search, X } from "lucide-react";

// The compact library search: the same query state the home page has always
// used, now sitting above the book cards. Voice search is unchanged.
export default function BookSearch({ query, onQueryChange }) {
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
    <div className="w-full sm:w-auto">
      <div className="flex w-full items-center gap-1.5 rounded-lg border border-line bg-canvas px-2.5 py-1 sm:w-[260px]">
        <Search className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
        <input
          ref={field}
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search your books"
          aria-label="Search your books"
          className="h-7 min-w-0 flex-1 bg-transparent text-[12px] text-ink placeholder:text-ink-muted/80 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />

        {query ? (
          <button
            type="button"
            onClick={() => onQueryChange("")}
            aria-label="Clear search"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface hover:text-ink"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : (
          supportsVoice && (
            <button
              type="button"
              onClick={startListening}
              aria-label="Search by voice"
              aria-pressed={listening}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface hover:text-ink"
            >
              <Mic
                className={listening ? "h-3.5 w-3.5 animate-pulse text-brand-violet" : "h-3.5 w-3.5"}
                aria-hidden="true"
              />
            </button>
          )
        )}
      </div>

      {voiceMessage && (
        <p role="status" className="mt-1.5 text-[11px] text-ink-muted">
          {voiceMessage}
        </p>
      )}
    </div>
  );
}
