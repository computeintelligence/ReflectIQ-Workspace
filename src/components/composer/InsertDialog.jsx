import { useEffect, useRef, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { backend } from "@/api/backend";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// Insert a link, or an image either from this device or from a web address.
export default function InsertDialog({ mode, onClose, onInsert }) {
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef(null);
  const open = Boolean(mode);
  const isImage = mode === "image";

  useEffect(() => {
    if (open) {
      setUrl("");
      setLabel("");
      setError("");
      setBusy(false);
    }
  }, [open, mode]);

  const upload = async (file) => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const { file_url } = await backend.integrations.Core.UploadPublicFile({ file });
      setUrl(file_url);
      if (!label.trim()) setLabel(file.name.replace(/\.[^.]+$/, ""));
    } catch (uploadError) {
      setError(uploadError?.message || "That image didn't upload. Please try again.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const submit = (event) => {
    event.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) return;
    const text = label.trim();
    const markdown = isImage ? `![${text || "Image"}](${trimmed})` : `[${text || trimmed}](${trimmed})`;
    onInsert(markdown);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="rounded-[24px] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isImage ? "Insert an image" : "Add a link"}</DialogTitle>
          <DialogDescription>
            {isImage
              ? "Upload one from this device or paste an image address."
              : "Paste the web address and the words that should carry it."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3">
          {isImage && (
            <div className="space-y-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => upload(event.target.files?.[0])}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => fileRef.current?.click()}
                disabled={busy}
                className="h-11 w-full rounded-xl border-line bg-surface px-4 text-sm font-semibold text-ink"
              >
                {busy ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="mr-2 h-4 w-4" aria-hidden="true" />
                )}
                {busy ? "Uploading…" : "Upload from this device"}
              </Button>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="insert-url" className="text-xs font-semibold text-ink-muted">
              {isImage ? "Image address" : "Web address"}
            </Label>
            <Input
              id="insert-url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://"
              inputMode="url"
              autoFocus={!isImage}
              className="h-11 rounded-xl border-line bg-canvas text-sm"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="insert-label" className="text-xs font-semibold text-ink-muted">
              {isImage ? "Description (for screen readers)" : "Link text"}
            </Label>
            <Input
              id="insert-label"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder={isImage ? "A quiet harbour at dawn" : "Read more"}
              className="h-11 rounded-xl border-line bg-canvas text-sm"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-destructive/10 p-2.5 text-xs text-destructive">
              {error}
            </p>
          )}

          <Button
            type="submit"
            disabled={!url.trim() || busy}
            className="btn-brand h-11 w-full rounded-full px-4 text-sm font-semibold"
          >
            Insert
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}