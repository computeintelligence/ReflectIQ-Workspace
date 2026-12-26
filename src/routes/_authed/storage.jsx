import { useCallback, useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Check, Download, FolderOpen, Loader2, Search, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { KIND_META, createDoc, docPath, formatBytes, kindFromFile } from "@/lib/office";
import { downloadPrivateFile } from "@/lib/download";
import { isNotesFile } from "@/lib/meet-notes";
import { downloadFileAsPdf } from "@/components/meet/notes/notes-actions";
import NotesViewer from "@/components/meet/notes/NotesViewer";
import PdfButton from "@/components/meet/notes/PdfButton";
import useReflectIQStudio from "@/hooks/useReflectIQStudio";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import EmptyState from "@/components/EmptyState";
import FileLogo from "@/components/apps/FileLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/storage")({
  ssr: false,
  head: () => ({ meta: [{ title: "Storage — ReflectIQ Workspace" }] }),
  component: StoragePage,
});

const FILTERS = [
  { id: "all", label: "Everything" },
  { id: "sheet", label: "Spreadsheets" },
  { id: "slides", label: "Presentations" },
  { id: "form", label: "Forms" },
  { id: "pdf", label: "PDFs" },
  { id: "image", label: "Images" },
  { id: "notes", label: "Meeting notes" },
  { id: "upload", label: "Files" },
];

function StoragePage() {
  const navigate = useNavigate();
  const [files, setFiles] = useState(null);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [uploading, setUploading] = useState(false);
  const [confirming, setConfirming] = useState(null);
  const [viewing, setViewing] = useState(null);

  const load = useCallback(() => {
    let alive = true;
    setFiles(null);
    setError(null);
    backend.entities.DocFile.list({ sort: "-updated_date", limit: 100 })
      .then((page) => alive && setFiles(page.items || []))
      .catch((loadError) => alive && setError(loadError?.message || "We couldn't open your storage."));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(load, [load]);

  const upload = async (event) => {
    const chosen = Array.from(event.target.files || []);
    event.target.value = "";
    if (!chosen.length) return;
    setUploading(true);
    try {
      for (const file of chosen) {
        const { file_uri } = await backend.integrations.Core.UploadPrivateFile({ file });
        const record = await createDoc(kindFromFile(file), {
          title: file.name,
          file_uri,
          mime_type: file.type || "",
          size_bytes: file.size,
        });
        setFiles((current) => [record, ...(current || [])]);
      }
      toast.success(chosen.length > 1 ? "Files uploaded" : "File uploaded");
    } catch (uploadError) {
      toast.error(uploadError?.message || "We couldn't upload that file.");
    } finally {
      setUploading(false);
    }
  };

  const remove = async (file) => {
    setConfirming(null);
    setFiles((current) => (current || []).filter((item) => item.id !== file.id));
    try {
      await backend.entities.DocFile.delete(file.id);
      toast.success("File deleted");
    } catch {
      toast.error("We couldn't delete that file.");
      load();
    }
  };

  const visible = (files || []).filter((file) => {
    if (filter === "notes" ? !isNotesFile(file) : filter !== "all" && file.kind !== filter) return false;
    const term = query.trim().toLowerCase();
    return !term || String(file.title || "").toLowerCase().includes(term);
  });

  useReflectIQStudio({
    studio: "storage",
    label: "Storage",
    getContext: () =>
      `Storage holds ${(files || []).length} files: ${(files || [])
        .slice(0, 25)
        .map((file) => `${file.title} (${KIND_META[file.kind]?.label || "file"})`)
        .join(", ")}`,
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Storage</h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Every spreadsheet, presentation, form and PDF you create lands here, along with anything you upload.
          </p>
        </div>
        <label className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-violet to-brand-button-end px-5 text-sm font-semibold text-white shadow-lg">
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Upload className="h-4 w-4" aria-hidden="true" />}
          {uploading ? "Uploading…" : "Upload files"}
          <input type="file" multiple onChange={upload} className="hidden" disabled={uploading} />
        </label>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search your files"
            aria-label="Search your files"
            className="h-11 rounded-xl border-line pl-9"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={cn(
                "h-9 shrink-0 rounded-lg px-3 text-xs font-semibold transition-colors",
                filter === item.id
                  ? "bg-brand-violet/10 text-brand-violet"
                  : "text-ink-muted hover:bg-muted hover:text-ink"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorState title="We couldn't open your storage" message={error} />}
      {!error && files === null && <LoadingState rows={4} label="Loading your files" />}

      {!error && files?.length === 0 && (
        <EmptyState
          icon={FolderOpen}
          title="Your storage is empty"
          description="Create a spreadsheet, presentation or form, or upload a file — everything you make is kept here."
        >
          <Button asChild className="btn-brand h-11 rounded-xl px-4 text-sm font-semibold">
            <label className="cursor-pointer">
              Upload a file
              <input type="file" multiple onChange={upload} className="hidden" />
            </label>
          </Button>
        </EmptyState>
      )}

      {!error && files?.length > 0 && visible.length === 0 && (
        <p className="rounded-2xl border border-line bg-surface p-6 text-center text-sm text-ink-muted">
          Nothing matches that search.
        </p>
      )}

      {visible.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {visible.map((file) => {
            const notes = isNotesFile(file);
            const opens = ["sheet", "slides", "form", "pdf"].includes(file.kind);
            return (
              <li
                key={file.id}
                className={cn("flex items-center gap-x-3 gap-y-1 px-3 py-3 sm:px-4", notes && "flex-wrap sm:flex-nowrap")}
              >
                <FileLogo kind={file.kind} size={36} />
                <div className={cn("min-w-0 flex-1", notes && "basis-[70%] sm:basis-0")}>
                  {notes ? (
                    <button
                      type="button"
                      onClick={() => setViewing(file)}
                      className="block max-w-full truncate text-left text-sm font-semibold text-ink hover:text-brand-violet"
                    >
                      {file.title || "Meeting notes"}
                    </button>
                  ) : (
                    <p className="truncate text-sm font-semibold text-ink">{file.title || "Untitled"}</p>
                  )}
                  <p className="text-[11px] text-ink-muted">
                    {KIND_META[file.kind]?.label || "File"}
                    {file.size_bytes ? ` · ${formatBytes(file.size_bytes)}` : ""}
                    {` · ${new Date(file.updated_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
                  </p>
                </div>

                {confirming === file.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => remove(file)}
                      className="flex h-8 items-center gap-1 rounded-lg bg-destructive/10 px-2 text-xs font-semibold text-destructive"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirming(null)}
                      aria-label="Cancel"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-muted"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <div className={cn("flex items-center gap-1", notes && "ml-auto")}>
                    {notes ? (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewing(file)}
                          className="h-8 rounded-lg px-2 text-xs font-semibold text-brand-violet"
                        >
                          View
                        </Button>
                        <PdfButton make={() => downloadFileAsPdf(file)} label={`Download ${file.title} as PDF`} />
                      </>
                    ) : null}
                    {opens ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate({ to: docPath(file) })}
                        className="h-8 rounded-lg px-2 text-xs font-semibold text-brand-violet"
                      >
                        Open
                      </Button>
                    ) : null}
                    {file.file_uri && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadPrivateFile(file.file_uri, file.title).catch(() =>
                            toast.error("We couldn't download that file.")
                          )
                        }
                        aria-label={`Download ${file.title}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-muted hover:text-ink"
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setConfirming(file.id)}
                      aria-label={`Delete ${file.title}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <NotesViewer file={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}