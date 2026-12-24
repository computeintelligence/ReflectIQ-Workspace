import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ImagePlus, Loader2, Palette, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import BookCover from "@/components/books/BookCover";
import { Image } from "@/components/ui/image";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/books";

export default function ChapterMediaPanel({ book, onBookSaved, onInsertImage }) {
  const coverInput = useRef(null);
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

  const upload = async (files, kind) => {
    if (!files?.length) return;
    setBusy(kind);
    setError("");
    try {
      for (const file of files) {
        const { file_url } = await backend.integrations.Core.UploadPublicFile({ file });

        if (kind === "cover") {
          const updated = await backend.entities.Book.update(book.id, { cover_url: file_url });
          onBookSaved(updated);
        } else {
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
      }

      if (kind === "media") await loadAssets();
      toast.success(kind === "cover" ? "Cover updated" : "Image added to the chapter");
    } catch (uploadError) {
      setError(uploadError?.message || "That upload didn't finish. Please try again.");
    } finally {
      setBusy("");
      if (coverInput.current) coverInput.current.value = "";
      if (mediaInput.current) mediaInput.current.value = "";
    }
  };

  const removeCover = async () => {
    setBusy("cover");
    setError("");
    try {
      const updated = await backend.entities.Book.update(book.id, { cover_url: "" });
      onBookSaved(updated);
      toast.success("Cover removed");
    } catch (removeError) {
      setError(removeError?.message || "We couldn't remove the cover.");
    } finally {
      setBusy("");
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
        <h2 className="text-sm font-semibold text-ink">Book cover</h2>
        <p className="mt-1 text-xs leading-relaxed text-ink-muted">
          Used on your shelf, in the design studio and in the publishing pack.
        </p>

        <div className="mt-3 flex flex-wrap items-start gap-4">
          <BookCover book={book} className="h-[150px] w-[100px] shrink-0" />

          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <input
              ref={coverInput}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => upload(event.target.files, "cover")}
            />
            <Button
              type="button"
              onClick={() => coverInput.current?.click()}
              disabled={busy === "cover"}
              className="btn-brand h-10 rounded-xl px-3.5 text-xs font-semibold"
            >
              {busy === "cover" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="mr-2 h-4 w-4" aria-hidden="true" />
              )}
              {book.cover_url ? "Replace cover" : "Upload cover"}
            </Button>

            <Button
              asChild
              variant="outline"
              className="h-10 rounded-xl border-line bg-surface px-3.5 text-xs font-semibold text-ink"
            >
              <Link to="/design/$bookId" params={{ bookId: book.id }}>
                <Palette className="mr-2 h-4 w-4" aria-hidden="true" />
                Design it instead
              </Link>
            </Button>

            {book.cover_url && (
              <Button
                type="button"
                variant="ghost"
                onClick={removeCover}
                disabled={busy === "cover"}
                className="h-9 justify-start rounded-lg px-2 text-xs font-semibold text-destructive hover:bg-destructive/5"
              >
                <Trash2 className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
                Remove cover
              </Button>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-[20px] border border-line bg-surface p-4 shadow-soft">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-ink">Chapter media</h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Images are added to the end of the chapter, so they travel with it into the EPUB and print
              editions.
            </p>
          </div>
          <input
            ref={mediaInput}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(event) => upload(event.target.files, "media")}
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