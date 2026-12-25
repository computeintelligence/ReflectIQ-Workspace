import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { FilePlus2, FileText, FileUp, Loader2, MoreHorizontal, Pencil, PenLine, Search, Trash2, Type } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import ErrorState from "@/components/ErrorState";
import LoadingState from "@/components/LoadingState";
import PageHero, { HERO_BUTTON } from "@/components/PageHero";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { formatBytes } from "@/lib/office";
import { addPdf, deletePdf } from "@/lib/pdf/files";
import { cn } from "@/lib/utils";

const MAX_MB = 50;

export default function PdfLibrary() {
  const navigate = useNavigate();
  const [files, setFiles] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [over, setOver] = useState(false);
  const [query, setQuery] = useState("");
  const [removing, setRemoving] = useState(null);
  const [renaming, setRenaming] = useState("");

  useEffect(() => {
    let alive = true;
    backend.entities.DocFile.filter({ kind: "pdf" }, { sort: "-updated_date", limit: 200 })
      .then((page) => alive && setFiles(page.items || []))
      .catch((problem) => alive && setError(problem?.message || "Try again in a moment."));
    return () => {
      alive = false;
    };
  }, []);

  const go = (record) => navigate({ to: "/sign/$fileId", params: { fileId: record.id } });

  const upload = async (list) => {
    const chosen = [...(list || [])];
    if (!chosen.length || busy) return;
    const added = [];
    for (const file of chosen) {
      if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) {
        toast.error(`${file.name} isn't a PDF.`);
        continue;
      }
      if (file.size > MAX_MB * 1024 * 1024) {
        toast.error(`${file.name} is over ${MAX_MB} MB.`);
        continue;
      }
      setBusy(`Uploading ${file.name}…`);
      try {
        const record = await addPdf(file);
        added.push(record);
        setFiles((now) => [record, ...(now || [])]);
      } catch (problem) {
        toast.error(problem?.message || `We couldn't upload ${file.name}.`);
      }
    }
    setBusy("");
    if (added.length === 1) go(added[0]);
  };

  const blank = async () => {
    setBusy("Creating…");
    try {
      const { pdfEngine } = await import("@/lib/pdf/browser");
      const page = (await pdfEngine()).blank();
      const bytes = page.save();
      page.close();
      go(await addPdf(bytes, "Untitled PDF"));
    } catch (problem) {
      toast.error(problem?.message || "We couldn't create that PDF.");
      setBusy("");
    }
  };

  const rename = async (file, title) => {
    setRenaming("");
    const next = title.trim();
    if (!next || next === file.title) return;
    setFiles((now) => now.map((item) => (item.id === file.id ? { ...item, title: next } : item)));
    try {
      await backend.entities.DocFile.update(file.id, { title: next });
    } catch {
      setFiles((now) => now.map((item) => (item.id === file.id ? file : item)));
      toast.error("We couldn't rename that file.");
    }
  };
  const remove = async () => {
    const file = removing;
    setRemoving(null);
    try {
      await deletePdf(file);
      setFiles((now) => now.filter((item) => item.id !== file.id));
      toast.success("PDF deleted");
    } catch {
      toast.error("We couldn't delete that PDF.");
    }
  };

  const shown = (files || []).filter((file) => file.title.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="space-y-6">
      <PageHero icon={PenLine} title="Edit, fill & sign PDFs" subtitle="Change the words and pictures in any PDF, fill its fields, sign it, and rearrange its pages.">
        <Button onClick={blank} disabled={Boolean(busy)} className={HERO_BUTTON}><FilePlus2 className="mr-2 h-4 w-4" aria-hidden="true" />New blank PDF</Button>
      </PageHero>

      <label
        onDragOver={(event) => { event.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => { event.preventDefault(); setOver(false); upload(event.dataTransfer.files); }}
        className={cn("flex cursor-pointer flex-col items-center gap-2 rounded-3xl border-2 border-dashed px-6 py-12 text-center transition-colors focus-within:border-brand-violet", over ? "border-brand-violet bg-brand-violet/5" : "border-line bg-surface hover:border-brand-violet/50")}
      >
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-violet/10 text-brand-violet">{busy ? <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" /> : <FileUp className="h-6 w-6" aria-hidden="true" />}</span>
        <span className="text-[16px] font-bold text-ink">{busy || "Drop a PDF here, or choose one"}</span>
        <span className="text-[13px] text-ink-muted">Up to {MAX_MB} MB. Stored privately: only you can open it.</span>
        <input type="file" accept="application/pdf,.pdf" multiple disabled={Boolean(busy)} onChange={(event) => { upload(event.target.files); event.target.value = ""; }} className="sr-only" />
      </label>

      {error && <ErrorState title="We couldn't load your PDFs" message={error} />}
      {!error && files === null && <LoadingState rows={2} label="Loading your PDFs" />}
      {files?.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="mr-auto font-display text-xl font-bold text-ink">Your PDFs</h2>
            <label className="relative w-full sm:w-60">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search PDFs" aria-label="Search PDFs" className="h-10 w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-[13.5px] text-ink outline-none focus:border-brand-violet/50" />
            </label>
          </div>
          {!shown.length && <p className="py-10 text-center text-[13.5px] text-ink-muted">No PDF matches “{query}”.</p>}
          <ul className="overflow-hidden rounded-2xl border border-line bg-surface shadow-soft">
            {shown.map((file) => (
              <li key={file.id} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-0 hover:bg-canvas/60">
                <span className="grid h-11 w-9 shrink-0 place-items-center rounded-lg bg-red-50 text-red-600"><FileText className="h-5 w-5" aria-hidden="true" /></span>
                <div className="min-w-0 flex-1">
                  {renaming === file.id
                    ? <input autoFocus defaultValue={file.title} aria-label="PDF name" onBlur={(event) => rename(file, event.target.value)} onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()} className="h-8 w-full max-w-sm rounded-lg border border-brand-violet/50 bg-surface px-2 text-[14px] font-semibold text-ink outline-none" />
                    : <Link to="/sign/$fileId" params={{ fileId: file.id }} className="block truncate text-[14.5px] font-semibold text-ink hover:text-brand-violet">{file.title}</Link>}
                  <p className="text-[12.5px] text-ink-muted">{formatBytes(file.size_bytes)} · {file.snapshot?.original_uri ? "edited" : "added"} {new Date(file.updated_date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
                </div>
                <Button asChild variant="outline" className="hidden h-9 rounded-xl border-line px-3 text-[13px] sm:inline-flex"><Link to="/sign/$fileId" params={{ fileId: file.id }}><Type className="mr-1.5 h-4 w-4" aria-hidden="true" />Edit</Link></Button>
                <DropdownMenu>
                  <DropdownMenuTrigger aria-label={`More for ${file.title}`} className="grid h-10 w-10 place-items-center rounded-lg text-ink-muted hover:bg-canvas hover:text-ink"><MoreHorizontal className="h-4 w-4" aria-hidden="true" /></DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-40 rounded-xl">
                    <DropdownMenuItem onSelect={() => setTimeout(() => setRenaming(file.id), 50)}><Pencil className="mr-2 h-4 w-4" />Rename</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => setRemoving(file)} className="text-destructive focus:text-destructive"><Trash2 className="mr-2 h-4 w-4" />Delete</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            ))}
          </ul>
        </section>
      )}

      <AlertDialog open={Boolean(removing)} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader><AlertDialogTitle>Delete “{removing?.title}”?</AlertDialogTitle><AlertDialogDescription>The PDF and its original are removed from your workspace. This can't be undone.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel className="rounded-xl">Keep it</AlertDialogCancel><AlertDialogAction onClick={remove} className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
