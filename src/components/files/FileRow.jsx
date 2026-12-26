import { Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import FileLogo from "@/components/apps/FileLogo";
import FileMenu from "@/components/files/FileMenu";
import { downloadFile, pathOf } from "@/lib/file-actions";
import { toast } from "sonner";

// One file in a list. Its name opens it, or downloads it when the workspace has
// no page for that kind of file.
export default function FileRow({ file, type = "file", meta, onOpen, actions, menuItems, ...menu }) {
  const path = pathOf(file, type);
  const title = file.title || "Untitled";
  const name = "block max-w-full truncate text-left text-[14px] font-medium text-ink hover:text-brand-violet";
  const open = onOpen || (() => downloadFile(file).catch(() => toast.error("We couldn't download that file.")));
  return (
    <li className="flex items-center gap-3.5 border-b border-line/60 py-3 pl-4 pr-2 transition-colors last:border-0 hover:bg-canvas/70 sm:pl-5 sm:pr-3">
      <FileLogo kind={type === "document" ? "docx" : type === "design" ? "design" : file.kind} size={36} />
      <div className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-1.5">
          {path && !onOpen ? <Link to={path} className={name}>{title}</Link> : <button type="button" onClick={open} className={name}>{title}</button>}
          {file.starred && <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400" aria-label="Starred" />}
        </span>
        <span className="block truncate text-[12.5px] text-ink-muted">{meta}</span>
      </div>
      {actions}
      <FileMenu file={file} type={type} {...menu}>{menuItems}</FileMenu>
    </li>
  );
}
