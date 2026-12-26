import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const FIELDS = [["author", "Author", "Adeyemi, T.", true], ["year", "Year", "2026", true], ["title", "Title", "The title of the work"], ["source", "Publisher, journal or web address", "Oxford University Press"]];

// One form for both halves of a reference: the mark in the text and the entry
// in the bibliography.
export default function CitationDialog({ open, onClose, onInsert }) {
  const [source, setSource] = useState({});
  useEffect(() => { if (open) setSource({}); }, [open]);
  const clean = Object.fromEntries(FIELDS.map(([key]) => [key, (source[key] || "").trim()]));

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="rounded-[24px] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Insert a citation</DialogTitle>
          <DialogDescription>The citation goes at the caret and its source is added to your bibliography.</DialogDescription>
        </DialogHeader>
        <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); onClose(); onInsert(clean); }}>
          {FIELDS.map(([key, label, hint, required]) => (
            <div key={key} className="space-y-1.5">
              <Label htmlFor={`cite-${key}`} className="text-xs font-semibold text-ink-muted">{label}</Label>
              <Input id={`cite-${key}`} required={required} maxLength={300} value={source[key] || ""} placeholder={hint} onChange={(event) => setSource({ ...source, [key]: event.target.value })} className="h-10 rounded-xl border-line bg-canvas text-sm" />
            </div>
          ))}
          <Button type="submit" disabled={!clean.author || !clean.year} className="btn-brand h-11 w-full rounded-full text-sm font-semibold">Insert citation</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
