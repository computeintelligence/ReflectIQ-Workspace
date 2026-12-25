import { useState } from "react";
import { ListPlus, Plus, X } from "lucide-react";
import { PictureField } from "@/components/forms/builder/controls";
import { nextOption } from "@/components/forms/form-schema";
import { cn } from "@/lib/utils";

// A list of choices written in place: Enter adds the next one, and a whole list
// can be pasted, one choice per line.
export default function OptionList({ values, onChange, shape = "circle", prefix = "option", word = "Option", pictures }) {
  const [bulk, setBulk] = useState(null);

  const add = () => {
    onChange([...values, nextOption(values, prefix, word)]);
  };
  const saveBulk = () => {
    const lines = bulk.split("\n").map((line) => line.trim()).filter(Boolean).slice(0, 200);
    // A choice that keeps its words keeps its value, so answers already given still match.
    let list = [];
    for (const label of lines) {
      const known = values.find((option) => option.label === label && !list.some((item) => item.value === option.value));
      list = [...list, known || { ...nextOption([...values, ...list], prefix, word), label }];
    }
    if (list.length) onChange(list);
    setBulk(null);
  };

  if (bulk !== null) {
    return (
      <div className="space-y-2">
        <textarea value={bulk} onChange={(event) => setBulk(event.target.value)} rows={7} autoFocus aria-label="Choices, one per line" className="w-full resize-y rounded-xl border border-line bg-surface px-3 py-2 text-[13px] leading-relaxed text-ink outline-none focus:border-brand-violet/50" />
        <div className="flex gap-2">
          <button type="button" onClick={saveBulk} className="h-8 rounded-lg bg-brand-violet px-3 text-[12px] font-semibold text-white">Use this list</button>
          <button type="button" onClick={() => setBulk(null)} className="h-8 rounded-lg px-3 text-[12px] font-medium text-ink-muted hover:text-ink">Cancel</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      {values.map((option, at) => (
        <div key={option.value} className="flex items-center gap-2">
          {pictures ? (
            <PictureField small value={option.image} onChange={(image) => onChange(values.map((item, i) => (i === at ? { ...item, image } : item)))} />
          ) : (
            <span aria-hidden="true" className={cn("h-4 w-4 shrink-0 border-[1.5px] border-ink-muted/40", shape === "square" ? "rounded-[5px]" : "rounded-full")} />
          )}
          <input
            value={option.label || ""}
            onChange={(event) => onChange(values.map((item, i) => (i === at ? { ...item, label: event.target.value } : item)))}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              add();
              const list = event.currentTarget.closest("[data-options]");
              setTimeout(() => [...(list?.querySelectorAll("input[data-option]") || [])].at(-1)?.select());
            }}
            data-option
            aria-label={`${word} ${at + 1}`}
            className="h-9 min-w-0 flex-1 rounded-lg border border-transparent bg-canvas/60 px-2.5 text-[13px] text-ink outline-none transition hover:border-line focus:border-brand-violet/50 focus:bg-surface"
          />
          <button type="button" onClick={() => onChange(values.filter((_, i) => i !== at))} disabled={values.length < 2} aria-label={`Remove ${option.label || word}`} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-muted hover:bg-canvas hover:text-ink disabled:opacity-30">
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ))}
      <div className="flex flex-wrap gap-1">
        <button type="button" onClick={add} className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[12.5px] font-semibold text-brand-violet hover:bg-brand-violet/10">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add {word.toLowerCase()}
        </button>
        <button type="button" onClick={() => setBulk(values.map((option) => option.label).join("\n"))} className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[12.5px] font-medium text-ink-muted hover:bg-canvas hover:text-ink">
          <ListPlus className="h-3.5 w-3.5" aria-hidden="true" />
          Paste a list
        </button>
      </div>
    </div>
  );
}
