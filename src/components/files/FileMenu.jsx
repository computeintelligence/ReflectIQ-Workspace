import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Copy, Download, ExternalLink, FolderInput, FolderOpen, Info, Link2, MoreVertical, Pencil, Star, StarOff, Trash2 } from "lucide-react";
import { toast } from "sonner";
import FileDialogs from "@/components/files/FileDialogs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { canDownload, canMove, downloadFile, duplicateFile, pathOf, starFile } from "@/lib/file-actions";
import { cn } from "@/lib/utils";

// The three dots beside every file in the workspace. The list it sits in hears
// about each change: `onChange` with the new record, `onAdd` with a copy and
// `onRemove` with what was deleted. `children` are items only that list has.
export default function FileMenu({ file, type = "file", folders, onChange, onAdd, onRemove, children, className }) {
  const navigate = useNavigate();
  const [dialog, setDialog] = useState(null);
  const path = pathOf(file, type);
  const title = file.title || "Untitled";

  const copyLink = () =>
    navigator.clipboard.writeText(`${window.location.origin}${path}`).then(() => toast.success("Link copied"), () => toast.error("Your browser blocked copying."));
  const duplicate = () =>
    toast.promise(duplicateFile(file, type).then(onAdd), { loading: "Making a copy…", success: "Copy made", error: "We couldn't copy that file." });
  const download = () => downloadFile(file).catch(() => toast.error("We couldn't download that file."));
  const star = async () => {
    try {
      onChange(await starFile(file));
    } catch {
      toast.error("We couldn't change the star.");
    }
  };

  const item = (Icon, label, run, danger) => (
    <DropdownMenuItem onSelect={run} className={cn("rounded-xl", danger && "text-destructive focus:text-destructive")}>
      <Icon className="mr-2.5 h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
      {label}
    </DropdownMenuItem>
  );

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger aria-label={`More options for ${title}`} title="More options" className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-muted hover:text-ink data-[state=open]:bg-muted data-[state=open]:text-ink", className)}>
          <MoreVertical className="h-4 w-4" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52 rounded-2xl p-1.5">
          {path && item(FolderOpen, "Open", () => navigate({ to: path }))}
          {path && item(ExternalLink, "Open in a new tab", () => window.open(path, "_blank", "noopener"))}
          {children}
          {(path || children) && <DropdownMenuSeparator />}
          {item(Pencil, "Rename", () => setDialog("rename"))}
          {item(Copy, "Make a copy", duplicate)}
          {type === "file" && item(file.starred ? StarOff : Star, file.starred ? "Remove star" : "Add star", star)}
          {canMove(file, type) && item(FolderInput, "Move to folder", () => setDialog("move"))}
          {path && item(Link2, "Copy link", copyLink)}
          {canDownload(file, type) && item(Download, "Download", download)}
          {item(Info, "Details", () => setDialog("details"))}
          <DropdownMenuSeparator />
          {item(Trash2, "Delete", () => setDialog("delete"), true)}
        </DropdownMenuContent>
      </DropdownMenu>
      {dialog && <FileDialogs mode={dialog} file={file} type={type} folders={folders} onClose={() => setDialog(null)} onChange={onChange} onRemove={onRemove} />}
    </>
  );
}
