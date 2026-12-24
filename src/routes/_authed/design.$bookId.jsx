import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Clapperboard,
  Download,
  ImageDown,
  Loader2,
  Palette,
  Save,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { FORMATS, designForBook, formatById } from "@/lib/design-presets";
import useReflectIQStudio from "@/hooks/useReflectIQStudio";
import CesdkDesigner from "@/components/design/CesdkDesigner";
import DesignRail from "@/components/design/DesignRail";
import IllustrationStudio from "@/components/design/IllustrationStudio";
import TrailerStudio from "@/components/design/TrailerStudio";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import EmptyState from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/design/$bookId")({
  ssr: false,
  head: () => ({ meta: [{ title: "Design — ReflectIQ Workspace" }] }),
  component: DesignStudio,
});

function slugify(value) {
  return (
    String(value || "design")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 50) || "design"
  );
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// The design studio: a premium toolkit of templates, live photos and videos on
// the left, the IMG.LY CE.SDK canvas on the right. The book keeps the scene the
// canvas produces, so a design reopens exactly as it was left.
function DesignStudio() {
  const { bookId } = Route.useParams();

  const [book, setBook] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [design, setDesign] = useState(null);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [covering, setCovering] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [ready, setReady] = useState(false);
  const [activeTemplate, setActiveTemplate] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [notFound, setNotFound] = useState(false);

  const designerRef = useRef(null);

  useEffect(() => {
    let alive = true;
    Promise.all([
      backend.entities.Book.get(bookId),
      backend.entities.Chapter.filter({ book_id: bookId }, { sort: "position", limit: 300 }),
    ])
      .then(([record, page]) => {
        if (!alive) return;
        setBook(record);
        setChapters(page?.items || []);
        setDesign(designForBook(record));
      })
      .catch((error) => {
        if (!alive) return;
        if (error?.status === 404) setNotFound(true);
        else setLoadError(error?.message || "We couldn't open this book.");
      });
    return () => {
      alive = false;
    };
  }, [bookId]);

  // A new size reshapes the page the design sits on, keeping the artwork.
  const chooseFormat = (item) => {
    setDesign((prev) => ({ ...prev, format: item.id }));
    designerRef.current?.resize?.(item.width, item.height);
  };

  const useTemplate = (template) => {
    if (!ready) {
      toast("The canvas is still starting — try again in a moment");
      return;
    }
    if (designerRef.current?.applyTemplate?.(template)) {
      setActiveTemplate(template.id);
      toast.success(`${template.label} applied`);
    } else {
      toast.error("We couldn't place that template.");
    }
  };

  const addPhoto = (url) => {
    if (designerRef.current?.addPhoto?.(url)) toast.success("Photo added");
  };

  const addVideo = (url) => {
    if (designerRef.current?.addVideo?.(url)) toast.success("Video added");
  };

  // The author's own media is stored publicly so the saved scene keeps working
  // once it is reopened — a signed link would expire.
  const uploadMedia = async (file) => {
    setUploading(true);
    try {
      const { file_url } = await backend.integrations.Core.UploadPublicFile({ file });
      if (String(file.type || "").startsWith("video")) addVideo(file_url);
      else addPhoto(file_url);
    } catch {
      toast.error("We couldn't upload that file.");
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      const scene = await designerRef.current?.saveScene?.();
      const updated = await backend.entities.Book.update(bookId, {
        design,
        ...(scene ? { design_scene: scene } : {}),
      });
      setBook(updated);
      toast.success("Design saved to this book");
    } catch (error) {
      toast.error(error?.message || "We couldn't save the design.");
    } finally {
      setSaving(false);
    }
  };

  const exportPng = async () => {
    setExporting(true);
    try {
      const blob = await designerRef.current?.exportPng?.();
      if (!blob) throw new Error("no image");
      downloadBlob(blob, `${slugify(book.title)}-${design.format}.png`);
    } catch {
      toast.error("The export didn't finish — try again from the editor's own Export button.");
    } finally {
      setExporting(false);
    }
  };

  // The rendered design becomes the book's cover, so the shelf, the publishing
  // pack and the exports all use the artwork the author made.
  const useAsCover = async () => {
    setCovering(true);
    try {
      const blob = await designerRef.current?.exportPng?.();
      if (!blob) throw new Error("no image");
      const file = new File([blob], `${slugify(book.title)}-cover.png`, { type: "image/png" });
      const { file_url } = await backend.integrations.Core.UploadPublicFile({ file });
      const updated = await backend.entities.Book.update(bookId, { cover_url: file_url });
      setBook(updated);
      toast.success("Cover set — it's on your shelf now");
    } catch {
      toast.error("We couldn't set that cover. Try exporting the PNG instead.");
    } finally {
      setCovering(false);
    }
  };

  // ReflectIQ writes its words onto the design as a real text block once approved.
  useReflectIQStudio({
    studio: "design",
    label: "this design",
    insertLabel: "Add to the design",
    getContext: () =>
      design
        ? `Design for the book "${book?.title || "Untitled"}", format ${design.format}. Blurb: "${String(book?.blurb || "").slice(0, 400)}".`
        : "The design studio is loading.",
    onInsert: (text) => {
      if (!designerRef.current?.addTextFromAI?.(text)) toast.error("Open the canvas first, then try again.");
    },
  });

  if (notFound) {
    return (
      <EmptyState
        icon={Palette}
        title="This book isn't here"
        description="It may have been deleted, or it belongs to another account."
      >
        <Button asChild className="btn-brand h-11 rounded-xl px-4 text-sm font-semibold">
          <Link to="/design">See your designs</Link>
        </Button>
      </EmptyState>
    );
  }

  if (loadError) {
    return <ErrorState title="We couldn't open the designer" message={loadError} />;
  }

  if (!book || !design) {
    return <LoadingState rows={3} label="Opening the design studio" />;
  }

  const format = formatById(design.format);
  const isVideo = format.media === "video";

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-3">
      <Link
        to="/design"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All designs
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-violet">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Design studio
          </p>
          <h1 className="mt-1 truncate text-2xl font-bold tracking-tight text-ink">{book.title}</h1>
          <p className="mt-0.5 text-sm text-ink-muted">
            {format.label} · {format.width} × {format.height}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            onClick={save}
            disabled={saving}
            className="btn-brand h-10 rounded-xl px-4 text-xs font-semibold"
          >
            {saving ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            Save design
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={exportPng}
            disabled={exporting || isVideo}
            className="h-10 rounded-xl border-line px-3 text-xs font-semibold"
          >
            {exporting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            Export PNG
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={useAsCover}
            disabled={covering || isVideo}
            className="h-10 rounded-xl border-line px-3 text-xs font-semibold"
          >
            {covering ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <ImageDown className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            Use as cover
          </Button>
        </div>
      </div>

      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {FORMATS.map((item) => {
          const active = design.format === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => chooseFormat(item)}
              aria-pressed={active}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors",
                active
                  ? "border-brand-violet bg-brand-violet text-white"
                  : "border-line bg-surface text-ink-muted hover:border-brand-violet/40 hover:text-ink"
              )}
            >
              <span className="flex items-center gap-1.5">
                {item.media === "video" && <Clapperboard className="h-3 w-3" aria-hidden="true" />}
                {item.label}
                <span className="text-[10px] font-medium opacity-70">
                  {item.width}×{item.height}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {isVideo ? (
        <section className="rounded-[20px] border border-line bg-surface p-4 shadow-soft">
          <div className="flex items-center gap-2">
            <Clapperboard className="h-4 w-4 text-brand-violet" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-ink">Book video</h2>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            A six-second vertical clip, generated with AI and saved to this book.
          </p>
          <div className="mt-3">
            <TrailerStudio book={book} onSaved={setBook} />
          </div>
        </section>
      ) : (
        <div className="grid gap-3 lg:grid-cols-[300px_minmax(0,1fr)]">
          <div className="h-[46vh] lg:sticky lg:top-3 lg:h-[74vh]">
            <DesignRail
              busy={uploading}
              ready={ready}
              activeTemplate={activeTemplate}
              onTemplate={useTemplate}
              onPhoto={addPhoto}
              onVideo={addVideo}
              onText={(preset) => designerRef.current?.addText?.(preset)}
              onElement={(element) => designerRef.current?.addElement?.(element)}
              onUpload={uploadMedia}
            />
          </div>

          <CesdkDesigner
            book={book}
            format={format}
            scene={book.design_scene}
            apiRef={designerRef}
            onReady={() => setReady(true)}
          />
        </div>
      )}

      <section className="rounded-[20px] border border-line bg-surface p-4 shadow-soft">
        <h2 className="text-sm font-semibold text-ink">Illustrations</h2>
        <p className="mt-1 text-xs leading-relaxed text-ink-muted">
          Describe a scene, generate it, then drop it into a chapter. Illustrations travel with the manuscript
          into every export.
        </p>
        <div className="mt-4">
          <IllustrationStudio book={book} chapters={chapters} />
        </div>
      </section>
    </div>
  );
}