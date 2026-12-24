import { useRef, useState } from "react";
import { Clapperboard, Loader2, Plus, Upload } from "lucide-react";
import { backend } from "@/api/backend";
import { DESIGN_THEMES, FORMATS, formatById } from "@/lib/design-presets";
import TemplateThumb from "@/components/design/TemplateThumb";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

// Canva-style start: a document, a size, then a template, a blank canvas or your
// own uploaded image. Each choice becomes the document's saved design.
export default function StartDesign({ documents, onStart, starting }) {
  const [documentId, setDocumentId] = useState(documents[0]?.id || "");
  const [formatId, setFormatId] = useState("cover");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const fileRef = useRef(null);

  const format = formatById(formatId);
  const isVideo = format.media === "video";
  const busy = starting || uploading;

  const upload = async (file) => {
    setError(null);
    setUploading(true);
    try {
      const { file_url } = await backend.integrations.Core.UploadPublicFile({ file });
      onStart(documentId, { format: formatId, background_url: file_url, scrim: 0.35 });
    } catch (uploadError) {
      setError(uploadError?.message || "That image didn't upload. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="rounded-[24px] border border-line bg-surface p-4 shadow-soft sm:p-5">
      <h2 className="text-sm font-semibold text-ink">Start a new design</h2>
      <p className="mt-1 text-xs leading-relaxed text-ink-muted">
        Choose the document and the size, then a template, a blank canvas or your own image.
      </p>

      <div className="mt-4 space-y-2">
        <Label htmlFor="start-document" className="text-xs font-semibold text-ink-muted">
          Document
        </Label>
        <Select value={documentId} onValueChange={setDocumentId}>
          <SelectTrigger id="start-document" className="h-11 rounded-xl border-line bg-canvas text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {documents.map((document) => (
              <SelectItem key={document.id} value={document.id}>
                {document.title || "Untitled document"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mt-4 space-y-2">
        <Label className="text-xs font-semibold text-ink-muted">Size</Label>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {FORMATS.map((item) => {
            const active = formatId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFormatId(item.id)}
                aria-pressed={active}
                className={cn(
                  "rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition-colors",
                  active
                    ? "border-brand-violet bg-brand-violet/5 text-brand-violet"
                    : "border-line text-ink hover:border-brand-violet/40"
                )}
              >
                <span className="flex items-center gap-1.5">
                  {item.media === "video" && <Clapperboard className="h-3.5 w-3.5" aria-hidden="true" />}
                  {item.label}
                </span>
                <span className="mt-0.5 block text-[10px] font-medium text-ink-muted">
                  {item.width} × {item.height}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {isVideo ? (
        <div className="mt-4 rounded-xl border border-dashed border-line p-4">
          <p className="text-sm font-medium text-ink">Video is made with AI</p>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            Pick the size, then describe the shot in the video studio.
          </p>
          <Button
            type="button"
            onClick={() => onStart(documentId, { format: formatId })}
            disabled={busy}
            className="btn-brand mt-3 h-11 rounded-xl px-4 text-sm font-semibold"
          >
            {starting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Clapperboard className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            Open the video studio
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">Templates</p>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {DESIGN_THEMES.map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onStart(documentId, { format: formatId, theme: theme.id })}
                  disabled={busy}
                  aria-label={`${theme.label} template`}
                  title={theme.label}
                  className="overflow-hidden rounded-lg ring-1 ring-inset ring-black/10 transition-transform hover:scale-[1.02]"
                >
                  <TemplateThumb
                    theme={theme}
                    className="w-full"
                    style={{ aspectRatio: `${format.width} / ${format.height}` }}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                onStart(documentId, {
                  format: formatId,
                  theme: "aurora",
                  headline: "",
                  subhead: "",
                  author: "",
                  background_url: "",
                })
              }
              disabled={busy}
              className="h-11 rounded-xl border-line px-4 text-sm font-semibold text-ink"
            >
              <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
              Blank canvas
            </Button>

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) upload(file);
                event.target.value = "";
              }}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              className="h-11 rounded-xl border-line px-4 text-sm font-semibold text-ink"
            >
              {uploading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="mr-2 h-4 w-4" aria-hidden="true" />
              )}
              Upload an image
            </Button>
          </div>
        </>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {starting && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          Setting up your canvas…
        </p>
      )}
    </section>
  );
}
