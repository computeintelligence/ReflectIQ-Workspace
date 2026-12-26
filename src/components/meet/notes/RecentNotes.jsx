import { useEffect, useState } from "react";
import { backend } from "@/api/backend";
import { NOTES_FOLDER, isNotesFile } from "@/lib/meet-notes";
import { downloadFileAsPdf } from "./notes-actions";
import NotesViewer from "./NotesViewer";
import PdfButton from "./PdfButton";

// The last few meetings' notes, on the way into the next one. Nothing is shown
// until there are some.
export default function RecentNotes() {
  const [files, setFiles] = useState([]);
  const [viewing, setViewing] = useState(null);

  useEffect(() => {
    let alive = true;
    backend.entities.DocFile.filter({ folder: NOTES_FOLDER }, { sort: "-updated_date", limit: 5 })
      .then((page) => alive && setFiles((page.items || []).filter(isNotesFile)))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (!files.length) return null;

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-soft">
      <h2 className="text-[15px] font-bold text-ink">Recent meeting notes</h2>
      <ul className="mt-2 divide-y divide-line">
        {files.map((file) => (
          <li key={file.id} className="flex items-center gap-1 py-2">
            <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">
              {String(file.title || "Meeting notes").replace(/^Meeting notes — /, "")}
            </span>
            <button
              type="button"
              onClick={() => setViewing(file)}
              aria-label={`View ${file.title}`}
              className="h-8 shrink-0 rounded-lg px-2 text-xs font-semibold text-brand-violet hover:bg-brand-violet/10"
            >
              View
            </button>
            <PdfButton short make={() => downloadFileAsPdf(file)} label={`Download ${file.title} as PDF`} />
          </li>
        ))}
      </ul>
      <NotesViewer file={viewing} onClose={() => setViewing(null)} />
    </section>
  );
}
