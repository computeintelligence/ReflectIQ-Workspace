import { Link } from "@tanstack/react-router";
import {
  ClipboardList,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Palette,
  PenTool,
  Presentation,
  Search,
  Table2,
  X,
} from "lucide-react";
import { KIND_META, docPath } from "@/lib/office";
import { relativeTime } from "@/lib/format";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import LoadingState from "@/components/LoadingState";

const ICONS = {
  docx: FileText,
  sheet: Table2,
  slides: Presentation,
  form: ClipboardList,
  design: Palette,
  pdf: PenTool,
  image: ImageIcon,
  upload: FolderOpen,
};

// One saved file, in the dashboard's small card shape: an icon, the title, then
// the kind and when it was last touched.
function FileCard({ file }) {
  const Icon = ICONS[file.kind] || FolderOpen;
  return (
    <Link
      to={docPath(file)}
      className="group flex h-full flex-col rounded-xl border border-line bg-surface p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-violet/30 hover:shadow-lift"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-violet/10 text-brand-violet">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="mt-3 line-clamp-2 text-[13px] font-semibold leading-snug text-ink transition-colors group-hover:text-brand-violet">
        {file.title || "Untitled"}
      </span>
      <span className="mt-auto pt-2 text-[11px] text-ink-muted">
        {KIND_META[file.kind]?.label || "File"}
        {` · ${relativeTime(file.updated_date).toLowerCase()}`}
      </span>
    </Link>
  );
}

// The left column: the six files touched most recently as cards, with a compact
// search field that asks the backend for a title match.
export default function RecentFiles({
  files,
  error,
  onRetry,
  query,
  onQueryChange,
  searching,
  onCreateDocument,
  creating,
}) {
  const empty = files !== null && files.length === 0;

  return (
    <section aria-labelledby="recent-files-heading" className="rounded-2xl border border-line bg-surface p-5 shadow-soft">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 id="recent-files-heading" className="text-[15px] font-bold text-ink">
            {searching ? "Search results" : "Recent files"}
          </h2>
          <p className="mt-0.5 text-[12px] text-ink-muted">
            {searching ? `Files matching “${query.trim()}”` : "The six files you touched most recently"}
          </p>
        </div>

        <div className="flex w-full items-center gap-1.5 rounded-lg border border-line bg-canvas px-2.5 py-1 sm:w-[240px]">
          <Search className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search your files"
            aria-label="Search your files"
            className="h-7 min-w-0 flex-1 bg-transparent text-[12px] text-ink placeholder:text-ink-muted/80 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              aria-label="Clear search"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="mt-4">
        {error ? (
          <ErrorState title="We couldn't load your files" message={error} onRetry={onRetry} />
        ) : files === null ? (
          <LoadingState rows={2} label="Loading your files" />
        ) : searching && empty ? (
          <p className="rounded-2xl border border-line bg-canvas/60 p-6 text-center text-[12px] text-ink-muted">
            Nothing matches that search. Try a shorter word or clear the field.
          </p>
        ) : empty ? (
          <EmptyState
            icon={FileText}
            title="No files yet"
            description="Create a document to start, or open storage to upload what you already have."
          >
            <button
              type="button"
              onClick={onCreateDocument}
              disabled={creating}
              className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-70"
            >
              {creating ? "Creating…" : "New document"}
            </button>
            <Link
              to="/storage"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-canvas"
            >
              Go to storage
            </Link>
          </EmptyState>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {files.map((file) => (
              <li key={file.id}>
                <FileCard file={file} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
