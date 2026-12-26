import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

const FIELD = "h-10 w-full rounded-xl border border-line bg-surface px-3 text-[14px] text-ink outline-none focus:border-brand-violet/50";
const PLACES = ["top-left", "top-center", "top-right", "bottom-left", "bottom-center", "bottom-right"];
const PRESETS = {
  numbers: { label: "Page numbers", text: "Page {page} of {pages}", place: "bottom-center", size: 10, color: "#111827", opacity: 1, diagonal: false },
  header: { label: "Header", text: "", place: "top-center", size: 11, color: "#111827", opacity: 1, diagonal: false },
  footer: { label: "Footer", text: "", place: "bottom-left", size: 9, color: "#111827", opacity: 1, diagonal: false },
  watermark: { label: "Watermark", text: "CONFIDENTIAL", place: "middle-center", size: 64, color: "#6B7280", opacity: 0.25, diagonal: true },
};

// Writes page numbers, a header, a footer or a watermark onto every page.
export default function StampPagesDialog({ open, onOpenChange, onApply }) {
  const [kind, setKind] = useState("numbers");
  const [options, setOptions] = useState(PRESETS.numbers);
  const [skipFirst, setSkipFirst] = useState(false);
  const set = (patch) => setOptions((now) => ({ ...now, ...patch }));
  const apply = (event) => {
    event.preventDefault();
    const { label, ...rest } = options;
    onOpenChange(false);
    onApply({ ...rest, text: rest.text.trim(), skipFirst });
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogTitle className="text-lg font-bold">Add to every page</DialogTitle>
        <DialogDescription>Page numbers, header, footer or watermark. {"{page}"} and {"{pages}"} are filled in.</DialogDescription>
        <form onSubmit={apply} className="space-y-3">
          <div role="group" aria-label="What to add" className="flex flex-wrap gap-2">
            {Object.entries(PRESETS).map(([id, preset]) => (
              <button key={id} type="button" aria-pressed={kind === id} onClick={() => { setKind(id); setOptions(preset); }} className="h-9 rounded-full border border-line px-3.5 text-[13px] font-semibold text-ink-muted aria-pressed:border-brand-violet aria-pressed:text-brand-violet">{preset.label}</button>
            ))}
          </div>
          <input value={options.text} onChange={(event) => set({ text: event.target.value.slice(0, 120) })} placeholder="Text" aria-label="Text" className={FIELD} />
          <div className="grid grid-cols-2 gap-2">
            {kind !== "watermark" && <select value={options.place} onChange={(event) => set({ place: event.target.value })} aria-label="Position" className={FIELD}>{PLACES.map((place) => <option key={place} value={place}>{place.replace("-", " ")}</option>)}</select>}
            <select value={options.size} onChange={(event) => set({ size: Number(event.target.value) })} aria-label="Size" className={FIELD}>{[8, 9, 10, 11, 12, 14, 18, 24, 36, 48, 64, 80].map((size) => <option key={size} value={size}>{size} pt</option>)}</select>
          </div>
          <label className="flex items-center gap-2 text-[13.5px] text-ink"><input type="checkbox" checked={skipFirst} onChange={(event) => setSkipFirst(event.target.checked)} />Skip the first page</label>
          <Button type="submit" disabled={!options.text.trim()} className="btn-brand h-11 w-full rounded-full">Add to pages</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
