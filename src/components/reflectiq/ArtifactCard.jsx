import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Download, FileDown, FolderPlus, Loader2, X } from "lucide-react";
import { Image } from "@/components/ui/image";
import { backend } from "@/api/backend";
import { deckSnapshot, downloadXlsx, fileSlug, sheetSnapshot } from "@/lib/reflectiq-files";
import { documentPdf } from "@/lib/doc-pdf";
import { downloadDocx } from "@/lib/doc-docx";
import { exportHandoutPdf } from "@/lib/slide-export";
import { downloadImage, saveImageToStorage } from "@/lib/image-files";
import { cn } from "@/lib/utils";

const KIND_LABEL = { document: "Document", deck: "Presentation", sheet: "Spreadsheet", image: "Artwork" };

function metaOf(artifact) {
  if (artifact.kind === "image") return `Image · ${artifact.aspect || "3:4"} canvas`;
  if (artifact.kind === "deck") return `${artifact.slides.length} slides`;
  if (artifact.kind === "sheet") return `${artifact.sheet.rows.length} rows × ${artifact.sheet.headers.length} columns`;
  return `${artifact.markdown.split(/\s+/).filter(Boolean).length} words`;
}

// What ReflectIQ delivered: the file itself, ready to download or keep.
export default function ArtifactCard({ artifact, onDismiss }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState("");
  const [saved, setSaved] = useState(null);

  const run = async (name, work) => {
    setBusy(name);
    try {
      await work();
    } catch (error) {
      toast.error(error?.message || "That didn't work — try again.");
    } finally {
      setBusy("");
    }
  };

  const download = () =>
    run("download", async () => {
      if (artifact.kind === "image") {
        await downloadImage(artifact.image_url, artifact.title);
        return;
      }
      if (artifact.kind === "document") {
        const pdf = await documentPdf(artifact);
        pdf.save(`${fileSlug(artifact.title)}.pdf`);
        return;
      }
      if (artifact.kind === "sheet") {
        downloadXlsx(artifact);
        return;
      }
      const deck = deckSnapshot(artifact);
      await exportHandoutPdf(deck.slides, deck.theme, 2, fileSlug(artifact.title));
    });

  const save = () =>
    run("save", async () => {
      if (artifact.kind === "image") {
        await saveImageToStorage({
          url: artifact.image_url,
          title: artifact.title,
          description: artifact.summary,
        });
        setSaved({ to: "/storage" });
        toast.success("Saved to Storage");
        return;
      }

      if (artifact.kind === "document") {
        const pdf = await documentPdf(artifact);
        const blob = pdf.output("blob");
        const file = new File([blob], `${fileSlug(artifact.title)}.pdf`, { type: "application/pdf" });
        const { file_uri } = await backend.integrations.Core.UploadPrivateFile({ file });
        const record = await backend.entities.DocFile.create({
          kind: "pdf",
          title: artifact.title,
          description: artifact.summary,
          file_uri,
          mime_type: "application/pdf",
          size_bytes: blob.size,
          folder: "My files",
          last_opened_at: new Date().toISOString(),
        });
        setSaved({ to: "/sign/$fileId", params: { fileId: record.id } });
        toast.success("Saved to Storage");
        return;
      }

      if (artifact.kind === "sheet") {
        const record = await backend.entities.DocFile.create({
          kind: "sheet",
          title: artifact.title,
          description: artifact.summary,
          snapshot: sheetSnapshot(artifact),
          folder: "My files",
          last_opened_at: new Date().toISOString(),
        });
        setSaved({ to: "/sheets/$fileId", params: { fileId: record.id } });
        toast.success("Saved to Storage");
        return;
      }

      const record = await backend.entities.DocFile.create({
        kind: "slides",
        title: artifact.title,
        description: artifact.summary,
        snapshot: deckSnapshot(artifact),
        folder: "My files",
        last_opened_at: new Date().toISOString(),
      });
      setSaved({ to: "/slides/$fileId", params: { fileId: record.id } });
      toast.success("Saved to Storage");
    });

  const accent = /^#[0-9a-f]{6}$/i.test(artifact.accent) ? artifact.accent : "#3B5BD9";
  const downloadLabel =
    artifact.kind === "document" ? "Download PDF" : artifact.kind === "image" ? "Download image" : "Download";

  return (
    <div className="rounded-xl border border-line bg-surface p-3">
      <div className="flex items-start gap-2">
        <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: accent }} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-ink">{artifact.title}</p>
          <p className="text-[11px] text-ink-muted">
            {KIND_LABEL[artifact.kind]} · {metaOf(artifact)}
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss this file"
          className="flex h-6 w-6 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-muted hover:text-ink"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {artifact.kind === "image" && artifact.image_url && (
        <Image
          src={artifact.image_url}
          alt={artifact.title}
          fittingType="fit"
          className="mt-2.5 max-h-64 w-full rounded-lg border border-line bg-muted"
        />
      )}

      {artifact.summary && (
        <p className="mt-2 line-clamp-3 text-[11px] leading-relaxed text-ink-muted">{artifact.summary}</p>
      )}

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={download}
          disabled={Boolean(busy)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-2.5 text-[11px] font-semibold text-primary-foreground transition-opacity disabled:opacity-50"
        >
          {busy === "download" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {downloadLabel}
        </button>

        {artifact.kind === "document" && (
          <button
            type="button"
            onClick={() => run("docx", async () => downloadDocx(artifact))}
            disabled={Boolean(busy)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-[11px] font-semibold text-ink transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50"
          >
            {busy === "docx" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            .docx
          </button>
        )}

        {saved ? (
          <button
            type="button"
            onClick={() => navigate(saved)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-lg border border-primary/40 px-2.5 text-[11px] font-semibold text-primary transition-colors hover:bg-primary/5"
            )}
          >
            Open saved file
          </button>
        ) : (
          <button
            type="button"
            onClick={save}
            disabled={Boolean(busy)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-[11px] font-semibold text-ink transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50"
          >
            {busy === "save" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Save to Storage
          </button>
        )}
      </div>
    </div>
  );
}