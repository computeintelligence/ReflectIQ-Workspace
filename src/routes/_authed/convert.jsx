import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeftRight, Download, FileUp, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { htmlToPdf, imageToPdf, readImage, reencodeImage, targetsFor, textOf, textToPdf } from "@/lib/convert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/convert")({
  ssr: false,
  head: () => ({ meta: [{ title: "Converter — ReflectIQ Workspace" }] }),
  component: ConvertPage,
});

const LABELS = { pdf: "PDF document", png: "PNG image", jpg: "JPG image", txt: "Plain text" };

function ConvertPage() {
  const [file, setFile] = useState(null);
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const targets = file ? targetsFor(file) : [];

  const pick = (event) => {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;
    const next = targetsFor(chosen);
    if (!next.length) {
      toast.error("We can't convert that kind of file yet. Try a document, text file, image or HTML file.");
      return;
    }
    setFile(chosen);
    setTarget(next[0]);
    setResult(null);
  };

  const convert = async () => {
    if (!file || !target) return;
    setBusy(true);
    setResult(null);
    try {
      const name = file.name.replace(/\.[^.]+$/, "") || "document";
      const isImage = String(file.type || "").startsWith("image/");
      let blob;

      if (target === "pdf") {
        if (isImage) {
          blob = imageToPdf(await readImage(file));
        } else if (/\.html?$/i.test(file.name) || file.type === "text/html") {
          blob = await htmlToPdf(await textOf(file));
        } else {
          blob = textToPdf(await textOf(file), name);
        }
      } else if (target === "png" || target === "jpg") {
        blob = await reencodeImage(await readImage(file), target === "png" ? "image/png" : "image/jpeg");
      } else if (target === "txt") {
        blob = new Blob([await textOf(file)], { type: "text/plain" });
      }

      if (!blob) throw new Error("That conversion isn't available.");
      setResult({ blob, name: `${name}.${target}` });
      toast.success("Converted");
    } catch (error) {
      toast.error(error?.message || "That conversion didn't work.");
    } finally {
      setBusy(false);
    }
  };

  const download = () => {
    if (!result) return;
    const url = URL.createObjectURL(result.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = result.name;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Converter</h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Turn a document, text file or image into another format. Everything runs in your browser, so nothing
          leaves the app.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-line bg-surface p-5">
          <p className="text-sm font-semibold text-ink">1. Choose a file</p>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-canvas/60 px-4 py-8 text-center">
            <FileUp className="h-6 w-6 text-brand-violet" aria-hidden="true" />
            <span className="text-sm font-semibold text-ink">
              {file ? file.name : "Markdown, text, HTML or an image"}
            </span>
            <span className="text-[11px] text-ink-muted">
              {file ? `${Math.round(file.size / 1024)} KB` : "Click to browse"}
            </span>
            <input type="file" onChange={pick} className="hidden" />
          </label>

          <p className="pt-2 text-sm font-semibold text-ink">2. Convert to</p>
          {targets.length === 0 ? (
            <p className="text-xs text-ink-muted">Pick a file first and the formats will appear here.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {targets.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setTarget(option)}
                  className={cn(
                    "h-10 rounded-xl px-4 text-sm font-semibold transition-colors",
                    target === option
                      ? "bg-brand-violet/10 text-brand-violet"
                      : "bg-muted text-ink-muted hover:text-ink"
                  )}
                >
                  {LABELS[option] || option.toUpperCase()}
                </button>
              ))}
            </div>
          )}

          <Button
            onClick={convert}
            disabled={!file || !target || busy}
            className="btn-brand mt-2 h-11 w-full rounded-xl text-sm font-semibold"
          >
            {busy ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                Converting…
              </>
            ) : (
              <>
                <ArrowLeftRight className="mr-2 h-4 w-4" aria-hidden="true" />
                Convert
              </>
            )}
          </Button>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-5">
          <div>
            <p className="text-sm font-semibold text-ink">3. Your new file</p>
            {result ? (
              <p className="mt-2 text-sm text-ink-muted">
                {result.name} · {Math.max(1, Math.round(result.blob.size / 1024))} KB
              </p>
            ) : (
              <p className="mt-2 text-sm text-ink-muted">
                The converted file appears here, ready to download.
              </p>
            )}
          </div>
          <Button
            onClick={download}
            disabled={!result}
            variant="outline"
            className="h-11 rounded-xl border-line text-sm font-semibold"
          >
            <Download className="mr-2 h-4 w-4" aria-hidden="true" />
            Download
          </Button>
        </div>
      </div>

      <p className="text-xs text-ink-muted">
        Supported today: Markdown, text and HTML to PDF; images to PDF, PNG or JPG. PDF to Word and Word to
        PowerPoint need a document engine the app doesn't have yet.
      </p>
    </div>
  );
}