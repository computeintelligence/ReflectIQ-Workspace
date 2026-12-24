import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Clapperboard, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { generateTrailer } from "@/lib/studio-fns";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function TrailerStudio({ book, onSaved }) {
  const generate = useServerFn(generateTrailer);

  const [prompt, setPrompt] = useState(
    (book.blurb || `A trailer for “${book.title || "Untitled document"}”`).slice(0, 500)
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await generate({ data: { prompt } });
      if (!response?.url) {
        setError("The trailer didn't come back. Please try again.");
        return;
      }
      const updated = await backend.entities.Book.update(book.id, { trailer_url: response.url });
      onSaved(updated);
      toast.success("Trailer saved to this document");
    } catch (generateError) {
      setError(generateError?.message || "The trailer didn't come back. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)] lg:items-start">
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="trailer-prompt" className="text-xs font-semibold text-ink-muted">
            What should the trailer show?
          </Label>
          <Textarea
            id="trailer-prompt"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            rows={3}
            maxLength={800}
            placeholder="Rain on a window at night, a desk lamp, a hand turning the last page"
            className="rounded-xl border-line bg-canvas text-sm"
          />
        </div>

        <p className="rounded-xl bg-muted/70 p-3 text-xs leading-relaxed text-ink-muted">
          A six-second vertical clip, generated with AI — useful for a social post about your work. Each
          generation uses about 30 AI credits.
        </p>

        {error && (
          <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </p>
        )}

        <Button
          type="button"
          onClick={run}
          disabled={busy || prompt.trim().length < 8}
          className="btn-brand h-11 w-full rounded-xl px-4 text-sm font-semibold sm:w-auto"
        >
          {busy ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Clapperboard className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          {busy ? "Filming… this takes a minute" : book.trailer_url ? "Make a new trailer" : "Generate trailer"}
        </Button>
      </div>

      <div className="space-y-2">
        <div className="aspect-[9/16] w-full max-w-[200px] overflow-hidden rounded-xl border border-line bg-black">
          {book.trailer_url ? (
            <video
              src={book.trailer_url}
              controls
              playsInline
              preload="metadata"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center px-4 text-center text-xs leading-relaxed text-white/60">
              {busy ? "Filming your trailer…" : "Your trailer appears here."}
            </div>
          )}
        </div>
        {book.trailer_url && (
          <a
            href={book.trailer_url}
            target="_blank"
            rel="noreferrer"
            className="block text-xs font-medium text-brand-violet underline underline-offset-2"
          >
            Open the trailer file
          </a>
        )}
      </div>
    </div>
  );
}