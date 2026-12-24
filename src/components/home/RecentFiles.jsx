import { useState } from "react";
import { FileText, Image as ImageIcon, Loader2, Paperclip, Upload } from "lucide-react";
import { backend } from "@/api/backend";
import { formatBytes, relativeTime } from "@/lib/books";

function FileIcon({ type }) {
  if (type === "cover" || type === "image") {
    return <ImageIcon className="h-4 w-4 text-brand-pink" aria-hidden="true" />;
  }
  if (type === "manuscript") {
    return <FileText className="h-4 w-4 text-brand-violet" aria-hidden="true" />;
  }
  return <Paperclip className="h-4 w-4 text-brand-blue" aria-hidden="true" />;
}

export default function RecentFiles({ assets, error }) {
  const [openingId, setOpeningId] = useState(null);
  const [openError, setOpenError] = useState("");

  const openFile = async (asset) => {
    if (!asset.file_uri) return;
    setOpeningId(asset.id);
    setOpenError("");
    try {
      if (/^https?:\/\//.test(asset.file_uri)) {
        window.open(asset.file_uri, "_blank", "noopener,noreferrer");
        return;
      }
      const { signed_url } = await backend.integrations.Core.CreateFileSignedUrl({
        file_uri: asset.file_uri,
      });
      window.open(signed_url, "_blank", "noopener,noreferrer");
    } catch {
      setOpenError("That file couldn't be opened. It may have been removed.");
    } finally {
      setOpeningId(null);
    }
  };

  return (
    <section className="rounded-[24px] border border-line bg-surface p-5 shadow-soft">
      <div className="flex items-center gap-2">
        <Upload className="h-4 w-4 text-brand-blue" aria-hidden="true" />
        <h2 className="text-sm font-semibold text-ink">Recently added files</h2>
      </div>

      {error ? (
        <p role="alert" className="mt-3 text-sm text-ink-muted">
          {error}
        </p>
      ) : assets?.length ? (
        <ul className="mt-3 divide-y divide-line">
          {assets.map((asset) => (
            <li key={asset.id}>
              <button
                type="button"
                onClick={() => openFile(asset)}
                disabled={openingId === asset.id}
                className="flex min-h-[56px] w-full items-center gap-3 py-2.5 text-left transition-colors hover:text-brand-violet disabled:opacity-60"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                  {openingId === asset.id ? (
                    <Loader2 className="h-4 w-4 animate-spin text-ink-muted" aria-hidden="true" />
                  ) : (
                    <FileIcon type={asset.file_type} />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{asset.filename}</span>
                  <span className="block truncate text-xs text-ink-muted">
                    {formatBytes(asset.size_bytes)} · {relativeTime(asset.created_date).toLowerCase()}
                    {asset.book_title ? ` · ${asset.book_title}` : ""}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          No files yet. Import a manuscript to keep it beside your book.
        </p>
      )}

      {openError && (
        <p role="alert" className="mt-3 text-xs text-destructive">
          {openError}
        </p>
      )}
    </section>
  );
}