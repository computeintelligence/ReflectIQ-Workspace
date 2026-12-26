import { Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import FileLogo from "@/components/apps/FileLogo";
import FileMenu from "@/components/files/FileMenu";
import { pathOf } from "@/lib/file-actions";
import { relativeTime } from "@/lib/format";

// One file in a grid: a picture of it, its name and when it was last touched,
// with the more-options menu. The whole card opens it.
export default function FileCard({ file, type = "file", preview, meta, onOpen, ...menu }) {
  const path = pathOf(file, type);
  const title = file.title || "Untitled";
  const kind = type === "document" ? "docx" : type === "design" ? "design" : file.kind;
  const open = "after:absolute after:inset-0 after:rounded-[1.25rem] hover:text-brand-violet";
  return (
    <article className="card-premium flex h-full flex-col">
      <div className="h-36 overflow-hidden rounded-t-[1.2rem]">
        {preview || (
          <div className="grid h-full place-items-center bg-gradient-to-br from-canvas to-muted"><FileLogo kind={kind} size={52} /></div>
        )}
      </div>
      <div className="flex flex-1 items-center gap-2.5 py-3 pl-3.5 pr-1.5">
        <FileLogo kind={kind} size={28} className="shrink-0 max-sm:hidden" />
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-1 text-[13.5px] font-medium text-ink">
            {path ? <Link to={path} className={`truncate ${open}`}>{title}</Link> : <button type="button" onClick={onOpen} disabled={!onOpen} className={`truncate ${open}`}>{title}</button>}
            {file.starred && <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400" aria-label="Starred" />}
          </h3>
          <p className="truncate text-[12px] text-ink-muted">{meta || relativeTime(file.updated_date)}</p>
        </div>
        <FileMenu file={file} type={type} className="relative z-10" {...menu} />
      </div>
    </article>
  );
}
