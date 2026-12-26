import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { FileText, Loader2, Upload } from "lucide-react";
import { backend } from "@/api/backend";
import FileLogo from "@/components/apps/FileLogo";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

// File → Open: jump to another document, or open a file from this device as a
// new chapter of the document being edited.
export default function OpenDialog({ open, onClose, bookId, onImportFile }) {
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const [books, setBooks] = useState(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return undefined;
    let alive = true;
    setBooks(null);
    setFile(null);
    setError("");
    setBusy(false);
    backend.entities.Book.list("-updated_date", 30)
      .then((list) => alive && setBooks(list || []))
      .catch(() => alive && setBooks([]));
    return () => {
      alive = false;
    };
  }, [open]);

  const openBook = (id) => {
    onClose();
    if (id !== bookId) navigate({ to: "/composer/$bookId", params: { bookId: id } });
  };

  const runImport = async () => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      await onImportFile(file);
      onClose();
    } catch (importError) {
      setError(importError?.message || "We couldn't open that file.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="rounded-[24px] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Open</DialogTitle>
          <DialogDescription>Switch to another document, or open a file from this device.</DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">Your documents</p>

          {books === null && (
            <p className="inline-flex items-center gap-2 py-2 text-xs text-ink-muted">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Loading your documents…
            </p>
          )}

          {books?.length === 0 && (
            <p className="py-2 text-xs text-ink-muted">No documents yet. Create one from the Documents page.</p>
          )}

          {books?.length > 0 && (
            <ul className="max-h-[34vh] space-y-1 overflow-y-auto pr-1">
              {books.map((book) => (
                <li key={book.id}>
                  <button
                    type="button"
                    onClick={() => openBook(book.id)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-xl border border-line px-3 py-2.5 text-left transition-colors hover:bg-muted",
                      book.id === bookId && "border-brand-violet/40 bg-brand-violet/5"
                    )}
                  >
                    <FileLogo kind="docx" size={26} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">{book.title}</span>
                      <span className="block text-[11px] text-ink-muted">
                        {book.id === bookId ? "Open now" : book.status || "draft"}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-2 border-t border-line pt-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Upload a file
          </p>
          <input
            ref={fileRef}
            type="file"
            accept=".md,.markdown,.txt,.html,.htm,.docx,.pdf,.doc,.rtf,.odt"
            className="hidden"
            onChange={(event) => setFile(event.target.files?.[0] || null)}
          />
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => fileRef.current?.click()}
              className="h-10 shrink-0 rounded-xl border-line bg-surface px-3 text-xs font-semibold text-ink"
            >
              <Upload className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Choose file
            </Button>
            <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-xs text-ink-muted">
              <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {file ? file.name : "DOCX, PDF, Word, Markdown, text or HTML"}
            </span>
          </div>
          <Button
            type="button"
            onClick={runImport}
            disabled={!file || busy}
            className="btn-brand h-11 w-full rounded-full px-4 text-sm font-semibold"
          >
            {busy ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <FileText className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            {busy ? "Reading the document…" : "Open as a new chapter"}
          </Button>
          <p className="text-[11px] leading-relaxed text-ink-muted">
            The file's own words become a chapter in this document. A PDF is converted first, which can take
            a few seconds.
          </p>

          {error && (
            <p role="alert" className="rounded-xl bg-destructive/10 p-2.5 text-xs text-destructive">
              {error}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}