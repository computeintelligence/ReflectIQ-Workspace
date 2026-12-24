import { useCallback, useEffect, useState } from "react";
import { FileUp, Loader2, PenTool, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { createDoc, formatBytes } from "@/lib/office";
import { fetchPrivateFile } from "@/lib/download";
import useReflectIQStudio from "@/hooks/useReflectIQStudio";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Fill & Sign: a PDF goes into storage, EmbedPDF draws it with its annotation,
// signature and form tools, and the signed copy is downloaded from the viewer.
export default function PdfWorkspace({ initialId }) {
  const [files, setFiles] = useState(null);
  const [active, setActive] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [Viewer, setViewer] = useState(null);
  const [src, setSrc] = useState("");

  const load = useCallback(() => {
    backend.entities.DocFile.filter({ kind: "pdf" }, { sort: "-updated_date", limit: 60 })
      .then((page) => {
        const items = page.items || [];
        setFiles(items);
        const wanted = initialId ? items.find((item) => item.id === initialId) : null;
        if (wanted) setActive(wanted);
      })
      .catch(() => setFiles([]));
  }, [initialId]);

  useEffect(load, [load]);

  useEffect(() => {
    let alive = true;
    import("@embedpdf/react-pdf-viewer")
      .then((module) => {
        if (alive) setViewer(() => module.PDFViewer || module.default);
      })
      .catch(() => {
        if (alive) toast.error("The PDF viewer didn't load.");
      });
    return () => {
      alive = false;
    };
  }, []);

  // The chosen PDF is fetched once and handed to the viewer as a local file, so
  // the viewer never has to reach storage itself.
  useEffect(() => {
    if (!active?.file_uri) {
      setSrc("");
      return undefined;
    }
    let alive = true;
    let objectUrl = "";
    setSrc("");
    fetchPrivateFile(active.file_uri)
      .then((blob) => {
        if (!alive) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      })
      .catch(() => {
        if (alive) toast.error("We couldn't open that PDF.");
      });
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [active]);

  const upload = async (event) => {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;
    setUploading(true);
    try {
      const { file_uri } = await backend.integrations.Core.UploadPrivateFile({ file: chosen });
      const record = await createDoc("pdf", {
        title: chosen.name.replace(/\.pdf$/i, "") || "Document",
        file_uri,
        mime_type: chosen.type || "application/pdf",
        size_bytes: chosen.size,
      });
      setFiles((current) => [record, ...(current || [])]);
      setActive(record);
    } catch (error) {
      toast.error(error?.message || "We couldn't upload that PDF.");
    } finally {
      setUploading(false);
    }
  };

  const remove = async (file) => {
    setActive(null);
    setFiles((current) => (current || []).filter((item) => item.id !== file.id));
    try {
      await backend.entities.DocFile.delete(file.id);
    } catch {
      toast.error("We couldn't delete that file.");
    }
  };

  // ReflectIQ can talk through the document being signed, but it never writes
  // to a PDF on its own.
  useReflectIQStudio({
    studio: "pdf",
    label: "Fill & Sign",
    getContext: () =>
      active
        ? `PDF open in Fill & Sign: "${active.title}", ${formatBytes(active.size_bytes)}. The user is filling and signing it.`
        : "No PDF is open yet. The user can upload one to fill and sign it.",
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-violet to-brand-button-end px-5 text-sm font-semibold text-white shadow-lg">
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <FileUp className="h-4 w-4" aria-hidden="true" />}
          {uploading ? "Uploading…" : "Upload a PDF"}
          <input type="file" accept="application/pdf" onChange={upload} className="hidden" disabled={uploading} />
        </label>
        <p className="text-xs text-ink-muted">
          Your PDFs are stored privately — only you can open them.
        </p>
      </div>

      {files?.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {files.map((file) => (
            <button
              key={file.id}
              type="button"
              onClick={() => setActive(file)}
              className={cn(
                "flex w-52 shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors",
                active?.id === file.id
                  ? "border-brand-violet bg-brand-violet/5"
                  : "border-line bg-surface hover:border-brand-violet/40"
              )}
            >
              <PenTool className="h-4 w-4 shrink-0 text-brand-violet" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block truncate text-xs font-semibold text-ink">{file.title}</span>
                <span className="block text-[10px] text-ink-muted">{formatBytes(file.size_bytes)}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      {!active && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line bg-surface p-12 text-center">
          <PenTool className="h-9 w-9 text-brand-violet" aria-hidden="true" />
          <p className="text-sm font-semibold text-ink">Upload a PDF to fill and sign it</p>
          <p className="max-w-md text-xs text-ink-muted">
            Add text, dates, your signature and tick boxes right on the page, then download the finished
            document from the viewer's toolbar.
          </p>
        </div>
      )}

      {active && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-ink">{active.title}</p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => remove(active)}
              className="h-8 rounded-lg px-2 text-xs text-ink-muted hover:text-destructive"
            >
              <Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
              Delete
            </Button>
          </div>
          <div className="h-[calc(100svh-18rem)] min-h-[560px] overflow-hidden rounded-2xl border border-line bg-surface">
            {Viewer && src ? (
              <Viewer
                key={active.id}
                config={{ src, theme: { preference: "light" } }}
                style={{ width: "100%", height: "100%" }}
              />
            ) : (
              <div className="flex h-full items-center justify-center gap-2 text-sm text-ink-muted">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Loading the PDF viewer…
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}