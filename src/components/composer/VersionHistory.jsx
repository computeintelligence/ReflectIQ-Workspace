import { useEffect, useState } from "react";
import { History } from "lucide-react";
import { backend } from "@/api/backend";
import { relativeTime } from "@/lib/format";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export default function VersionHistory({ chapterId, onRestore }) {
  const [open, setOpen] = useState(false);
  const [versions, setVersions] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open || !chapterId) return;
    let alive = true;
    setVersions(null);
    setError(null);

    backend.entities.ChapterVersion.filter({ chapter_id: chapterId }, { sort: "-created_date", limit: 20 })
      .then((page) => {
        if (alive) setVersions(page?.items || []);
      })
      .catch((loadError) => {
        if (alive) setError(loadError?.message || "We couldn't load the versions.");
      });

    return () => {
      alive = false;
    };
  }, [open, chapterId]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={!chapterId}
          className="h-10 rounded-xl border-line bg-surface px-3 text-xs font-semibold text-ink"
        >
          <History className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Versions
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-[24px] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Version history</DialogTitle>
          <DialogDescription>
            A version is kept automatically about every ten minutes while you write. Restoring one puts
            its text back in the editor.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[52vh] overflow-y-auto">
          {versions === null && !error && <p className="py-8 text-center text-sm text-ink-muted">Loading versions…</p>}
          {error && (
            <p role="alert" className="py-8 text-center text-sm text-destructive">
              {error}
            </p>
          )}
          {versions?.length === 0 && (
            <p className="py-8 text-center text-sm text-ink-muted">
              No versions yet. Keep writing and one will appear.
            </p>
          )}
          {versions?.length > 0 && (
            <ul className="divide-y divide-line">
              {versions.map((version) => (
                <li key={version.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{relativeTime(version.created_date)}</p>
                    <p className="text-xs text-ink-muted">
                      {(version.word_count || 0).toLocaleString("en-US")} words · {version.title || "Untitled chapter"}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      onRestore(version);
                      setOpen(false);
                    }}
                    className="h-9 shrink-0 rounded-lg border-line px-3 text-xs font-semibold"
                  >
                    Restore
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}