import { useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { FileUp, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { formatBytes } from "@/lib/books";
import { splitManuscript } from "@/lib/chapters";
import { Button } from "@/components/ui/button";

const ALLOWED_EXTENSIONS = [".docx", ".md", ".markdown", ".txt", ".pdf"];
const MAX_BYTES = 25 * 1024 * 1024;

export default function ImportForm() {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pickFile = (event) => {
    const chosen = event.target.files?.[0] || null;
    setError("");
    if (!chosen) {
      setFile(null);
      return;
    }
    const extension = `.${chosen.name.split(".").pop()?.toLowerCase()}`;
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      setError("Use a DOCX, Markdown, plain text or PDF file.");
      setFile(null);
      return;
    }
    if (chosen.size > MAX_BYTES) {
      setError("That file is larger than 25 MB. Split it or export a smaller file.");
      setFile(null);
      return;
    }
    setFile(chosen);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!file) {
      setError("Choose a manuscript file first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const extension = `.${file.name.split(".").pop()?.toLowerCase()}`;
      const readable = [".md", ".markdown", ".txt"].includes(extension);
      let parsed = [];

      if (readable) {
        try {
          parsed = splitManuscript(await file.text());
        } catch (readError) {
          parsed = [];
        }
      }

      const { file_uri } = await backend.integrations.Core.UploadPrivateFile({ file });
      const title =
        file.name
          .replace(/\.[^.]+$/, "")
          .replace(/[_-]+/g, " ")
          .trim() || "Imported book";
      const words = parsed.reduce((sum, chapter) => sum + chapter.word_count, 0);

      const book = await backend.entities.Book.create({
        title,
        status: parsed.length ? "writing" : "draft",
        progress: 0,
        word_count: words,
        notes: parsed.length
          ? `${parsed.length} ${parsed.length === 1 ? "chapter" : "chapters"} read from ${file.name}.`
          : "The file is stored privately. Add chapters in the composer to keep writing.",
        last_opened_at: new Date().toISOString(),
      });

      await backend.entities.Asset.create({
        filename: file.name,
        file_uri,
        file_type: "manuscript",
        mime_type: file.type,
        size_bytes: file.size,
        source: "import",
        book_id: book.id,
        book_title: book.title,
      });

      if (parsed.length) {
        await backend.entities.Chapter.bulkCreate(parsed.map((chapter) => ({ ...chapter, book_id: book.id })));
      }

      await backend.entities.Notification.create({
        message: parsed.length
          ? `“${book.title}” was imported with ${parsed.length} chapters from ${file.name}.`
          : `“${book.title}” was imported from ${file.name}.`,
        type: "success",
        read: false,
        link: parsed.length ? `/composer/${book.id}` : `/books/${book.id}`,
      });

      toast.success(parsed.length ? `${parsed.length} chapters imported` : "Manuscript imported");
      navigate(
        parsed.length
          ? { to: "/composer/$bookId", params: { bookId: book.id } }
          : { to: "/books/$bookId", params: { bookId: book.id } }
      );
    } catch (importError) {
      setError(importError?.message || "We couldn't import that file. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6">
      <div className="rounded-2xl border border-dashed border-line bg-canvas p-6 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-violet/10">
          <FileUp className="h-5 w-5 text-brand-violet" aria-hidden="true" />
        </span>
        <p className="mt-3 text-sm font-semibold text-ink">Choose a manuscript file</p>
        <p className="mt-1 text-xs leading-relaxed text-ink-muted">
          DOCX, Markdown, plain text or PDF · up to 25 MB
        </p>
        <input
          ref={inputRef}
          id="manuscript-file"
          type="file"
          accept={ALLOWED_EXTENSIONS.join(",")}
          onChange={pickFile}
          className="sr-only"
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => inputRef.current?.click()}
          className="mt-4 h-11 rounded-xl border-line bg-surface px-4 text-sm font-semibold"
        >
          Browse files
        </Button>
        {file && (
          <p className="mt-3 text-xs text-ink">
            <span className="font-semibold">{file.name}</span> · {formatBytes(file.size)}
          </p>
        )}
      </div>

      <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-ink-muted">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-violet" aria-hidden="true" />
        Files are stored privately. Only you can open them, through a short-lived link.
      </p>

      <p className="mt-2 text-xs leading-relaxed text-ink-muted">
        Markdown and plain text are read into chapters straight away. DOCX and PDF are kept as a file
        for now — you can add chapters by hand in the composer.
      </p>

      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
        <Button type="submit" disabled={busy || !file} className="btn-brand h-12 rounded-xl px-5 text-sm font-semibold">
          {busy ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <FileUp className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          {busy ? "Importing…" : "Import manuscript"}
        </Button>
        <Button
          asChild
          variant="outline"
          className="h-12 rounded-xl border-line bg-surface px-5 text-sm font-semibold text-ink"
        >
          <Link to="/home">Cancel</Link>
        </Button>
      </div>
    </form>
  );
}