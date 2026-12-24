import { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { Image } from "@/components/ui/image";

// A logo or letterhead image for the header or footer. Uploaded to public
// storage so the printed page and the exported file keep showing it.
export default function ImageField({ label, value, onChange }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const upload = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      const { file_url } = await backend.integrations.Core.UploadPublicFile({ file });
      onChange(file_url);
    } catch (error) {
      toast.error(error?.message || "We couldn't upload that image.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{label}</p>
      {value ? (
        <div className="flex items-center gap-2 rounded-lg border border-line bg-surface p-1.5">
          <Image src={value} alt="" fittingType="fit" className="h-9 w-auto max-w-[96px] object-contain" />
          <button
            type="button"
            onClick={() => onChange("")}
            className="ml-auto flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-semibold text-ink-muted transition-colors hover:bg-muted hover:text-ink"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Remove
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-line text-[11px] font-semibold text-ink-muted transition-colors hover:border-brand-violet/50 hover:text-ink disabled:opacity-50"
        >
          <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
          {busy ? "Uploading…" : "Upload an image"}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          upload(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
    </div>
  );
}