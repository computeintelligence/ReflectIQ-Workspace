import { useEffect, useRef } from "react";
import { Check, Loader2, Save } from "lucide-react";
import { NOTES_LANGUAGES, TRANSCRIPT_LANGUAGES } from "@/lib/meet";
import { buildNotes } from "@/lib/meet-notes";
import { downloadPdf } from "@/components/meet/notes/notes-actions";
import PdfButton from "@/components/meet/notes/PdfButton";
import TranscriptLine from "@/components/meet/notes/TranscriptLine";
import { cn } from "@/lib/utils";

function LanguagePicker({ label, value, onChange, options }) {
  return (
    <label className="block min-w-0 text-[11px] text-ink-muted">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 h-8 w-full rounded-lg border border-line bg-canvas/60 px-2 text-xs font-medium text-ink outline-none transition-colors focus:border-brand-violet"
      >
        {options.map((option) => (
          <option key={option.code || "default"} value={option.code}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function statusOf({ enabled, error, saving, pending, hearing, listening, saved }) {
  if (!enabled) return "Transcriber is off";
  if (error) return error;
  if (saving) return "Saving to Storage…";
  if (hearing) return "Hearing you";
  if (pending > 0) return "Writing it down…";
  if (!listening) return "Your microphone is off";
  return saved ? "Saved to Storage" : "Listening";
}

// The AI transcriber beside the stage: what is said in the call, written down
// with the person who said it, and saved into the workspace's storage.
export default function TranscriberPanel({ transcriber }) {
  const { lines, enabled, setEnabled, listening, saving, saved, error, save, snapshot } = transcriber;
  const listRef = useRef(null);
  const status = statusOf(transcriber);

  useEffect(() => {
    const node = listRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [lines.length]);

  return (
    <section className="flex h-full min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-soft">
      <header className="border-b border-line p-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[13px] font-semibold text-ink">AI Transcriber</h2>
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label="AI Transcriber"
            onClick={() => setEnabled(!enabled)}
            className={cn("relative h-5 w-9 shrink-0 rounded-full transition-colors", enabled ? "bg-brand-violet" : "bg-line")}
          >
            <span
              aria-hidden="true"
              className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all", enabled ? "left-[18px]" : "left-0.5")}
            />
          </button>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2">
          <LanguagePicker
            label="Spoken language"
            value={transcriber.spoken}
            onChange={transcriber.setSpoken}
            options={TRANSCRIPT_LANGUAGES}
          />
          <LanguagePicker
            label="Write notes in"
            value={transcriber.language}
            onChange={transcriber.setLanguage}
            options={NOTES_LANGUAGES}
          />
        </div>
        <p className="mt-1.5 text-[11px] leading-snug text-ink-muted">
          Choosing what you speak is more accurate. Igbo, Xhosa and Zulu can be written, but not heard yet.
        </p>
      </header>

      <div ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {lines.length === 0 ? (
          <p className="py-6 text-center text-xs leading-relaxed text-ink-muted">
            {!enabled
              ? "Turn the transcriber on to keep notes of this call."
              : listening
                ? "What you say appears here after each pause."
                : "Turn your microphone on to add what you say to the notes."}
          </p>
        ) : null}
        {lines.map((line) => (
          <TranscriptLine key={line.id} line={line} onEdit={transcriber.editLine} onRemove={transcriber.removeLine} />
        ))}
      </div>

      <footer className="space-y-2 border-t border-line p-3">
        <p
          role="status"
          className={cn("flex items-center gap-1.5 text-[11px] leading-tight", error && enabled ? "text-destructive" : "text-ink-muted")}
        >
          {saving ? <Loader2 className="h-3 w-3 shrink-0 animate-spin" aria-hidden="true" /> : null}
          {status === "Saved to Storage" ? <Check className="h-3 w-3 shrink-0" aria-hidden="true" /> : null}
          <span className="min-w-0 break-words">{status}</span>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <PdfButton
            make={() => downloadPdf(buildNotes(snapshot()))}
            disabled={!lines.length}
            className="flex-1 justify-center border border-line"
          />
          <button
            type="button"
            onClick={save}
            disabled={!lines.length || saving}
            className="flex h-8 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-line px-2 text-xs font-semibold text-ink transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            {saved ? "Save again" : "Save notes"}
          </button>
        </div>
      </footer>
    </section>
  );
}
