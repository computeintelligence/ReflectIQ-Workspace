import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  FileImage,
  FileText,
  Image as ImageIcon,
  Loader2,
  Megaphone,
  Plus,
  Presentation,
  Table2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { useReflectIQ } from "@/components/reflectiq/reflectiq-context";
import { detectFileRequest } from "@/lib/reflectiq-intent";
import { cn } from "@/lib/utils";

// Everything ReflectIQ can hand back as a finished file. The wording the author
// types is the brief; the format decides how it is designed.
const FORMATS = [
  { kind: "document", label: "Document", hint: "PDF or Word", icon: FileText },
  { kind: "deck", label: "Deck", hint: "Slides", icon: Presentation },
  { kind: "sheet", label: "Sheet", hint: "Spreadsheet", icon: Table2 },
  { kind: "image", flavor: "image", label: "Graphic", hint: "Square post", icon: ImageIcon },
  { kind: "image", flavor: "poster", label: "Poster", hint: "Event poster", icon: Megaphone },
  { kind: "image", flavor: "flyer", label: "Flyer", hint: "Promo flyer", icon: FileImage },
];

// The message box, the files the person attaches, and the row of formats that
// turns a message into a finished file.
export default function ReflectIQComposer({ variant = "panel", composerRef, initialPrompt }) {
  const { session, send, compose, busy, composing } = useReflectIQ();
  const [draft, setDraft] = useState(initialPrompt || "");

  // A prompt handed over from the home page: restored on mount (the route can
  // remount once auth resolves) and dropped as soon as the author edits or
  // sends it, so it never comes back on a later visit.
  useEffect(() => {
    if (initialPrompt) return;
    try {
      const handedOver = sessionStorage.getItem("reflectiq.draft");
      if (handedOver) setDraft(handedOver);
    } catch {
      // No stored prompt to restore.
    }
  }, [initialPrompt]);
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const picker = useRef(null);
  const working = busy || composing;
  const page = variant === "page";

  // Media and documents attached here are read as part of the question.
  const attach = async (event) => {
    const picked = Array.from(event.target.files || []).slice(0, 4);
    event.target.value = "";
    if (!picked.length) return;

    setUploading(true);
    try {
      const uploaded = await Promise.all(
        picked.map(async (file) => {
          const { file_uri } = await backend.integrations.Core.UploadPrivateFile({ file });
          return { name: file.name, file_uri, type: file.type };
        })
      );
      setFiles((current) => [...current, ...uploaded].slice(0, 6));
    } catch {
      toast.error("That file didn't upload — try again.");
    } finally {
      setUploading(false);
    }
  };

  const submit = () => {
    if (working || uploading) return;
    const text = draft.trim();
    if (!text && !files.length) return;

    const attached = files;
    setFiles([]);
    setDraft("");
    try {
      sessionStorage.removeItem("reflectiq.draft");
    } catch {
      // Nothing stored to clear.
    }

    // On its own page nothing is open, so a request that names a format is
    // designed and delivered straight away instead of only being discussed.
    const wanted = !attached.length && !session ? detectFileRequest(text) : null;
    if (wanted) {
      compose(wanted.kind, text, wanted.flavor);
      return;
    }

    send(text || "What should I know about the attached file?", attached);
  };

  const create = (kind, flavor) => {
    if (!draft.trim()) {
      toast("Type what the file should be about, then pick a format");
      return;
    }
    compose(kind, draft, flavor);
    setDraft("");
    setFiles([]);
  };

  return (
    <div className={cn("shrink-0 bg-surface", page ? "px-3 pb-3 pt-1 sm:px-4" : "border-t border-line p-2.5")}>
      <div className="mb-1.5 flex flex-wrap items-center gap-1">
        <span className="px-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted/70">Create</span>
        {FORMATS.map(({ kind, flavor, label, icon: Icon }) => (
          <button
            key={`${kind}-${flavor || "plain"}`}
            type="button"
            onClick={() => create(kind, flavor)}
            disabled={working}
            title={`Make a ${label.toLowerCase()}`}
            className="inline-flex h-7 items-center gap-1 rounded-full px-2 text-[11px] font-medium text-ink-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-50"
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {files.length > 0 && (
        <div className="mb-1.5 flex flex-wrap gap-1.5">
          {files.map((file, index) => (
            <span
              key={`${file.file_uri}-${index}`}
              className="inline-flex max-w-[220px] items-center gap-1 rounded-full border border-line bg-canvas px-2 py-1 text-[11px] text-ink-muted"
            >
              <FileText className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{file.name}</span>
              <button
                type="button"
                onClick={() => setFiles((current) => current.filter((_, position) => position !== index))}
                aria-label={`Remove ${file.name}`}
                className="ml-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-muted hover:text-ink"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex items-end gap-1.5 rounded-[26px] border border-line bg-surface p-1.5 shadow-soft transition-colors focus-within:border-ink/20">
        <button
          type="button"
          onClick={() => picker.current?.click()}
          disabled={working || uploading || files.length >= 6}
          aria-label="Attach a file"
          title="Attach a file"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-40"
        >
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
          )}
        </button>
        <input
          ref={picker}
          type="file"
          multiple
          hidden
          accept="image/*,.pdf,.docx,.xlsx,.txt,.csv,.md"
          onChange={attach}
        />

        <textarea
          ref={composerRef}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            try {
              sessionStorage.removeItem("reflectiq.draft");
            } catch {
              // Nothing stored to clear.
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
          rows={1}
          placeholder={session?.label ? `Ask about ${session.label}…` : "Type your message…"}
          aria-label="Message ReflectIQ"
          className="max-h-40 min-h-[36px] flex-1 resize-none rounded-3xl border-0 bg-transparent px-2 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none"
        />
        <button
          type="button"
          onClick={submit}
          disabled={(!draft.trim() && !files.length) || working || uploading}
          aria-label="Send message"
          title="Send"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-white transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          {working ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      <p className="mt-1.5 px-1 text-center text-[10px] leading-relaxed text-ink-muted/80">
        Just describe the file — ReflectIQ reads your Storage for context, designs it, and you choose download or
        storage. Attached files are stored privately.
      </p>
    </div>
  );
}
