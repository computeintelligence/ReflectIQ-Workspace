import { useRef, useState } from "react";
import html2canvas from "html2canvas";
import { Download, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import CoverDesign, { COVER_THEMES } from "@/components/cover/CoverDesign";
import { downloadFile, slugify } from "@/lib/export/book-files";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function CoverDesigner({ book, authorName, onSaved }) {
  const previewRef = useRef(null);
  const [theme, setTheme] = useState(book.cover_theme || "bloom");
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const author = book.cover_author || authorName || "";

  const save = async () => {
    setSaving(true);
    try {
      const updated = await backend.entities.Book.update(book.id, { cover_theme: theme });
      onSaved(updated);
      toast.success("Cover saved");
    } catch (error) {
      toast.error(error?.message || "We couldn't save the cover.");
    } finally {
      setSaving(false);
    }
  };

  const downloadCover = async () => {
    if (!previewRef.current) return;
    setExporting(true);
    try {
      const canvas = await html2canvas(previewRef.current, { scale: 3, backgroundColor: null });
      canvas.toBlob((blob) => {
        if (blob) downloadFile(blob, `${slugify(book.title)}-cover.png`, "image/png");
      }, "image/png");
    } catch (error) {
      toast.error("The cover image couldn't be prepared. Try again.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:items-start">
      <div className="mx-auto w-full max-w-[300px]">
        <div ref={previewRef} className="rounded-xl">
          <CoverDesign
            theme={theme}
            title={book.title}
            subtitle={book.subtitle}
            author={author}
            size="lg"
          />
        </div>
        <p className="mt-2 text-center text-xs text-ink-muted">2:3 · downloads at 900 × 1350 px</p>
      </div>

      <div className="space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-ink">Cover style</h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            Pick a look. Your title, subtitle and author name are set from the book's details.
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-3">
            {COVER_THEMES.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setTheme(option.value)}
                aria-pressed={theme === option.value}
                className={cn(
                  "rounded-xl border p-1.5 transition-colors",
                  theme === option.value
                    ? "border-brand-violet bg-brand-violet/5"
                    : "border-line hover:border-brand-violet/40"
                )}
              >
                <span className="block aspect-[2/3] overflow-hidden rounded-lg">
                  <CoverDesign theme={option.value} title="Aa" size="sm" withAspect={false} />
                </span>
                <span className="mt-1 block truncate text-[11px] font-medium text-ink">{option.label}</span>
              </button>
            ))}
          </div>
        </div>

        {!author && (
          <p className="rounded-xl bg-muted/70 p-3 text-xs leading-relaxed text-ink-muted">
            Add an author name in the publishing details and it appears here.
          </p>
        )}

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            onClick={save}
            disabled={saving || theme === (book.cover_theme || "bloom")}
            className="btn-brand h-11 rounded-xl px-4 text-sm font-semibold"
          >
            {saving ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            Save cover
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={downloadCover}
            disabled={exporting}
            className="h-11 rounded-xl border-line px-4 text-sm font-semibold"
          >
            {exporting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            Download PNG
          </Button>
        </div>
      </div>
    </div>
  );
}