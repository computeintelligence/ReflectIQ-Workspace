import { useRef } from "react";
import { ArrowUp, FileImage, FileText, Image as ImageIcon, Loader2, Megaphone, Plus, Presentation, Table2 } from "lucide-react";
import AttachedFiles from "@/components/reflectiq/AttachedFiles";
import useComposer from "@/components/reflectiq/useComposer";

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

// The side panel's message box, the files attached to it, and the row of
// formats that turns a message into a finished file.
export default function ReflectIQComposer() {
  const { session, draft, setDraft, files, attach, detach, uploading, full, working, canSend, submit, create, field, onKeyDown } = useComposer();
  const picker = useRef(null);
  return (
    <div className="shrink-0 border-t border-line bg-surface p-2.5">
      <div className="mb-1.5 flex flex-wrap items-center gap-1">
        {FORMATS.map(({ kind, flavor, label, icon: Icon }) => (
          <button key={`${kind}-${flavor || "plain"}`} type="button" onClick={() => create(kind, flavor)} disabled={working} title={`Make a ${label.toLowerCase()}`} className="inline-flex h-7 items-center gap-1 rounded-full px-2 text-[11px] text-ink-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-50">
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      <AttachedFiles files={files} onRemove={detach} />

      <div className="flex items-end gap-1.5 rounded-[26px] border border-line bg-surface p-1.5 shadow-soft transition-colors focus-within:border-ink/20">
        <button type="button" onClick={() => picker.current?.click()} disabled={working || uploading || full} aria-label="Attach a file" title="Attach a file" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-40">
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Plus className="h-[18px] w-[18px]" aria-hidden="true" />}
        </button>
        <input ref={picker} type="file" multiple hidden accept="image/*,.pdf,.docx,.xlsx,.txt,.csv,.md" onChange={attach} />
        <textarea
          ref={field}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          rows={1}
          placeholder={session?.label ? `Ask about ${session.label}…` : "Type your message…"}
          aria-label="Message ReflectIQ"
          className="max-h-40 min-h-[36px] flex-1 resize-none bg-transparent px-2 py-2 text-sm text-ink outline-none placeholder:text-ink-muted/70"
        />
        <button type="button" onClick={submit} disabled={!canSend} aria-label="Send message" title="Send" className="btn-brand grid h-9 w-9 shrink-0 place-items-center rounded-full disabled:opacity-40">
          {working ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ArrowUp className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
