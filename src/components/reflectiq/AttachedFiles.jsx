import { FileText, X } from "lucide-react";

export default function AttachedFiles({ files, onRemove }) {
  if (!files.length) return null;
  return (
    <ul className="mb-2 flex flex-wrap gap-1.5">
      {files.map((file, index) => (
        <li key={`${file.file_uri}-${index}`} className="inline-flex max-w-[220px] items-center gap-1 rounded-full bg-muted py-1 pl-2.5 pr-1 text-[11px] text-ink-muted">
          <FileText className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="truncate">{file.name}</span>
          <button type="button" onClick={() => onRemove(index)} aria-label={`Remove ${file.name}`} className="grid h-5 w-5 shrink-0 place-items-center rounded-full hover:bg-surface hover:text-ink">
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}
