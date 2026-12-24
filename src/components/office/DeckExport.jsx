import { useState } from "react";
import { FileDown, ImageDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { exportHandoutPdf, exportSlidePng } from "@/lib/slide-export";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const HANDOUTS = [
  { perPage: 1, label: "1 per page", note: "One slide, full size" },
  { perPage: 2, label: "2 per page", note: "Two slides stacked" },
  { perPage: 4, label: "4 per page", note: "Four slides in a grid" },
];

// Taking the deck out of the app: the slide on screen as a picture, or the whole
// deck as a handout PDF.
export default function DeckExport({ open, onOpenChange, slides, theme, index, title }) {
  const [busy, setBusy] = useState("");

  const run = async (key, work) => {
    setBusy(key);
    try {
      await work();
      toast.success("Saved to your downloads");
      onOpenChange(false);
    } catch {
      toast.error("We couldn't export that presentation.");
    } finally {
      setBusy("");
    }
  };

  const safeName = String(title || "presentation").replace(/[^\w\s-]/g, "").trim() || "presentation";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Export</DialogTitle>
          <DialogDescription>Take this deck out as a picture or a printable handout.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Button
            variant="outline"
            disabled={Boolean(busy)}
            onClick={() =>
              run("png", () => exportSlidePng(slides[index], theme, `${safeName}-slide-${index + 1}`))
            }
            className="h-11 w-full justify-start rounded-xl border-line text-sm font-semibold"
          >
            {busy === "png" ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <ImageDown className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            This slide as a PNG
          </Button>

          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Handout PDF
            </p>
            <div className="space-y-1.5">
              {HANDOUTS.map((option) => (
                <Button
                  key={option.perPage}
                  variant="outline"
                  disabled={Boolean(busy)}
                  onClick={() => run(`pdf-${option.perPage}`, () => exportHandoutPdf(slides, theme, option.perPage, safeName))}
                  className="h-auto w-full justify-start rounded-xl border-line px-3 py-2.5 text-left"
                >
                  {busy === `pdf-${option.perPage}` ? (
                    <Loader2 className="mr-2 h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileDown className="mr-2 h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-ink">{option.label}</span>
                    <span className="block text-[11px] text-ink-muted">{option.note}</span>
                  </span>
                </Button>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-ink-muted">
            {slides.length} slide{slides.length === 1 ? "" : "s"} · exported at 1280 × 720
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}