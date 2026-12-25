import { useState } from "react";
import { FileText, Loader2, UploadCloud, X } from "lucide-react";
import { formatBytes } from "@/lib/office";
import { cn } from "@/lib/utils";

export const FILE_KINDS = [
  { id: "any", label: "Any file", accept: "" },
  { id: "images", label: "Images", accept: "image/*" },
  { id: "documents", label: "Documents", accept: ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv" },
  { id: "pdf", label: "PDF only", accept: ".pdf" },
];

// Files for one question. Each is sent the moment it is chosen, so pressing
// Submit never waits on a slow upload.
export default function FileField({ component, value, onChange, onUpload, id }) {
  const files = Array.isArray(value) ? value : [];
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const most = Math.min(Number(component.maxFiles) || 1, 10);
  const cap = Math.min(Number(component.maxMb) || 10, 25);
  const accept = FILE_KINDS.find((kind) => kind.id === component.accept)?.accept || "";

  const add = async (list) => {
    setError("");
    let kept = files;
    for (const file of [...list].slice(0, Math.max(most - files.length, 0))) {
      const name = file.name.toLowerCase();
      const fits = !accept || (accept === "image/*" ? file.type.startsWith("image/") : accept.split(",").some((ending) => name.endsWith(ending)));
      if (!fits) {
        setError(`${file.name} isn't a file type this question takes.`);
        continue;
      }
      if (file.size > cap * 1024 * 1024) {
        setError(`${file.name} is over ${cap} MB.`);
        continue;
      }
      setBusy(file.name);
      try {
        const saved = await onUpload(component, file);
        kept = [...kept, { ...saved, name: file.name, size: file.size, type: file.type }];
        onChange(kept);
      } catch (problem) {
        setError(problem?.message || "We couldn't take that file. Try again.");
      }
    }
    setBusy("");
  };

  return (
    <div className="space-y-2">
      {files.map((file) => (
        <div key={file.uri} className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5">
          <FileText className="h-5 w-5 shrink-0 text-[var(--form-accent)]" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-ink">{file.name}</span>
          <span className="text-[12px] text-ink-muted">{formatBytes(file.size)}</span>
          <button type="button" onClick={() => onChange(files.filter((item) => item !== file))} aria-label={`Remove ${file.name}`} className="grid h-8 w-8 place-items-center rounded-lg text-ink-muted hover:bg-canvas hover:text-ink">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ))}
      {files.length < most && (
        <label
          onDragOver={(event) => {
            event.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setOver(false);
            if (onUpload && !busy) add(event.dataTransfer.files);
          }}
          style={{ borderRadius: "calc(var(--form-radius) * 0.6)" }}
          className={cn(
            "flex cursor-pointer flex-col items-center gap-1.5 border-[1.5px] border-dashed px-4 py-6 text-center transition-colors",
            over ? "border-[var(--form-accent)] bg-[var(--form-soft)]" : "border-line bg-canvas/50 hover:border-[var(--form-accent)]"
          )}
        >
          {busy ? <Loader2 className="h-5 w-5 animate-spin text-[var(--form-accent)]" aria-hidden="true" /> : <UploadCloud className="h-6 w-6 text-[var(--form-accent)]" aria-hidden="true" />}
          <span className="text-[13.5px] font-semibold text-ink">{busy ? `Sending ${busy}…` : "Choose a file or drop it here"}</span>
          <span className="text-[12px] text-ink-muted">
            {FILE_KINDS.find((kind) => kind.id === component.accept)?.label || "Any file"}, up to {cap} MB{most > 1 ? `, ${most} files at most` : ""}
          </span>
          <input id={id} type="file" accept={accept || undefined} multiple={most > 1} disabled={Boolean(busy) || !onUpload} onChange={(event) => { add(event.target.files); event.target.value = ""; }} className="sr-only" />
        </label>
      )}
      {error && <p role="alert" className="text-[12px] font-medium text-destructive">{error}</p>}
    </div>
  );
}
