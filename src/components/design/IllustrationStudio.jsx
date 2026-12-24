import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Download, FolderPlus, ImagePlus, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { generateBookIllustration } from "@/lib/studio-fns";
import { downloadImage, saveImageToStorage } from "@/lib/image-files";
import { countWords } from "@/lib/chapters";
import { Image } from "@/components/ui/image";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const STYLES = [
  { value: "watercolour", label: "Watercolour" },
  { value: "vector", label: "Flat vector" },
  { value: "engraving", label: "Vintage engraving" },
  { value: "cinematic", label: "Cinematic" },
  { value: "papercut", label: "Paper cut" },
  { value: "lineart", label: "Line art" },
];

const ASPECTS = [
  { value: "2:3", label: "Portrait" },
  { value: "1:1", label: "Square" },
  { value: "16:9", label: "Landscape" },
];

export default function IllustrationStudio({ book, chapters }) {
  const navigate = useNavigate();
  const generate = useServerFn(generateBookIllustration);

  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("watercolour");
  const [aspect, setAspect] = useState("2:3");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [image, setImage] = useState(null);
  const [chapterId, setChapterId] = useState("");
  const [inserting, setInserting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [keeping, setKeeping] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!chapterId && chapters?.length) setChapterId(chapters[0].id);
  }, [chapters, chapterId]);

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await generate({ data: { prompt, style, aspect } });
      if (!response?.url) setError("The image didn't come back. Please try again.");
      else {
        setImage(response.url);
        setSaved(false);
      }
    } catch (generateError) {
      setError(generateError?.message || "The image didn't come back. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const insert = async () => {
    const chapter = chapters?.find((item) => item.id === chapterId);
    if (!chapter || !image) return;
    setInserting(true);
    try {
      const existing = chapter.content || "";
      const content = `${existing.trimEnd()}${existing.trim() ? "\n\n" : ""}![Illustration for ${book.title}](${image})\n`;
      await backend.entities.Chapter.update(chapter.id, { content, word_count: countWords(content) });
      toast.success(`Added to “${chapter.title || "Untitled chapter"}”`);
    } catch (insertError) {
      toast.error(insertError?.message || "We couldn't add the image to that chapter.");
    } finally {
      setInserting(false);
    }
  };

  // The illustration is handed over like any other file: downloaded, or kept in
  // Storage where it stays with the rest of the workspace.
  const keepTitle = `Illustration — ${book?.title || "Untitled book"}`;

  const download = async () => {
    if (!image) return;
    setDownloading(true);
    try {
      await downloadImage(image, keepTitle);
    } catch (downloadError) {
      toast.error(downloadError?.message || "We couldn't download that image.");
    } finally {
      setDownloading(false);
    }
  };

  const keep = async () => {
    if (!image) return;
    setKeeping(true);
    try {
      await saveImageToStorage({ url: image, title: keepTitle, description: prompt.trim().slice(0, 200) });
      setSaved(true);
      toast.success("Saved to Storage");
    } catch (keepError) {
      toast.error(keepError?.message || "We couldn't save that image.");
    } finally {
      setKeeping(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,260px)] lg:items-start">
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="illustration-prompt" className="text-xs font-semibold text-ink-muted">
            What should the illustration show?
          </Label>
          <Textarea
            id="illustration-prompt"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            rows={3}
            maxLength={800}
            placeholder="A lantern-lit harbour at dawn, a small boat pulling away from the pier"
            className="rounded-xl border-line bg-canvas text-sm"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="illustration-style" className="text-xs font-semibold text-ink-muted">
              Style
            </Label>
            <Select value={style} onValueChange={setStyle}>
              <SelectTrigger id="illustration-style" className="h-11 rounded-xl border-line bg-canvas text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STYLES.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="illustration-aspect" className="text-xs font-semibold text-ink-muted">
              Shape
            </Label>
            <Select value={aspect} onValueChange={setAspect}>
              <SelectTrigger id="illustration-aspect" className="h-11 rounded-xl border-line bg-canvas text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ASPECTS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </p>
        )}

        <Button
          type="button"
          onClick={run}
          disabled={busy || prompt.trim().length < 8}
          className="btn-brand h-11 w-full rounded-xl px-4 text-sm font-semibold sm:w-auto"
        >
          {busy ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          {busy ? "Illustrating…" : "Generate illustration"}
        </Button>

        {image && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1 space-y-2">
              <Label htmlFor="illustration-chapter" className="text-xs font-semibold text-ink-muted">
                Add to chapter
              </Label>
              <Select value={chapterId} onValueChange={setChapterId}>
                <SelectTrigger id="illustration-chapter" className="h-11 rounded-xl border-line bg-canvas text-sm">
                  <SelectValue placeholder="Choose a chapter" />
                </SelectTrigger>
                <SelectContent>
                  {(chapters || []).map((chapter, index) => (
                    <SelectItem key={chapter.id} value={chapter.id}>
                      {index + 1}. {chapter.title || "Untitled chapter"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              type="button"
              onClick={insert}
              disabled={inserting || !chapterId}
              className="h-11 rounded-xl border-line bg-canvas px-4 text-sm font-semibold text-ink hover:bg-muted"
            >
              {inserting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <ImagePlus className="mr-2 h-4 w-4" aria-hidden="true" />
              )}
              Insert
            </Button>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex aspect-[2/3] w-full max-w-[240px] items-center justify-center overflow-hidden rounded-xl border border-line bg-canvas">
          {image ? (
            <Image src={image} alt="Generated illustration" className="h-full w-full" fittingType="fill" />
          ) : (
            <p className="px-4 text-center text-xs leading-relaxed text-ink-muted">
              {busy ? "Drawing your illustration…" : "Your illustration appears here."}
            </p>
          )}
        </div>
        {image && (
          <div className="w-full max-w-[240px] space-y-2">
            <Button
              type="button"
              onClick={download}
              disabled={downloading || keeping}
              variant="outline"
              className="h-10 w-full rounded-xl border-line text-xs font-semibold"
            >
              {downloading ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="mr-1.5 h-4 w-4" aria-hidden="true" />
              )}
              Download image
            </Button>

            {saved ? (
              <Button
                type="button"
                onClick={() => navigate({ to: "/storage" })}
                variant="outline"
                className="h-10 w-full rounded-xl border-primary/40 text-xs font-semibold text-primary hover:bg-primary/5"
              >
                Open in Storage
              </Button>
            ) : (
              <Button
                type="button"
                onClick={keep}
                disabled={downloading || keeping}
                className="btn-brand h-10 w-full rounded-xl text-xs font-semibold"
              >
                {keeping ? (
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <FolderPlus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                )}
                Save to Storage
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}