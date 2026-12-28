import { useRef } from "react";
import { Link } from "@tanstack/react-router";
import AiMark from "@/components/reflectiq/AiMark";
import { FileImage, FileText, ImagePlus, Loader2, Megaphone, Mic, MoreHorizontal, Navigation, Plus, Presentation, Search, Sparkles, Table2 } from "lucide-react";
import AttachedFiles from "@/components/reflectiq/AttachedFiles";
import CreditsMeter from "@/components/reflectiq/CreditsMeter";
import useDictation from "@/components/reflectiq/useDictation";
import { useShell } from "@/components/shell/ShellContext";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const CHIP = "btn-brand inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[11.5px] disabled:opacity-50 xl:h-9 xl:px-3.5 xl:text-[12.5px]";
const CHIP_ICON = { className: "h-3.5 w-3.5 xl:h-4 xl:w-4", strokeWidth: 1.6, "aria-hidden": true };

const MORE = [
  { kind: "sheet", label: "Make a spreadsheet", icon: Table2 },
  { kind: "image", flavor: "poster", label: "Make a poster", icon: Megaphone },
  { kind: "image", flavor: "flyer", label: "Make a flyer", icon: FileImage },
];

// The assistant page's message box: the words on top, the things it can make
// underneath.
export default function AiComposer({ composer }) {
  const { draft, setDraft, files, attach, detach, uploading, full, working, canSend, submit, create, field, onKeyDown } = composer;
  const { openSearch } = useShell();
  const picker = useRef(null);
  const { listening, toggle } = useDictation((words) => {
    const now = field.current?.value || "";
    setDraft(now ? `${now} ${words}` : words);
  });

  return (
    <div className="mx-auto w-full max-w-[528px] shrink-0 rounded-[20px] bg-[rgba(230,233,246,0.6)] p-1.5 pt-0 backdrop-blur dark:bg-white/5 xl:max-w-[660px]">
      <div className="flex h-8 items-center justify-between gap-2 px-2 text-[11px] text-ink-muted xl:h-9 xl:text-[12px]">
        <span className="hidden min-w-0 items-center gap-1.5 truncate sm:flex"><AiMark className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />Works with your files and apps</span>
        <span className="flex min-w-0 items-center gap-2 sm:gap-3">
          <CreditsMeter className="min-w-0" />
          <Link
            to="/billing"
            className="inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-1 font-medium text-ink transition-colors hover:bg-white/70 dark:hover:bg-white/10"
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
            Upgrade
          </Link>
        </span>
      </div>

      <div className="rounded-2xl bg-surface p-3.5 shadow-[0_10px_30px_-24px_rgba(35,38,90,0.6)]">
        <AttachedFiles files={files} onRemove={detach} />
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => picker.current?.click()} disabled={working || uploading || full} aria-label="Attach a file" title="Attach a file" className="grid h-8 w-6 shrink-0 place-items-center text-ink-muted hover:text-ink disabled:opacity-40">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Plus className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />}
          </button>
          <input ref={picker} type="file" multiple hidden accept="image/*,.pdf,.docx,.xlsx,.txt,.csv,.md" onChange={attach} />
          <span className="h-4 w-px shrink-0 bg-line" aria-hidden="true" />
          <textarea
            ref={field}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={onKeyDown}
            rows={draft.length > 70 || draft.includes("\n") ? 3 : 1}
            placeholder="Example: “Explain quantum computing in simple terms”"
            aria-label="Message ReflectIQ"
            className="min-w-0 flex-1 resize-none bg-transparent placeholder-shown:overflow-hidden placeholder:truncate py-1.5 text-[16px] leading-5 text-ink outline-none placeholder:text-ink-muted sm:text-[13px] xl:text-[14px]"
          />
          <button type="button" onClick={toggle} aria-pressed={listening} aria-label={listening ? "Stop dictation" : "Dictate"} title={listening ? "Stop dictation" : "Dictate"} className={cn("round-button h-9 w-9 ring-1 ring-line/60", listening && "animate-pulse text-destructive hover:text-destructive")}>
            <Mic className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
          </button>
          <button type="button" onClick={submit} disabled={!canSend} aria-label="Send message" title="Send" className="btn-brand grid h-9 w-9 shrink-0 place-items-center rounded-full disabled:cursor-default">
            {working ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Navigation className="h-4 w-4 -translate-x-px translate-y-px" strokeWidth={1.6} aria-hidden="true" />}
          </button>
        </div>

        {/* Wrapped rather than scrolled sideways, so every shortcut stays visible
            on a phone instead of being cut off at the edge. */}
        <div className="mt-3 flex flex-wrap gap-1 pb-0.5">
          <button type="button" disabled={working} onClick={() => create("document")} className={CHIP}><FileText {...CHIP_ICON} />Write a report</button>
          <button type="button" disabled={working} onClick={() => create("image", "image")} className={CHIP}><ImagePlus {...CHIP_ICON} />Make an image</button>
          <button type="button" onClick={openSearch} className={CHIP}><Search {...CHIP_ICON} />Search</button>
          <button type="button" disabled={working} onClick={() => create("deck")} className={CHIP}><Presentation {...CHIP_ICON} />Create slides</button>
          <DropdownMenu>
            <DropdownMenuTrigger disabled={working} aria-label="More to make" title="More to make" className={cn(CHIP, "w-8 justify-center px-0 xl:w-9 xl:px-0")}><MoreHorizontal {...CHIP_ICON} /></DropdownMenuTrigger>
            <DropdownMenuContent align="end" side="top" className="w-52 rounded-2xl p-1.5">
              {MORE.map(({ kind, flavor, label, icon: Icon }) => (
                <DropdownMenuItem key={label} onSelect={() => create(kind, flavor)}><Icon className="mr-2 h-4 w-4" aria-hidden="true" />{label}</DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}
