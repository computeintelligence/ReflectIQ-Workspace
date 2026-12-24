import { useCallback, useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { Image } from "@/components/ui/image";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/format";

export default function ChapterMediaPanel({ book, onInsertImage }) {
  const mediaInput = useRef(null);
  const [assets, setAssets] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const loadAssets = useCallback(async () => {
    const page = await backend.entities.Asset.filter(
      { book_id: book.id, file_type: "image" },
      { sort: "-created_date", limit: 60 }
    );
    setAssets(page?.items || []);
  }, [book.id]);

  useEffect(() => {
    loadAssets().catch(() => setAssets([]));
  }, [loadAssets]);

  const upload = async (files) => {
    if (!files?.length) return;
    setBusy("media");
    setError("");
    try {
      for (const file of files) {
        const { file_url } = await backend.integrations.Core.UploadPublicFile({ file });
        await backend.entities.Asset.create({
          filename: file.name,
          file_uri: file_url,
          file_type: "image",
          mime_type: file.type,
          size_bytes: file.size,
          source: "upload",
          book_id: book.id,
          book_title: book.title,
        });
        onInsertImage(`![${file.name.replace(/\.[^.]+$/, "")}](${file_url})`);
      }

      await loadAssets();
      toast.success("Image added to the chapter");
    } catch (uploadError) {
      setError(uploadError?.message || "That upload didn't finish. Please try again.");
    } finally {
      setBusy("");
      if (mediaInput.current) mediaInput.current.value = "";
    }
  };

  const removeAsset = async (asset) => {
    setBusy(asset.id);
    try {
      await backend.entities.Asset.delete(asset.id);
      setAssets((current) => (current || []).filter((item) => item.id !== asset.id));
    } catch {
      setError("We couldn't delete that image.");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="space-y-3">
      <section className="rounded-[20px] border border-line bg-surface p-4 shadow-soft">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-ink">Chapter media</h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Images are added to the end of the chapter, so they travel with it into every export.
            </p>
          </div>
          <input
            ref={mediaInput}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(event) => upload(event.target.files)}
          />
          <Button
            type="button"
            onClick={() => mediaInput.current?.click()}
            disabled={busy === "media"}
            className="h-10 shrink-0 rounded-xl border-line bg-surface px-3 text-xs font-semibold text-ink"
            variant="outline"
          >
            {busy === "media" ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            )}
            Add image
          </Button>
        </div>

        {error && (
          <p role="alert" className="mt-3 rounded-xl bg-destructive/10 p-2.5 text-xs text-destructive">
            {error}
          </p>
        )}

        {assets === null && (
          <p className="mt-3 inline-flex items-center gap-2 text-xs text-ink-muted">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            Loading images…
          </p>
        )}

        {assets?.length === 0 && (
          <p className="mt-3 text-xs leading-relaxed text-ink-muted">
            No images yet. Add a map, a diagram or an illustration.
          </p>
        )}

        {assets?.length > 0 && (
          <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {assets.map((asset) => (
              <li key={asset.id} className="overflow-hidden rounded-xl border border-line">
                <Image
                  src={asset.file_uri}
                  alt={asset.filename}
                  className="h-24 w-full bg-muted"
                  fittingType="fill"
                />
                <div className="flex items-center justify-between gap-1 p-1.5">
                  <span className="min-w-0 flex-1 truncate text-[11px] text-ink-muted">
                    {formatBytes(asset.size_bytes)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onInsertImage(`![${asset.filename.replace(/\.[^.]+$/, "")}](${asset.file_uri})`)}
                    aria-label={`Insert ${asset.filename} into the chapter`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-muted hover:text-ink"
                  >
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeAsset(asset)}
                    disabled={busy === asset.id}
                    aria-label={`Delete ${asset.filename}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-destructive/10 hover:text-destructive"
                  >
                    {busy === asset.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
