import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { createDoc, docPath } from "@/lib/office";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import EmptyState from "@/components/EmptyState";
import PageHero, { HERO_BUTTON } from "@/components/PageHero";
import FileLogo from "@/components/apps/FileLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// The list page every workspace app shares: create a file, open one, rename it,
// delete it. Storage reads the same records, so anything made here shows up there.
// A section heading, for pages that already open with their own banner.
function SectionHeader({ title, subtitle, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-xl font-bold text-ink">{title}</h2>
        <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}

export default function DocGrid({ kind, title, subtitle, createLabel, icon: Icon, seed, compact = false }) {
  const Header = compact ? SectionHeader : PageHero;
  const navigate = useNavigate();
  const [files, setFiles] = useState(null);
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);

  const load = useCallback(() => {
    let alive = true;
    setFiles(null);
    setError(null);
    backend.entities.DocFile.filter({ kind }, { sort: "-updated_date", limit: 100 })
      .then((page) => {
        if (alive) setFiles(page.items || []);
      })
      .catch((loadError) => {
        if (alive) setError(loadError?.message || "We couldn't load these files.");
      });
    return () => {
      alive = false;
    };
  }, [kind]);

  useEffect(load, [load]);

  const create = async () => {
    if (creating) return;
    setCreating(true);
    try {
      const record = await createDoc(kind, seed);
      navigate({ to: docPath(record) });
    } catch (createError) {
      toast.error(createError?.message || "We couldn't create that file.");
    } finally {
      setCreating(false);
    }
  };

  const rename = async (file) => {
    const next = draftTitle.trim() || "Untitled";
    setEditing(null);
    setFiles((current) => current.map((item) => (item.id === file.id ? { ...item, title: next } : item)));
    try {
      await backend.entities.DocFile.update(file.id, { title: next });
    } catch {
      toast.error("We couldn't rename that file.");
      load();
    }
  };

  const remove = async (file) => {
    setPendingDelete(null);
    setFiles((current) => current.filter((item) => item.id !== file.id));
    try {
      await backend.entities.DocFile.delete(file.id);
      toast.success("File deleted");
    } catch {
      toast.error("We couldn't delete that file.");
      load();
    }
  };

  return (
    <div className="space-y-6">
      <Header icon={Icon} title={title} subtitle={subtitle}>
        <Button onClick={create} disabled={creating} className={compact ? "btn-brand h-11 px-4" : HERO_BUTTON}>
          <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
          {creating ? "Creating…" : createLabel}
        </Button>
      </Header>

      {error && <ErrorState title="We couldn't load these files" message={error} />}
      {!error && files === null && <LoadingState rows={3} label="Loading your files" />}

      {!error && files?.length === 0 && (
        <EmptyState
          icon={Icon}
          title={`No ${title.toLowerCase()} yet`}
          description={`Create your first one — it saves automatically and appears in Storage.`}
        >
          <Button onClick={create} disabled={creating} className="btn-brand h-11 rounded-xl px-4 text-sm font-semibold">
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
            {createLabel}
          </Button>
        </EmptyState>
      )}

      {!error && files?.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {files.map((file) => (
            <li
              key={file.id}
              className="card-premium group p-4"
            >
              <div className="flex items-start gap-3">
                <FileLogo kind={file.kind || kind} size={40} />
                <div className="min-w-0 flex-1">
                  {editing === file.id ? (
                    <div className="flex items-center gap-1">
                      <Input
                        autoFocus
                        value={draftTitle}
                        onChange={(event) => setDraftTitle(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") rename(file);
                          if (event.key === "Escape") setEditing(null);
                        }}
                        className="h-8 rounded-lg text-sm"
                      />
                      <button
                        type="button"
                        aria-label="Save name"
                        onClick={() => rename(file)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-brand-violet hover:bg-brand-violet/10"
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label="Cancel"
                        onClick={() => setEditing(null)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-muted"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => navigate({ to: docPath(file) })}
                      className="block w-full truncate text-left text-sm font-semibold text-ink hover:text-brand-violet"
                    >
                      {file.title || "Untitled"}
                    </button>
                  )}
                  <p className="mt-1 text-[11px] text-ink-muted">
                    Edited {new Date(file.updated_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-1 border-t border-line pt-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate({ to: docPath(file) })}
                  className="h-8 rounded-lg px-2 text-xs font-semibold text-brand-violet"
                >
                  Open
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditing(file.id);
                    setDraftTitle(file.title || "");
                  }}
                  className="h-8 rounded-lg px-2 text-xs font-medium text-ink-muted"
                >
                  <Pencil className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                  Rename
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPendingDelete(file)}
                  className="ml-auto h-8 rounded-lg px-2 text-xs font-medium text-ink-muted hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <AlertDialog open={Boolean(pendingDelete)} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{pendingDelete?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the file from the workspace and from Storage. It can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Keep it</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => remove(pendingDelete)}
              className="rounded-xl bg-destructive text-destructive-foreground"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}