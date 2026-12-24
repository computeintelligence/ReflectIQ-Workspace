import { useState } from "react";
import { Loader2 } from "lucide-react";
import { backend } from "@/api/backend";
import { formatBytes, relativeTime } from "@/lib/books";

// The files the page already loads, as the template's compact activity rows:
// a title, muted meta, and a thin progress-style bar. Opening a file still goes
// through the same signed-URL call.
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

  if (error) {
    return (
      <p role="alert" className="mt-4 text-[12px] leading-relaxed text-ink-muted">
        {error}
      </p>
    );
  }

  if (!assets?.length) {
    return (
      <p className="mt-4 text-[12px] leading-relaxed text-ink-muted">
        No files yet. Import a manuscript to keep it beside your book.
      </p>
    );
  }

  return (
    <>
      <ul className="mt-4 space-y-3.5">
        {assets.map((asset, index) => (
          <li key={asset.id}>
            <button
              type="button"
              onClick={() => openFile(asset)}
              disabled={openingId === asset.id}
              className="group block w-full text-left disabled:opacity-60"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate text-[13px] font-semibold text-ink transition-colors group-hover:text-brand-violet">
                  {asset.filename}
                </span>
                <span className="shrink-0 text-[11px] font-semibold text-ink-muted">
                  {openingId === asset.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    formatBytes(asset.size_bytes)
                  )}
                </span>
              </span>
              <span className="mt-1 block truncate text-[11px] text-ink-muted">
                {relativeTime(asset.created_date).toLowerCase()}
                {asset.book_title ? ` · ${asset.book_title}` : ""}
              </span>
              <span aria-hidden="true" className="mt-2 block h-1 overflow-hidden rounded-full bg-canvas">
                <span
                  className="block h-full rounded-full bg-chart-1/60"
                  style={{ width: `${Math.max(30, 100 - index * 14)}%` }}
                />
              </span>
            </button>
          </li>
        ))}
      </ul>

      {openError && (
        <p role="alert" className="mt-3 text-[11px] text-destructive">
          {openError}
        </p>
      )}
    </>
  );
}
