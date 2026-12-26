import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { FilePlus2, FileUp, Loader2, PenLine } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import ErrorState from "@/components/ErrorState";
import FileRow from "@/components/files/FileRow";
import SearchField from "@/components/files/SearchField";
import Section from "@/components/files/Section";
import useFileList from "@/components/files/useFileList";
import LoadingState from "@/components/LoadingState";
import PageHero, { HERO_BUTTON } from "@/components/PageHero";
import SignatureDialog from "@/components/pdf/SignatureDialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";
import { formatBytes } from "@/lib/office";
import { addPdf } from "@/lib/pdf/files";
import { cn } from "@/lib/utils";

const MAX_MB = 50;
const FEW = 6;

export default function PdfLibrary() {
  const navigate = useNavigate();
  const { files, setFiles, menu } = useFileList();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [over, setOver] = useState(false);
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
  const [signatures, setSignatures] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    let alive = true;
    backend.entities.DocFile.filter({ kind: "pdf" }, { sort: "-updated_date", limit: 200 })
      .then((page) => alive && setFiles(page.items || []))
      .catch((problem) => alive && setError(problem?.message || "Try again in a moment."));
    return () => {
      alive = false;
    };
  }, [setFiles]);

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

  const matching = (files || []).filter((file) => file.title.toLowerCase().includes(query.trim().toLowerCase()));
  const shown = all || query ? matching : matching.slice(0, FEW);

  return (
    <div className="space-y-9">
      <PageHero lead="Edit, fill and" title="sign PDFs" subtitle="Change the words and pictures in any PDF, fill its fields, sign it, and rearrange its pages.">
        <Button onClick={blank} disabled={Boolean(busy)} className={HERO_BUTTON}><FilePlus2 className="h-4 w-4" aria-hidden="true" />New blank PDF</Button>
        <Button variant="outline" onClick={() => setSignatures(true)} className="h-11 rounded-full px-5 text-[13.5px] font-medium"><PenLine className="h-4 w-4" aria-hidden="true" />My signatures</Button>
      </PageHero>

      <label
        onDragOver={(event) => { event.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => { event.preventDefault(); setOver(false); upload(event.dataTransfer.files); }}
        className={cn("flex cursor-pointer flex-col items-center gap-2 rounded-3xl border border-dashed px-6 py-10 shadow-soft text-center transition-colors focus-within:border-brand-violet", over ? "border-brand-violet bg-brand-violet/5" : "border-ink/15 bg-surface/80 hover:border-brand-violet/50")}
      >
        <span className="grid h-14 w-14 place-items-center rounded-full bg-muted text-ink">{busy ? <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" /> : <FileUp className="h-6 w-6" aria-hidden="true" />}</span>
        <span className="text-[16px] font-medium text-ink">{busy || "Drop a PDF here, or choose one"}</span>
        <span className="text-[13px] text-ink-muted">Up to {MAX_MB} MB. Stored privately: only you can open it.</span>
        <input type="file" accept="application/pdf,.pdf" multiple disabled={Boolean(busy)} onChange={(event) => { upload(event.target.files); event.target.value = ""; }} className="sr-only" />
      </label>

      {error && <ErrorState title="We couldn't load your PDFs" message={error} />}
      {!error && files === null && <LoadingState rows={2} label="Loading your PDFs" />}
      {files?.length > 0 && (
        <Section title="Recent PDFs" total={query ? 0 : matching.length} few={FEW} all={all} onAll={setAll} tools={<SearchField value={query} onChange={setQuery} label="Search PDFs" />}>
          {!shown.length && <p className="py-10 text-center text-[13.5px] text-ink-muted">No PDF matches “{query}”.</p>}
          {shown.length > 0 && (
            <ul className="overflow-hidden rounded-3xl bg-surface shadow-soft ring-1 ring-line/60">
              {shown.map((file) => (
                <FileRow key={file.id} file={file} meta={`${formatBytes(file.size_bytes)} · ${file.snapshot?.original_uri ? "edited" : "added"} ${new Date(file.updated_date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`} {...menu} />
              ))}
            </ul>
          )}
        </Section>
      )}
      <SignatureDialog manage open={signatures} onOpenChange={setSignatures} userId={user?.id} name={user?.full_name} />
    </div>
  );
}
