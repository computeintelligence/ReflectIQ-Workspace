import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Eye, FolderOpen, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import FileLogo from "@/components/apps/FileLogo";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import FileRow from "@/components/files/FileRow";
import SearchField from "@/components/files/SearchField";
import Section from "@/components/files/Section";
import useFileList from "@/components/files/useFileList";
import LoadingState from "@/components/LoadingState";
import { downloadFileAsPdf } from "@/components/meet/notes/notes-actions";
import NotesViewer from "@/components/meet/notes/NotesViewer";
import PdfButton from "@/components/meet/notes/PdfButton";
import PageHero, { HERO_BUTTON } from "@/components/PageHero";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import useReflectIQStudio from "@/hooks/useReflectIQStudio";
import { isNotesFile } from "@/lib/meet-notes";
import { KIND_META, createDoc, formatBytes, kindFromFile } from "@/lib/office";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/storage")({
  ssr: false,
  head: () => ({ meta: [{ title: "Storage — ReflectIQ Workspace" }] }),
  component: StoragePage,
});

const FILTERS = [
  { id: "all", label: "Everything" },
  { id: "starred", label: "Starred" },
  { id: "sheet", label: "Spreadsheets" },
  { id: "slides", label: "Presentations" },
  { id: "form", label: "Forms" },
  { id: "pdf", label: "PDFs" },
  { id: "image", label: "Images" },
  { id: "notes", label: "Meeting notes" },
  { id: "upload", label: "Files" },
];

const FEW = 8;
const GLANCE = [
  { kind: "sheet", label: "Spreadsheets" },
  { kind: "slides", label: "Presentations" },
  { kind: "form", label: "Forms" },
  { kind: "pdf", label: "PDFs" },
];

const metaOf = (file) =>
  [isNotesFile(file) ? "Meeting notes" : KIND_META[file.kind]?.label || "File", file.size_bytes ? formatBytes(file.size_bytes) : "", new Date(file.updated_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })]
    .filter(Boolean)
    .join(" · ");

function UploadButton({ uploading, onUpload }) {
  return (
    <label className={cn(HERO_BUTTON, "inline-flex cursor-pointer items-center gap-2 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2", uploading && "opacity-60")}>
      {uploading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Upload className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />}
      {uploading ? "Uploading…" : "Upload files"}
      <input type="file" multiple onChange={onUpload} className="sr-only" disabled={uploading} />
    </label>
  );
}

function StoragePage() {
  const { files, setFiles, menu } = useFileList();
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [folder, setFolder] = useState("");
  const [all, setAll] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [viewing, setViewing] = useState(null);

  useEffect(() => {
    let alive = true;
    backend.entities.DocFile.list({ sort: "-updated_date", limit: 500 })
      .then((page) => alive && setFiles(page.items || []))
      .catch((problem) => alive && setError(problem?.message || "Try again in a moment."));
    return () => {
      alive = false;
    };
  }, [setFiles]);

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

  const folders = [...new Set((files || []).map((file) => file.folder || "My files"))].sort();
  const matching = (files || []).filter((file) => {
    if (filter === "starred" ? !file.starred : filter === "notes" ? !isNotesFile(file) : filter !== "all" && file.kind !== filter) return false;
    if (folder && (file.folder || "My files") !== folder) return false;
    return (file.title || "").toLowerCase().includes(query.trim().toLowerCase());
  });
  const shown = all || query ? matching : matching.slice(0, FEW);

  useReflectIQStudio({
    studio: "storage",
    label: "Storage",
    getContext: () =>
      `Storage holds ${(files || []).length} files: ${(files || [])
        .slice(0, 25)
        .map((file) => `${file.title} (${KIND_META[file.kind]?.label || "file"})`)
        .join(", ")}`,
  });

  const row = (file) => {
    const notes = isNotesFile(file);
    return (
      <FileRow
        key={file.id}
        file={file}
        meta={metaOf(file)}
        folders={folders}
        onOpen={notes ? () => setViewing(file) : undefined}
        actions={notes && <span className="hidden sm:block"><PdfButton make={() => downloadFileAsPdf(file)} label={`Download ${file.title} as PDF`} /></span>}
        menuItems={notes && <DropdownMenuItem onSelect={() => setViewing(file)} className="rounded-xl"><Eye className="mr-2.5 h-4 w-4" strokeWidth={1.7} aria-hidden="true" />View notes</DropdownMenuItem>}
        {...menu}
      />
    );
  };

  return (
    <div className="space-y-9">
      <PageHero lead="Your" title="storage" subtitle="Every spreadsheet, presentation, form and PDF you create lands here, along with anything you upload.">
        <UploadButton uploading={uploading} onUpload={upload} />
      </PageHero>

      {error && <ErrorState title="We couldn't open your storage" message={error} />}
      {!error && files === null && <LoadingState rows={4} label="Loading your files" />}
      {files?.length === 0 && (
        <EmptyState icon={FolderOpen} title="Your storage is empty" description="Create a spreadsheet, presentation or form, or upload a file. Everything you make is kept here.">
          <UploadButton uploading={uploading} onUpload={upload} />
        </EmptyState>
      )}

      {files?.length > 0 && (
        <>
          <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4" aria-label="At a glance">
            {GLANCE.map(({ kind, label }) => (
              <li key={kind}>
                <button type="button" onClick={() => setFilter(filter === kind ? "all" : kind)} aria-pressed={filter === kind} className="card-premium flex w-full items-center gap-3 p-4 text-left aria-pressed:border-ink/40">
                  <FileLogo kind={kind} size={36} />
                  <span className="min-w-0"><span className="block text-[20px] font-medium leading-none text-ink">{files.filter((file) => file.kind === kind).length}</span><span className="mt-1 block truncate text-[12.5px] text-ink-muted">{label}</span></span>
                </button>
              </li>
            ))}
          </ul>

          <Section title="All files" total={query ? 0 : matching.length} few={FEW} all={all} onAll={setAll} tools={<SearchField value={query} onChange={setQuery} label="Search your files" />}>
            <div className="flex items-center gap-2">
              <div role="group" aria-label="Kind of file" className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none]">
                {FILTERS.map((item) => (
                  <button key={item.id} type="button" onClick={() => setFilter(item.id)} aria-pressed={filter === item.id} className="h-9 shrink-0 rounded-full px-3.5 text-[13px] text-ink-muted transition-colors hover:text-ink aria-pressed:bg-ink aria-pressed:text-surface">
                    {item.label}
                  </button>
                ))}
              </div>
              {folders.length > 1 && (
                <select value={folder} onChange={(event) => setFolder(event.target.value)} aria-label="Folder" className="h-9 max-w-[150px] shrink-0 rounded-full bg-surface px-3 text-[13px] text-ink ring-1 ring-line/70">
                  <option value="">All folders</option>
                  {folders.map((name) => <option key={name}>{name}</option>)}
                </select>
              )}
            </div>
            {shown.length ? (
              <ul className="overflow-hidden rounded-3xl bg-surface shadow-soft ring-1 ring-line/60">{shown.map(row)}</ul>
            ) : (
              <p className="rounded-3xl bg-surface p-8 text-center text-[13.5px] text-ink-muted ring-1 ring-line/60">Nothing here matches. Clear the search or pick another kind.</p>
            )}
          </Section>
        </>
      )}

      <NotesViewer file={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}
