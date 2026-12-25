import { useEffect, useRef } from "react";
import { Check, Loader2, Save, Sparkles } from "lucide-react";
import { TRANSCRIPT_LANGUAGES, clockLabel } from "@/lib/meet";
import { cn } from "@/lib/utils";

function initialsFor(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean).slice(0, 2);
  if (!parts.length) return "G";
  return parts.map((part) => part[0]).join("").toUpperCase();
}

// The AI transcriber beside the stage: what is being said in the call, written
// down as it is said, in the language the notes should be kept in, with the
// person who said it on every line. The notes are saved into the workspace's
// storage automatically.
export default function TranscriberPanel({ transcriber }) {
  const { lines, language, setLanguage, pending, saving, saved, error, save, listening, enabled, setEnabled } =
    transcriber;
  const listRef = useRef(null);

  useEffect(() => {
    const node = listRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [lines.length]);

  const status = !enabled
    ? "Transcriber is off"
    : error
      ? error
      : saving
        ? "Saving to Storage…"
        : pending > 0
          ? "Transcribing…"
          : saved
            ? "Saved to Storage"
            : listening
              ? "Listening — notes save automatically"
              : "Microphone off — nothing to write down";

  return (
    <section className="flex min-h-[260px] flex-1 flex-col rounded-2xl border border-line bg-surface shadow-soft">
      <header className="px-3.5 pb-2 pt-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
            <Sparkles className="h-3.5 w-3.5 text-brand-violet" aria-hidden="true" />
            AI Transcriber
          </h2>

          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label="AI Transcriber"
            onClick={() => setEnabled(!enabled)}
            className="flex shrink-0 items-center gap-1.5"
          >
            <span
              className={cn(
                "relative block h-4 w-7 rounded-full transition-colors",
                enabled ? "bg-brand-violet" : "bg-line"
              )}
              aria-hidden="true"
            >
              <span
                className={cn(
                  "absolute top-0.5 block h-3 w-3 rounded-full bg-white transition-all",
                  enabled ? "left-3.5" : "left-0.5"
                )}
              />
            </span>
            <span
              className={cn(
                "text-[10.5px] font-semibold",
                enabled ? "text-brand-violet" : "text-ink-muted"
              )}
            >
              {enabled ? "On" : "Off"}
            </span>
          </button>
        </div>

        <label className="mt-2 flex items-center gap-2 text-[11px] text-ink-muted">
          Transcribe in
          <select
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            aria-label="Transcription language"
            className="h-7 min-w-0 flex-1 rounded-lg border border-line bg-canvas/60 px-2 text-[11.5px] font-medium text-ink outline-none transition-colors focus:border-brand-violet"
          >
            {TRANSCRIPT_LANGUAGES.map((option) => (
              <option key={option.code || "auto"} value={option.code}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </header>

      <div ref={listRef} className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-2">
        {lines.length === 0 ? (
          <p className="px-1 py-6 text-center text-[11.5px] leading-relaxed text-ink-muted">
            {!enabled
              ? "The transcriber is off. Turn it on to write the call down as live notes."
              : listening
                ? "Listening to the call. Everything said is written down here against the person who said it, then saved to your storage."
                : "Turn your microphone on and the notes are written here as the call goes on."}
          </p>
        ) : null}

        {lines.map((line) => (
          <div key={line.id} className="flex gap-2">
            <span
              aria-hidden="true"
              className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-violet to-brand-blue text-[9px] font-semibold text-white"
            >
              {initialsFor(line.self ? "You" : line.author)}
            </span>
            <div className="min-w-0 flex-1 border-l-2 border-brand-violet/25 pl-2">
              <span className="flex flex-wrap items-center gap-x-1.5 text-[10px] leading-tight">
                <span className="font-semibold text-ink">{line.self ? "You" : line.author || "Guest"}</span>
                <span className="text-ink-muted">{clockLabel(line.at)}</span>
                {line.translated ? (
                  <span className="rounded bg-brand-violet/10 px-1 py-px text-[9px] font-semibold text-brand-violet">
                    translated
                  </span>
                ) : null}
              </span>
              <p className="mt-0.5 whitespace-pre-wrap break-words text-[12.5px] leading-snug text-ink">
                {line.text}
              </p>
            </div>
          </div>
        ))}
      </div>

      <footer className="flex items-center gap-2 border-t border-line p-2.5">
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-[11px] leading-tight",
            error && enabled ? "text-[#B42318]" : "text-ink-muted"
          )}
          title={status}
        >
          {saving ? (
            <Loader2 className="mr-1 inline h-3 w-3 animate-spin" aria-hidden="true" />
          ) : saved && !error ? (
            <Check className="mr-1 inline h-3 w-3 text-[#12B76A]" aria-hidden="true" />
          ) : null}
          {status}
        </span>

        <button
          type="button"
          onClick={save}
          disabled={!lines.length || saving}
          className="flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-line px-2.5 text-[11.5px] font-semibold text-ink transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          Save notes
        </button>
      </footer>
    </section>
  );
}
