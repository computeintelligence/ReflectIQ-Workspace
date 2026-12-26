import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { moveFile, removeFile, renameFile } from "@/lib/file-actions";
import { KIND_META, formatBytes } from "@/lib/office";

const moment = (value) => new Date(value).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

function Details({ file, type }) {
  const rows = [
    ["Kind", type === "document" ? "Document" : type === "design" ? "Design" : KIND_META[file.kind]?.label || "File"],
    type === "file" && ["Folder", file.folder || "My files"],
    type === "document" && ["Words", Number(file.word_count || 0).toLocaleString("en-US")],
    file.size_bytes > 0 && ["Size", formatBytes(file.size_bytes)],
    ["Created", moment(file.created_date)],
    ["Last edited", moment(file.updated_date)],
  ].filter(Boolean);
  return (
    <dl className="divide-y divide-line/70 text-[13.5px]">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 py-2.5"><dt className="text-ink-muted">{label}</dt><dd className="text-right text-ink">{value}</dd></div>
      ))}
    </dl>
  );
}

// The questions the more-options menu asks: a new name, a folder, are you sure.
export default function FileDialogs({ mode, file, type, folders = [], onClose, onChange, onRemove }) {
  const title = file.title || "Untitled";
  const [value, setValue] = useState(mode === "move" ? file.folder || "My files" : title);
  const [busy, setBusy] = useState(false);

  const act = async (work, done, failed) => {
    setBusy(true);
    try {
      const result = await work();
      onClose();
      done(result);
    } catch (error) {
      console.error(error);
      toast.error(failed);
      setBusy(false);
    }
  };
  const save = (event) => {
    event.preventDefault();
    const next = value.trim();
    if (!next) return;
    if (mode === "move") act(() => moveFile(file, next), (saved) => { onChange(saved); toast.success(`Moved to ${next}`); }, "We couldn't move that file.");
    else if (next === title) onClose();
    else act(() => renameFile(file, type, next), onChange, "We couldn't rename that file.");
  };
  const remove = () =>
    act(() => removeFile(file, type), () => { onRemove(file); toast.success("Deleted"); }, "We couldn't delete that file.");

  const heading = { rename: "Rename", move: "Move to a folder", details: title, delete: `Delete “${title}”?` }[mode];
  const note = {
    rename: "Give it a name that is easy to find.",
    move: "Pick one of your folders, or type a new name.",
    details: "About this file",
    delete: file.kind === "form" ? "The form, its answers and their files are removed. This can't be undone." : "It is removed from your workspace. This can't be undone.",
  }[mode];

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="max-w-md rounded-3xl p-6">
        <DialogHeader>
          <DialogTitle className="break-words pr-6 text-[18px] font-medium leading-snug">{heading}</DialogTitle>
          <DialogDescription>{note}</DialogDescription>
        </DialogHeader>
        {mode === "details" && <Details file={file} type={type} />}
        {mode === "delete" && (
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={onClose} disabled={busy}>Keep it</Button>
            <Button variant="destructive" onClick={remove} disabled={busy}>{busy && <Loader2 className="animate-spin" aria-hidden="true" />}Delete</Button>
          </DialogFooter>
        )}
        {(mode === "rename" || mode === "move") && (
          <form onSubmit={save} className="space-y-4">
            <Input autoFocus value={value} maxLength={200} onFocus={(event) => event.target.select()} onChange={(event) => setValue(event.target.value)} aria-label={mode === "move" ? "Folder" : "Name"} className="h-11 rounded-full px-4" />
            {mode === "move" && (
              <div className="flex flex-wrap gap-1.5">
                {[...new Set(["My files", ...folders])].map((folder) => (
                  <button key={folder} type="button" onClick={() => setValue(folder)} aria-pressed={value === folder} className="rounded-full bg-muted px-3 py-1.5 text-[12.5px] text-ink-muted hover:text-ink aria-pressed:bg-ink aria-pressed:text-surface">{folder}</button>
                ))}
              </div>
            )}
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
              <Button type="submit" disabled={busy || !value.trim()}>{busy && <Loader2 className="animate-spin" aria-hidden="true" />}{mode === "move" ? "Move" : "Save"}</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
