import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { createBook, GENRES } from "@/lib/books";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function NewBookForm() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [genre, setGenre] = useState("novel");
  const [status, setStatus] = useState("draft");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    const nextTitle = title.trim();
    if (!nextTitle) {
      setError("Give your book a title to get started.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const book = await createBook({ title: nextTitle, genre, status });
      toast.success("Book created");
      navigate({ to: "/books/$bookId", params: { bookId: book.id } });
    } catch (createError) {
      setError(createError?.message || "We couldn't create that book. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6">
      <div className="space-y-2">
        <Label htmlFor="new-title" className="text-xs font-semibold text-ink-muted">
          Working title
        </Label>
        <Input
          id="new-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="The Lighthouse Year"
          autoComplete="off"
          aria-invalid={Boolean(error) || undefined}
          className="h-12 rounded-xl border-line bg-canvas text-sm"
        />
        <p className="text-xs text-ink-muted">You can rename it any time.</p>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="new-genre" className="text-xs font-semibold text-ink-muted">
            Genre template
          </Label>
          <Select value={genre} onValueChange={setGenre}>
            <SelectTrigger id="new-genre" className="h-12 rounded-xl border-line bg-canvas text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {GENRES.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="new-status" className="text-xs font-semibold text-ink-muted">
            Where you are
          </Label>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger id="new-status" className="h-12 rounded-xl border-line bg-canvas text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">Just an idea</SelectItem>
              <SelectItem value="writing">Writing</SelectItem>
              <SelectItem value="editing">Editing</SelectItem>
              <SelectItem value="complete">Complete</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
        <Button type="submit" disabled={saving} className="btn-brand h-12 rounded-xl px-5 text-sm font-semibold">
          {saving ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          {saving ? "Creating…" : "Create book"}
        </Button>
        <Button
          asChild
          variant="outline"
          className="h-12 rounded-xl border-line bg-surface px-5 text-sm font-semibold text-ink"
        >
          <Link to="/home">Cancel</Link>
        </Button>
      </div>
    </form>
  );
}