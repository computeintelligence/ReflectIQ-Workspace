import { useEffect, useState } from "react";
import { Copy, FileText, Search } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import LoadingState from "@/components/LoadingState";
import { notesSummary, searchNotes } from "@/lib/meet-notes";
import { copyNotes, downloadPdf, downloadText, loadNotes } from "./notes-actions";
import PdfButton from "./PdfButton";

const ACTION = "h-9 rounded-xl px-3 text-xs font-semibold";

// A saved meeting, readable without leaving the page. `file` is the Storage
// record; the dialog is open while there is one.
export default function NotesViewer({ file, onClose }) {
  return (
    <Dialog open={Boolean(file)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex h-[100dvh] max-w-3xl flex-col gap-0 overflow-hidden border-line bg-surface p-0 sm:h-[85vh]">
        {file ? <Notes key={file.id} file={file} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function Notes({ file }) {
  const [notes, setNotes] = useState(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let alive = true;
    loadNotes(file)
      .then((loaded) => alive && setNotes(loaded))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [file]);

  const found = notes ? searchNotes(notes, query) : [];

  return (
    <>
      <header className="space-y-3 border-b border-line p-4 sm:p-5">
        <div className="pr-8">
          <DialogTitle className="text-base font-bold leading-snug text-ink">
            {notes?.title || file.title || "Meeting notes"}
          </DialogTitle>
          <DialogDescription className="mt-1 text-xs leading-relaxed text-ink-muted">
            {notes ? notesSummary(notes) : "Meeting notes"}
          </DialogDescription>
          {notes?.participants.length ? (
            <p className="mt-1 break-words text-xs text-ink-muted">With {notes.participants.join(", ")}</p>
          ) : null}
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search these notes"
            aria-label="Search these notes"
            className="h-10 rounded-xl border-line pl-9"
          />
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
        {failed ? <p className="text-sm text-ink-muted">We couldn&apos;t open these notes. Close this and try again.</p> : null}
        {!notes && !failed ? <LoadingState rows={4} label="Opening the notes" /> : null}
        {notes && !found.length ? (
          <p className="text-sm text-ink-muted">{query ? "Nothing in these notes matches." : "These notes are empty."}</p>
        ) : null}
        <ol className="space-y-4">
          {found.map((line, index) => (
            <li key={index}>
              <p className="text-xs text-ink-muted">
                <span className="font-semibold text-ink">{line.author || "Guest"}</span> {line.time}
              </p>
              <p dir="auto" className="mt-0.5 break-words text-sm leading-relaxed text-ink">
                {line.text}
              </p>
              {line.original ? (
                <p dir="auto" className="mt-0.5 break-words text-xs leading-relaxed text-ink-muted">
                  {line.original}
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      </div>

      <footer className="flex flex-wrap items-center gap-2 border-t border-line p-3 sm:px-5">
        <PdfButton
          make={() => downloadPdf(notes)}
          disabled={!notes}
          className="btn-brand h-9 rounded-full px-3 text-white"
        />
        <Button variant="outline" disabled={!notes} onClick={() => downloadText(notes)} className={ACTION}>
          <FileText className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          Text
        </Button>
        <Button variant="outline" disabled={!notes} onClick={() => copyNotes(notes)} className={ACTION}>
          <Copy className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          Copy text
        </Button>
      </footer>
    </>
  );
}
