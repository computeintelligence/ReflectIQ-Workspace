import { useRef, useState } from "react";
import { FileText, Loader2, UploadCloud } from "lucide-react";
import { Tile } from "@/components/designstudio/MediaPanel";
import { cn } from "@/lib/utils";

const size = (bytes) => (!bytes ? "" : bytes > 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

// Uploads: drop or pick any file. Pictures, footage and sound go straight onto
// the design; other files are kept here so they stay with the project.
export default function UploadsPanel({ uploads, uploading, onAdd, onImport }) {
  const fileRef = useRef(null);
  const [over, setOver] = useState(false);

  const take = (list) => Array.from(list || []).forEach((file) => onImport(file));

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={uploading}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setOver(false);
          take(event.dataTransfer.files);
        }}
        className={cn(
          "flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed px-3 py-6 text-center transition-colors",
          over ? "border-[#141418] bg-[#f1f1f3]" : "border-[#d9d9de] bg-[#fafafb] hover:bg-[#f3f3f5]",
          uploading && "opacity-60"
        )}
      >
        {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <UploadCloud className="h-5 w-5" aria-hidden="true" />}
        <span className="text-[12.5px] font-semibold text-[#141418]">{uploading ? "Uploading…" : "Upload files"}</span>
        <span className="text-[11px] text-[#8a8a93]">Drop any file here, or click to browse</span>
      </button>
      <input ref={fileRef} type="file" multiple className="hidden" onChange={(event) => {
        take(event.target.files);
        event.target.value = "";
      }} />

      <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-0.5">
        {uploads.length === 0 ? (
          <p className="py-6 text-center text-[12px] text-[#8a8a93]">Nothing uploaded yet.</p>
        ) : (
          <div className="grid grid-cols-2 gap-x-2.5 gap-y-3">
            {uploads.map((item) =>
              item.type === "file" ? (
                <div key={item.id}>
                  <a
                    href={item.src}
                    target="_blank"
                    rel="noreferrer"
                    title="Open file"
                    className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 rounded-xl bg-[#f1f1f3] text-[#6f6f78] hover:bg-[#e9e9ec]"
                  >
                    <FileText className="h-6 w-6" aria-hidden="true" />
                    <span className="text-[10px] font-medium">{size(item.size) || "File"}</span>
                  </a>
                  <p className="mt-1.5 truncate text-[11.5px] font-medium text-[#141418]">{item.label}</p>
                </div>
              ) : (
                <Tile key={item.id} item={item} onAdd={onAdd} />
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
